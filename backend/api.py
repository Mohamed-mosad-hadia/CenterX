import logging
import os
import re
import secrets
import time
from decimal import Decimal
from datetime import date, datetime, timezone
from typing import Annotated
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import literal, select
from . import db
from .auth import (ASSISTANT, connection, current, encode, require, session_view,
                   token_key, username, verify)
from .db import users, sessions, students, groups, lectures, comments, payments

api = APIRouter(prefix="/api")
DB = Depends(connection)
logger = logging.getLogger("uvicorn.error")
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Password = Annotated[str, Field(max_length=128)]

class Login(BaseModel):
    identifier: Name
    password: Password

class Profile(BaseModel):
    name: Name
    username: Name
    password: Password = ""
    stage: Name
    group: Name
    studentPhone: str = Field("", max_length=20)
    parentPhone: str = Field("", max_length=20)
    lastCall: str = Field("", max_length=10)
    notes: str = Field("", max_length=8000)
    lectureTitles: str = Field("", max_length=20000)

class Permissions(BaseModel):
    permissions: list[str]

class Assistant(Permissions):
    name: Name
    username: Name
    password: Password

class Group(BaseModel):
    stage: Name
    name: Name
    newName: Name | None = None
    plannedLessons: int | None = Field(default=None, ge=1, le=1000)

class Lesson(BaseModel):
    title: Name
    dateStudied: date
    attendance: bool | None = None
    grade: int | None = Field(default=None, ge=0, le=100)
    initialComment: str = Field("", max_length=8000)

class Note(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)]

def public_students(conn, student_id=None):
    result = {}
    query = select(students, users.c.name, users.c.username).join(users)
    if student_id is not None:
        query = query.where(students.c.id == student_id)
    for row in conn.execute(query).mappings():
        item = dict(row)
        item["credentials"] = {"username":item.pop("username")}
        item["lectures"] = []
        result[item["id"]] = item
    lessons = {}
    lesson_query = select(lectures)
    if student_id is not None:
        lesson_query = lesson_query.where(lectures.c.student_id == student_id)
    for row in conn.execute(lesson_query).mappings():
        item = dict(row)
        result[item.pop("student_id")]["lectures"].append(item)
        item["comments"] = []
        lessons[item["id"]] = item
    note_query = select(comments)
    if student_id is not None:
        note_query = note_query.join(lectures).where(lectures.c.student_id == student_id)
    for row in conn.execute(note_query).mappings():
        item = dict(row)
        lessons[item.pop("lecture_id")]["comments"].append(item)
    return list(result.values())


def changed_student(conn, uid):
    return public_students(conn, uid)[0]

def group_map(conn):
    result = {}
    for row in conn.execute(select(groups)):
        result.setdefault(row.stage, []).append(row.name)
    return result

def require_row(conn, table, condition):
    row = conn.execute(select(table).where(condition)).mappings().first()
    if row is None:
        raise HTTPException(404, "السجل غير موجود")
    return row

def group_plans(conn):
    result = {}
    query = select(groups).where(groups.c.planned_lessons.is_not(None))
    for row in conn.execute(query):
        result.setdefault(row.stage, {})[row.name] = row.planned_lessons
    return result


