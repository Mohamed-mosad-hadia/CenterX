"""Run with python -m backend.browser_check after building dist."""
import os
import secrets
import shutil
import socket
import sys
import tempfile
import threading
import time
from pathlib import Path

def run(folder):
    os.environ.update(TRACKER_DB=str(Path(folder)/"ui.db"),TRACKER_LOCAL_HTTP="1")
    from alembic.config import Config
    from alembic import command
    from playwright.sync_api import sync_playwright, expect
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
                def sign_in(name,width):
                    page=browser.new_page(viewport={"width":width,"height":844})
                    page.goto(url)
                    page.locator("#login-identifier").fill(name)
                    page.locator("#login-password").fill(password)
                    page.locator(".login-submit").click()
                    return page
                admin=sign_in("teacher",1280)
                expect(admin.get_by_role("button",name="إضافة طالب جديد")).to_be_visible()
                headers={"X-Tracker-Request":"1"}
                assert admin.request.post(url+"/api/students",headers=headers,data=dict(name="طالب اختبار",username="learner",password=password,stage="First",group="A")).ok
                assert admin.request.post(url+"/api/team",headers=headers,data=dict(name="Assistant",username="helper",password=password,permissions=[])).ok
                admin.reload()
                expect(admin.get_by_text("طالب اختبار",exact=True).first).to_be_visible()
                helper=sign_in("helper",1280)
                expect(helper.locator(".app-header")).to_be_visible()
                expect(helper.get_by_role("button",name="إدارة الفريق")).to_have_count(0)
                student=sign_in("learner",390)
                expect(student.get_by_role("heading",name="طالب اختبار")).to_be_visible()
                expect(student.get_by_text("لم يُحدد موعد")).to_be_visible()
                assert student.evaluate("document.documentElement.scrollWidth <= innerWidth")
                student.reload()
                expect(student.get_by_role("heading",name="طالب اختبار")).to_be_visible()
                student.get_by_role("button",name="تسجيل الخروج").click()
                expect(student.locator("#login-identifier")).to_be_visible()
                browser.close()
                print("PASS teacher, assistant, mobile student, persistence and logout")
        finally:
            server.should_exit=True
            thread.join(5)
            engine.dispose()

if __name__=="__main__":
    with tempfile.TemporaryDirectory() as directory:
        run(directory)

