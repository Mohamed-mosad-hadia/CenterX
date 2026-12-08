from datetime import date
import re
from typing import Annotated
from uuid import uuid4
from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from .api import api, DB, Name, public_students, group_map, group_plans, student_payments
from .auth import require, username
from .db import users, students, groups, lectures, comments, payments

class SavedNote(BaseModel):
    text: str
    date: str = ""

class SavedLecture(BaseModel):
    title: Name
    dateStudied: str = ""
    attendance: bool | None = None
    grade: int | None = Field(default=None, ge=0, le=100)
    comments: list[SavedNote] = Field(default_factory=list)

class SavedPayment(BaseModel):
    date: date
    amount_minor: int = Field(gt=0, le=9_999_999_999)
    notes: str = Field("", max_length=500)

class SavedStudent(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex, min_length=1,max_length=128)
    name: Name
    stage: Name
    group: Name
    notes: str = ""
    lastCall: str = ""
    studentPhone: str = ""
    parentPhone: str = ""
    registrationDate: str = ""
    lectures: list[SavedLecture | Name] = Field(default_factory=list)
    credentials: dict | None = None
    verifier: str | None = None
    payments: list[SavedPayment] = Field(default_factory=list)

class Backup(BaseModel):
    students: list[SavedStudent]
    stageGroups: dict[str,list[Name]] | None = None
    groupPlans: dict[str, dict[str, Annotated[int, Field(ge=1, le=1000)]]] = Field(default_factory=dict)

@api.get("/backup")
def backup(conn=DB,user=Depends(require("data.backup.manage"))):
    rows = public_students(conn)
    secrets = dict(conn.execute(select(users.c.id,users.c.secret).where(users.c.role=="student")).all())
    for row in rows:
        row["verifier"] = secrets[row["id"]]
        row["payments"] = student_payments(conn, row["id"])
    return {"version":"4","students":rows,"stageGroups":group_map(conn),"groupPlans":group_plans(conn)}

@api.post("/restore")
def restore(data:Backup | list[SavedStudent],conn=DB,user=Depends(require("data.backup.manage"))):
    if isinstance(data,list):
        data = Backup(students=data)
    conn.execute(users.delete().where(users.c.role=="student"))
    for row in data.students:
        raw_name = (row.credentials or {}).get("username") or ("user-"+uuid4().hex[:18])
        if not isinstance(raw_name,str):
            raise HTTPException(422,"اسم المستخدم غير صالح")
        login = username(raw_name)
        verifier = row.verifier
        if verifier is None:
            # Older files use a different hash format. Require a teacher password reset.
            verifier = "disabled"
        if verifier != "disabled" and not re.fullmatch("[a-f0-9]{32}:[a-f0-9]{64}",verifier):
            raise HTTPException(422,"صيغة بيانات الحساب غير صالحة")
        conn.execute(users.insert().values(id=row.id,name=row.name,username=login,role="student",secret=verifier,permissions=["student.dashboard.view"]))
        conn.execute(students.insert().values(**row.model_dump(exclude={"name","lectures","credentials","verifier","payments"})))
        for item in row.lectures:
            lesson = SavedLecture(title=item) if isinstance(item,str) else item
            lid = uuid4().hex
            conn.execute(lectures.insert().values(id=lid,student_id=row.id,title=lesson.title,dateStudied=lesson.dateStudied,attendance=lesson.attendance,grade=lesson.grade))
            for note in lesson.comments:
                conn.execute(comments.insert().values(lecture_id=lid,**note.model_dump()))
        for item in row.payments:
            conn.execute(payments.insert().values(student_id=row.id, date=item.date.isoformat(),
                         amount_minor=item.amount_minor, notes=item.notes))
    if data.stageGroups is not None:
        conn.execute(groups.delete())
        for stage,names in data.stageGroups.items():
            for name in names:
                conn.execute(groups.insert().values(stage=stage,name=name,planned_lessons=data.groupPlans.get(stage, {}).get(name)))
    return {"ok":True}