@api.post("/login")
def login(data: Login, response: Response):
    start = time.perf_counter()
    with db.engine.connect() as conn:
        user = conn.execute(select(users).where(users.c.username == data.identifier.lower())).mappings().first()
    looked_up = time.perf_counter()
    if not user or not verify(data.password, user.secret):
        raise HTTPException(401, "اسم المستخدم أو كلمة المرور غير صحيحة")
    verified = time.perf_counter()

    token = secrets.token_urlsafe(32)
    now = int(time.time())
    # Verify the account still has the same credentials when writing the session.
    session_values = select(literal(token_key(token)), users.c.id, literal(now + 28800)).where(
        users.c.id == user.id, users.c.secret == user.secret, users.c.username == user.username)
    with db.engine.begin() as conn:
        inserted_token = conn.scalar(sessions.insert().from_select(
            ["token", "user_id", "expires"], session_values).returning(sessions.c.token))
        if inserted_token is None:
            raise HTTPException(401, "اسم المستخدم أو كلمة المرور غير صحيحة")
        conn.execute(sessions.delete().where(sessions.c.expires <= now))
    committed = time.perf_counter()
    timings = (1000 * (looked_up - start), 1000 * (verified - looked_up), 1000 * (committed - verified))
    response.headers["Server-Timing"] = ", ".join(
        f"{name};dur={value:.1f}" for name, value in zip(("account", "verify", "session"), timings))
    if committed - start >= 1:
        logger.warning("Slow login: account %.1f ms, verify %.1f ms, session %.1f ms", *timings)
    response.set_cookie("tracker_session", token, httponly=True, secure=os.getenv("TRACKER_LOCAL_HTTP") != "1",
                        samesite="strict", max_age=28800)
    return session_view(user)

@api.get("/session")
def session(user=Depends(current)):
    return session_view(user)

@api.post("/logout")
def logout(request:Request,response:Response,conn=DB):
    conn.execute(sessions.delete().where(sessions.c.token==token_key(request.cookies.get("tracker_session",""))))
    response.delete_cookie("tracker_session")
    return {"ok":True}

@api.get("/state")
def state(conn=DB,user=Depends(require("admin.dashboard.view"))):
    return {"students":public_students(conn),"stageGroups":group_map(conn),"groupPlans":group_plans(conn)}

@api.get("/export")
def export(conn=DB,user=Depends(require("data.export"))):
    return public_students(conn)

@api.get("/team")
def team(conn=DB,user=Depends(require("team.manage"))):
    return [dict(row) for row in conn.execute(select(users.c.id,users.c.name,users.c.username,users.c.role,
            users.c.permissions).where(users.c.role!="student")).mappings()]

def assistant_permissions(values):
    if not set(values) <= ASSISTANT:
        raise HTTPException(422,"صلاحية غير متاحة للمساعد")
    return sorted(set(values)|{"admin.dashboard.view"})

@api.post("/team")
def create_assistant(data:Assistant,conn=DB,user=Depends(require("team.manage"))):
    conn.execute(users.insert().values(name=data.name,username=username(data.username),role="assistant",
                 permissions=assistant_permissions(data.permissions),secret=encode(data.password)))
    return {"ok":True}

@api.put("/team/{uid}")
def permissions(uid:str,data:Permissions,conn=DB,user=Depends(require("team.manage"))):
    cond = (users.c.id==uid) & (users.c.role=="assistant")
    require_row(conn,users,cond)
    conn.execute(users.update().where(cond).values(permissions=assistant_permissions(data.permissions)))
    return {"ok":True}

class AssistantUpdate(Assistant):
    password: Password = ""


@api.put("/team/{uid}/profile")
def update_assistant(uid: str, data: AssistantUpdate, conn=DB, user=Depends(require("team.manage"))):
    if user.role != "root":
        raise HTTPException(403, "ليس لديك صلاحية تعديل المساعدين")
    condition = (users.c.id == uid) & (users.c.role == "assistant")
    require_row(conn, users, condition)
    fields = dict(name=data.name, username=username(data.username),
                  permissions=assistant_permissions(data.permissions))
    if data.password:
        fields["secret"] = encode(data.password)
    conn.execute(users.update().where(condition).values(**fields))
    if data.password:
        conn.execute(sessions.delete().where(sessions.c.user_id == uid))
    return {"ok": True}


@api.delete("/team/{uid}")
def delete_assistant(uid: str, conn=DB, user=Depends(require("team.manage"))):
    if user.role != "root":
        raise HTTPException(403, "ليس لديك صلاحية حذف المساعدين")
    result = conn.execute(users.delete().where(users.c.id == uid, users.c.role == "assistant"))
    if result.rowcount != 1:
        raise HTTPException(404, "حساب المساعد غير موجود")
    return {"ok": True}


