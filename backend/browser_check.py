"""Run with python -m backend.browser_check after building dist."""
import json
import os
import secrets
import socket
import tempfile
import threading
import time
from pathlib import Path

def run(folder):
    os.environ.update(TRACKER_DB=str(Path(folder)/"ui.db"),TRACKER_LOCAL_HTTP="1")
    from alembic.config import Config
    from alembic import command
    from playwright.sync_api import sync_playwright, expect
    import re
    import uvicorn
    from backend.auth import ROOT, encode
    from backend.db import engine, users
    from backend.main import app
    command.upgrade(Config("alembic.ini"), "head")
    password = secrets.token_urlsafe(16)+"1"
    with engine.begin() as db:
        db.execute(users.insert().values(name="Teacher",role="root",username="teacher",secret=encode(password),permissions=ROOT))
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        url="http://127.0.0.1:"+str(sock.getsockname()[1])
        server=uvicorn.Server(uvicorn.Config(app,log_level="error"))
        thread=threading.Thread(target=server.run,kwargs={"sockets":[sock]},daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started: break
                time.sleep(.05)
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel="chrome",headless=True)
                errors = []
                def sign_in(name, width):
                    page = browser.new_page(viewport={"width": width, "height": 844})
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(url)
                    page.locator("#login-identifier").fill(name)
                    page.locator("#login-password").fill(password)
                    page.locator(".login-submit").click()
                    return page

                def add_student(page, name, login):
                    page.get_by_role("button", name="إضافة طالب جديد").click()
                    page.get_by_label("اسم الطالب بالكامل").fill(name)
                    page.get_by_label("اسم المستخدم").fill(login)
                    page.get_by_label("كلمة المرور الأولية").fill(password)
                    page.get_by_label("رقم هاتف ولي الأمر").fill("0101234567")
                    page.get_by_role("button", name="حفظ البيانات", exact=True).click()
                    expect(page.get_by_text("اكتب رقم موبايل ولي الأمر كاملًا", exact=False)).to_be_visible()
                    page.get_by_label("رقم هاتف ولي الأمر").fill("٠١٠١٢٣٤٥٦٧٨")
                    page.get_by_role("button", name="حفظ البيانات", exact=True).click()
                    expect(page.locator(".student-card").filter(has_text=name)).to_be_visible()

                admin = sign_in("teacher", 1280)
                add_student(admin, "طالب اختبار المدرس", "teacher.student")
                admin.get_by_role("button", name="إدارة الفريق").click()
                admin.locator(".assistant-form").get_by_label("اسم المساعد").fill("مساعد الاختبار")
                admin.locator(".assistant-form").get_by_label("اسم المستخدم").fill("helper")
                admin.get_by_label("كلمة المرور المؤقتة").fill(password)
                admin.get_by_role("button", name="إنشاء حساب المساعد").click()
                expect(admin.get_by_text("@helper", exact=True)).to_be_visible()
                admin.get_by_role("button", name="إغلاق", exact=True).last.click()

                helper = sign_in("helper", 1280)
                expect(helper.locator(".app-header")).to_be_visible()
                expect(helper.get_by_role("button", name="إدارة الفريق")).to_have_count(0)
                state_requests = []
                helper.on("request", lambda request: state_requests.append(request.url) if request.url.endswith("/api/state") else None)
                # Wait for dashboard initial loading before counting requests after writes.
                expect(helper.get_by_text("طالب اختبار المدرس", exact=True).first).to_be_visible()
                state_requests.clear()
                add_student(helper, "طالب اختبار المساعد", "learner")
                helper.get_by_label("بحث", exact=True).fill("طالب اختبار المساعد")
                expect(helper.locator(".student-card")).to_have_count(1)
                helper.get_by_title("عرض كجدول").click()
                expect(helper.get_by_role("row").filter(has_text="طالب اختبار المساعد")).to_be_visible()
                helper.get_by_title("عرض كبطاقات").click()
                card = helper.locator(".student-card").filter(has_text="طالب اختبار المساعد")
                expect(card.get_by_title("حذف", exact=True)).to_have_count(0)
                card.get_by_title("التعليقات والمحاضرات").click()
                box = helper.locator(".add-lecture-box")
                for title, attendance, note, day in [
                    ("الحصة السابقة", "false", "غاب عن الشرح", "2026-12-07"),
                    ("حصة اليوم", "true", "شارك في الشرح", "2026-12-08"),
                ]:
                    box.get_by_placeholder("اسم / رقم المحاضرة").fill(title)
                    box.locator("input[type=date]").fill(day)
                    box.get_by_placeholder("تعليق أولي (اختياري)").fill(note)
                    box.get_by_label("حالة الحضور").select_option(attendance)
                    box.get_by_role("button", name="إضافة المحاضرة").click()
                    expect(helper.locator(".lecture-item").filter(has_text=title)).to_contain_text(note)
                today = helper.locator(".lecture-item").filter(has_text="حصة اليوم")
                today.get_by_label("درجة الحصة (من 100)").fill("85")
                with helper.expect_response(lambda response: response.url.endswith("/grade") and response.request.method == "PUT") as grade:
                    today.get_by_role("button", name="حفظ الدرجة").click()
                assert grade.value.ok
                expect(today.get_by_role("button", name="حفظ الدرجة")).to_be_disabled()
                helper.get_by_role("button", name="تم والانتهاء").click()
                card.get_by_role("button", name="الدفعات", exact=True).click()
                helper.get_by_label("المبلغ بالجنيه").fill("150.50")
                helper.get_by_label("ملاحظة اختيارية").fill("دفعة تجريبية")
                helper.get_by_role("button", name="تسجيل الدفعة").click()
                expect(helper.get_by_text(re.compile(r"150\.5.*دفعة تجريبية"))).to_be_visible()
                assert not state_requests, state_requests
                helper.reload()
                helper.get_by_label("بحث", exact=True).fill("طالب اختبار المساعد")
                helper.locator(".student-card").filter(has_text="طالب اختبار المساعد").get_by_title("تقرير واتساب لولي الأمر").click()
                expect(helper.locator(".whatsapp-report textarea")).to_have_value(re.compile("شارك في الشرح"))
                helper.reload()
                with helper.expect_download() as csv:
                    helper.get_by_role("button", name="تصدير ملف CSV").click()
                assert "طالب اختبار المساعد" in csv.value.path().read_text(encoding="utf-8-sig")

                admin.get_by_role("button", name="حفظ واستعادة", exact=True).click()
                with admin.expect_download() as backup:
                    admin.get_by_role("button", name=re.compile("تنزيل نسخة JSON")).click()
                snapshot = json.loads(backup.value.path().read_text(encoding="utf-8"))
                restored = next(row for row in snapshot["students"] if row["name"] == "طالب اختبار المساعد")
                assert {lecture["attendance"] for lecture in restored["lectures"]} == {True, False}
                assert restored["payments"][0]["amount_minor"] == 15050

                student = sign_in("learner", 390)
                expect(student.get_by_role("heading", name="طالب اختبار المساعد")).to_be_visible()
                expect(student.get_by_text("طالب اختبار المدرس", exact=True)).to_have_count(0)
                expect(student.get_by_text("شارك في الشرح", exact=True)).to_be_visible()
                expect(student.get_by_text("غاب عن الشرح", exact=True)).to_be_visible()
                expect(student.get_by_text("دفعة تجريبية", exact=True)).to_be_visible()
                expect(student.get_by_role("row").filter(has_text="حصة اليوم")).to_contain_text("٨٥")
                expect(student.locator(".student-summary-card").filter(has_text="متوسط الدرجات")).to_contain_text("٨٥%")
                student.get_by_role("button", name="غياب", exact=True).click()
                expect(student.get_by_text("شارك في الشرح", exact=True)).to_have_count(0)
                expect(student.get_by_text("غاب عن الشرح", exact=True)).to_be_visible()
                assert student.evaluate("document.documentElement.scrollWidth <= innerWidth")
                student.reload()
                expect(student.get_by_role("heading", name="طالب اختبار المساعد")).to_be_visible()
                expect(student.get_by_text("made by Mohamed Mosaad Software Engineer", exact=True)).to_have_count(0)
                student.get_by_role("button", name="تسجيل الخروج").click()
                expect(student.locator("#login-identifier")).to_be_visible()
                assert not errors, errors
                browser.close()
                print("PASS browser: account creation, search, table, attendance, comments, payment, WhatsApp preview, CSV, JSON, mobile filtering, footer and logout")
        finally:
            server.should_exit=True
            thread.join(5)
            engine.dispose()

if __name__=="__main__":
    with tempfile.TemporaryDirectory() as directory:
        run(directory)

