import os
import re
import secrets
import time
from datetime import date, datetime, timezone
from typing import Annotated
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import select
from .auth import (ASSISTANT, connection, current, encode, require, session_view,
                   token_key, username, verify)
from .db import users, sessions, students, groups, lectures, comments

api = APIRouter(prefix="/api")
DB = Depends(connection)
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

class Lesson(BaseModel):
    title: Name
    dateStudied: date
    initialComment: str = Field("", max_length=8000)

class Note(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)]

def public_students(conn):
    result = {}
    query = select(students, users.c.name, users.c.username).join(users)
    for row in conn.execute(query).mappings():
        item = dict(row)
        item["credentials"] = {"username":item.pop("username")}
        item["lectures"] = []
        result[item["id"]] = item
    lessons = {}
    for row in conn.execute(select(lectures)).mappings():
        item = dict(row)
        result[item.pop("student_id")]["lectures"].append(item)
        item["comments"] = []
        lessons[item["id"]] = item
    for row in conn.execute(select(comments)).mappings():
        item = dict(row)
        lessons[item.pop("lecture_id")]["comments"].append(item)
    return list(result.values())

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

@api.post("/login")
def login(data:Login, response:Response, conn=DB):
    user = conn.execute(select(users).where(users.c.username == data.identifier.lower())).mappings().first()
    if not user or not verify(data.password,user.secret):
        raise HTTPException(401,"اسم المستخدم أو كلمة المرور غير صحيحة")
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    conn.execute(sessions.delete().where(sessions.c.expires <= now))
    conn.execute(sessions.insert().values(token=token_key(token),user_id=user.id,expires=now+28800))
    response.set_cookie("tracker_session",token,httponly=True,secure=os.getenv("TRACKER_LOCAL_HTTP")!="1",
                        samesite="strict",max_age=28800)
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
    return {"students":public_students(conn),"stageGroups":group_map(conn)}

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
        except ValueError: raise HTTPException(422,"تاريخ غير صالح")
    for phone in (data.studentPhone,data.parentPhone):
        if phone and not re.fullmatch(r"[+\d ()-]{7,20}",phone):
            raise HTTPException(422,"رقم الهاتف غير صالح")
    account = dict(name=data.name, username=username(data.username))
    if creating or data.password:
        account["secret"] = encode(data.password)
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
    return {"id":uid}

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
    return {"ok":True}

class Contact(BaseModel):
    lastCall: date

@api.put("/students/{uid}/contact")
def contact(uid:str,data:Contact,conn=DB,user=Depends(require("students.contact.update"))):
    require_row(conn,students,students.c.id==uid)
    conn.execute(students.update().where(students.c.id==uid).values(lastCall=data.lastCall.isoformat()))
    return {"ok":True}

def put_comment(conn,lid,text):
    conn.execute(comments.insert().values(lecture_id=lid,text=text,date=datetime.now(timezone.utc).isoformat(timespec="minutes")))

@api.post("/students/{uid}/lectures")
def lesson(uid:str,data:Lesson,conn=DB,user=Depends(require("lectures.manage"))):
    require_row(conn,students,students.c.id==uid)
    lid = uuid4().hex
    conn.execute(lectures.insert().values(id=lid,student_id=uid,title=data.title,dateStudied=data.dateStudied.isoformat()))
    if data.initialComment.strip():
        put_comment(conn,lid,data.initialComment.strip())
    return {"id":lid}

@api.delete("/lectures/{lid}")
def remove_lesson(lid:str,conn=DB,user=Depends(require("lectures.manage"))):
    conn.execute(lectures.delete().where(lectures.c.id==lid))

@api.post("/lectures/{lid}/comments")
def add_note(lid:str,data:Note,conn=DB,user=Depends(require("lectures.manage"))):
    require_row(conn,lectures,lectures.c.id==lid)
    put_comment(conn,lid,data.text)

@api.delete("/comments/{cid}")
def remove_note(cid:str,conn=DB,user=Depends(require("lectures.manage"))):
    conn.execute(comments.delete().where(comments.c.id==cid))

@api.post("/groups")
def add_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    conn.execute(groups.insert().values(stage=data.stage,name=data.name))

@api.put("/groups")
def rename_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    cond = (groups.c.stage==data.stage)&(groups.c.name==data.name)
    require_row(conn,groups,cond)
    if not data.newName:
        raise HTTPException(422,"اسم المجموعة مطلوب")
    conn.execute(groups.update().where(cond).values(name=data.newName))
    conn.execute(students.update().where(students.c.stage==data.stage,students.c.group==data.name).values(group=data.newName))

@api.delete("/groups")
def remove_group(data:Group,conn=DB,user=Depends(require("groups.manage"))):
    conn.execute(groups.delete().where(groups.c.stage==data.stage,groups.c.name==data.name))

@api.get("/dashboard")
def dashboard(conn=DB,user=Depends(require("student.dashboard.view"))):
    row = require_row(conn,students,students.c.id==user.id)
    teacher = conn.scalar(select(users.c.name).where(users.c.role=="root"))
    lesson_ids = select(lectures.c.id).where(lectures.c.student_id==user.id)
    return dict(student=dict(id=user.id,name=user.name,phone=row.studentPhone,group={"name":row.group},
                registrationDate=row.registrationDate), summary=dict(averageGrade=None,attendanceRate=None,paidCount=0,totalPayments=0),
                progress=dict(completedLessons=len(conn.execute(lesson_ids).all()),totalLessons=None,streakDays=None),
                nextSession=None,announcement=None,teacher=dict(name=teacher,whatsappNumber=os.getenv("TRACKER_TEACHER_PHONE","")),
                records=[],payments=[])