class AssistantUpdate(Assistant):
    password: Password = ""


@api.put("/team/{uid}/profile")
def update_assistant(uid: str, data: AssistantUpdate, conn=DB, user=Depends(require("team.manage"))):
    if user.role != "root":
        raise HTTPException(403, "ليس لديك صلاحية تعديل المساعدين")
    condition = (users.c.id == uid) & (users.c.role == "assistant")
    require_row(conn, users, condition)
    fields = dict(name=data.name, username=username(data.username),
                  permissions=assistant_permissions(data.permissions))
    if data.password:
        fields["secret"] = encode(data.password)
    conn.execute(users.update().where(condition).values(**fields))
    if data.password:
        conn.execute(sessions.delete().where(sessions.c.user_id == uid))
    return {"ok": True}


@api.delete("/team/{uid}")
def delete_assistant(uid: str, conn=DB, user=Depends(require("team.manage"))):
    if user.role != "root":
        raise HTTPException(403, "ليس لديك صلاحية حذف المساعدين")
    result = conn.execute(users.delete().where(users.c.id == uid, users.c.role == "assistant"))
    if result.rowcount != 1:
        raise HTTPException(404, "حساب المساعد غير موجود")
    return {"ok": True}


def save_profile(conn,data,uid,actor,creating):
    fields = data.model_dump(exclude={"username","password","name","lectureTitles"})
    if fields["lastCall"]:
        try: date.fromisoformat(fields["lastCall"])
        except ValueError:
            raise HTTPException(422, {"field":"lastCall","message":"تاريخ آخر اتصال غير صالح."})
    for field in ("studentPhone", "parentPhone"):
        phone = fields[field].strip().translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
        phone = re.sub(r"[ ()\t-]", "", phone)
        if phone.startswith("00"):
            phone = "+" + phone[2:]
        pattern = r"\+201[0125][0-9]{8}" if phone.startswith("+20") else r"01[0125][0-9]{8}|\+[1-9][0-9]{7,14}"
        if fields[field].strip() and not re.fullmatch(pattern, phone):
            raise HTTPException(422, {"field":field,"message":"اكتب رقم موبايل كاملًا (11 رقمًا للرقم المصري)."})
        fields[field] = phone
    try:
        account = dict(name=data.name, username=username(data.username))
    except HTTPException as exc:
        raise HTTPException(exc.status_code, {"field":"username","message":exc.detail}) from exc
    if creating or data.password:
        try:
            account["secret"] = encode(data.password)
        except HTTPException as exc:
            raise HTTPException(exc.status_code, {"field":"password","message":exc.detail}) from exc
    titles = [s.strip() for s in re.split("[،,\n]", data.lectureTitles) if s.strip()]
    existing = list(conn.execute(select(lectures).where(lectures.c.student_id==uid)).mappings())
    old_titles = [row.title for row in existing]
    if titles != old_titles and "lectures.manage" not in actor.permissions:
        raise HTTPException(403,"ليس لديك صلاحية إدارة المحاضرات")
    if creating:
        conn.execute(users.insert().values(id=uid,role="student",permissions=["student.dashboard.view"],**account))
        conn.execute(students.insert().values(id=uid,registrationDate=date.today().isoformat(),**fields))
    else:
        record = require_row(conn,students,students.c.id==uid)
        if fields["lastCall"] != record.lastCall and "students.contact.update" not in actor.permissions:
            raise HTTPException(403,"ليس لديك صلاحية تحديث التواصل")
        conn.execute(users.update().where(users.c.id==uid).values(**account))
        conn.execute(students.update().where(students.c.id==uid).values(**fields))
        if data.password:
            conn.execute(sessions.delete().where(sessions.c.user_id==uid))
    for item in existing:
        if item.title in titles:
            titles.remove(item.title)
        else:
            conn.execute(lectures.delete().where(lectures.c.id==item.id))
    for title in titles:
        conn.execute(lectures.insert().values(student_id=uid,title=title,dateStudied=data.lastCall or date.today().isoformat()))
    return {"id":uid, "student":changed_student(conn, uid)}

@api.post("/students")
def add(data:Profile,conn=DB,user=Depends(require("students.create"))):
    return save_profile(conn,data,uuid4().hex,user,True)

@api.put("/students/{uid}")
def edit(uid:str,data:Profile,conn=DB,user=Depends(require("students.update"))):
    return save_profile(conn,data,uid,user,False)

@api.delete("/students/{uid}")
def remove(uid:str,conn=DB,user=Depends(require("students.delete"))):
    require_row(conn,students,students.c.id==uid)
    conn.execute(users.delete().where(users.c.id==uid))
    return {"ok":True, "deletedStudentId":uid}

class Contact(BaseModel):
    lastCall: date

@api.put("/students/{uid}/contact")
def contact(uid:str,data:Contact,conn=DB,user=Depends(require("students.contact.update"))):
    require_row(conn,students,students.c.id==uid)
    conn.execute(students.update().where(students.c.id==uid).values(lastCall=data.lastCall.isoformat()))
    return {"ok":True, "student":changed_student(conn, uid)}

def put_comment(conn,lid,text):
    conn.execute(comments.insert().values(lecture_id=lid,text=text,date=datetime.now(timezone.utc).isoformat(timespec="minutes")))

@api.post("/students/{uid}/lectures")
def lesson(uid:str,data:Lesson,conn=DB,user=Depends(require("lectures.manage"))):
    require_row(conn,students,students.c.id==uid)
    lid = uuid4().hex
    conn.execute(lectures.insert().values(id=lid,student_id=uid,title=data.title,dateStudied=data.dateStudied.isoformat(), attendance=data.attendance, grade=data.grade))
    if data.initialComment.strip():
        put_comment(conn,lid,data.initialComment.strip())
    return {"id":lid, "student":changed_student(conn, uid)}

class Attendance(BaseModel):
    attendance: bool | None


@api.put("/lectures/{lid}/attendance")
def update_attendance(lid: str, data: Attendance, conn=DB, user=Depends(require("lectures.manage"))):
    condition = lectures.c.id == lid
    row = require_row(conn, lectures, condition)
    conn.execute(lectures.update().where(condition).values(attendance=data.attendance))
    return {"ok": True, "student":changed_student(conn, row.student_id)}


class Payment(BaseModel):
    date: date
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    notes: str = Field("", max_length=500)


@api.get("/students/{uid}/payments")
def list_payments(uid: str, conn=DB, user=Depends(require("payments.manage"))):
    require_row(conn, students, students.c.id == uid)
    return student_payments(conn, uid)


@api.post("/students/{uid}/payments")
def add_payment(uid: str, data: Payment, conn=DB, user=Depends(require("payments.manage"))):
    require_row(conn, students, students.c.id == uid)
    payment = dict(id=uuid4().hex, date=data.date.isoformat(),
                   amount_minor=int(data.amount * 100), notes=data.notes.strip())
    conn.execute(payments.insert().values(student_id=uid, **payment))
    return {"ok": True, "payment":payment}


def student_payments(conn, uid):
    query = select(payments.c.id, payments.c.date, payments.c.amount_minor, payments.c.notes).where(
        payments.c.student_id == uid).order_by(payments.c.date.desc())
    return [dict(item) for item in conn.execute(query).mappings()]


class Grade(BaseModel):
    grade: int | None = Field(ge=0, le=100)


@api.put("/lectures/{lid}/grade")
def update_grade(lid: str, data: Grade, conn=DB, user=Depends(require("lectures.manage"))):
    condition = lectures.c.id == lid
    row = require_row(conn, lectures, condition)
    conn.execute(lectures.update().where(condition).values(grade=data.grade))
    return {"ok": True, "student":changed_student(conn, row.student_id)}


@api.delete("/lectures/{lid}")
def remove_lesson(lid:str,conn=DB,user=Depends(require("lectures.manage"))):
    row = require_row(conn, lectures, lectures.c.id == lid)
    conn.execute(lectures.delete().where(lectures.c.id==lid))
    return {"student":changed_student(conn, row.student_id)}

@api.post("/lectures/{lid}/comments")
def add_note(lid:str,data:Note,conn=DB,user=Depends(require("lectures.manage"))):
    row = require_row(conn,lectures,lectures.c.id==lid)
    put_comment(conn,lid,data.text)
    return {"student":changed_student(conn, row.student_id)}

@api.delete("/comments/{cid}")
def remove_note(cid:str,conn=DB,user=Depends(require("lectures.manage"))):
    note = require_row(conn, comments, comments.c.id == cid)
    row = require_row(conn, lectures, lectures.c.id == note.lecture_id)
    conn.execute(comments.delete().where(comments.c.id==cid))
    return {"student":changed_student(conn, row.student_id)}

@api.post("/groups")
def add_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    conn.execute(groups.insert().values(stage=data.stage,name=data.name,planned_lessons=data.plannedLessons))

@api.put("/groups")
def rename_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    cond = (groups.c.stage==data.stage)&(groups.c.name==data.name)
    require_row(conn,groups,cond)
    if not data.newName:
        raise HTTPException(422,"اسم المجموعة مطلوب")
    changes = {"name": data.newName}
    if "plannedLessons" in data.model_fields_set:
        changes["planned_lessons"] = data.plannedLessons
    conn.execute(groups.update().where(cond).values(**changes))
    conn.execute(students.update().where(students.c.stage==data.stage,students.c.group==data.name).values(group=data.newName))

@api.delete("/groups")
def remove_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    conn.execute(groups.delete().where(groups.c.stage==data.stage,groups.c.name==data.name))

@api.get("/dashboard")
def dashboard(conn=DB,user=Depends(require("student.dashboard.view"))):
    row = require_row(conn,students,students.c.id==user.id)
    teacher = conn.scalar(select(users.c.name).where(users.c.role=="root"))
    lessons = conn.execute(select(lectures).where(lectures.c.student_id == user.id)
                           .order_by(lectures.c.dateStudied.desc())).mappings().all()
    notes = {}
    query = select(comments).join(lectures).where(lectures.c.student_id == user.id).order_by(comments.c.date)
    for note in conn.execute(query).mappings():
        notes.setdefault(note.lecture_id, []).append(note.text)
    records = [dict(id=item.id, title=item.title, date=item.dateStudied, attendance=item.attendance,
                    grade=item.grade, notes="\n".join(notes.get(item.id, []))) for item in lessons]
    marked = [item for item in lessons if item.attendance is not None]
    present = sum(item.attendance is True for item in marked)
    plan = conn.scalar(select(groups.c.planned_lessons).where(
        groups.c.stage == row.stage, groups.c.name == row.group))
    paid = student_payments(conn, user.id)
    grades = [item.grade for item in lessons if item.grade is not None]
    return dict(student=dict(id=user.id,name=user.name,phone=row.studentPhone,group={"name":row.group},
                registrationDate=row.registrationDate), summary=dict(averageGrade=(sum(grades) / len(grades) if grades else None),attendanceRate=(100 * present / len(marked) if marked else None),paidCount=len(paid),totalPayments=len(paid)),
                progress=dict(completedLessons=sum(item.attendance is not False for item in lessons),totalLessons=plan,streakDays=None),
                nextSession=None,announcement=None,teacher=dict(name=teacher,whatsappNumber=os.getenv("TRACKER_TEACHER_PHONE","")),
                records=records,payments=paid)

