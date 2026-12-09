import secrets
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from alembic.config import Config
from alembic import command
from backend import db, auth
from backend.main import app

@pytest.fixture
def site(tmp_path, monkeypatch):
    engine = create_engine("sqlite:///" + (tmp_path/"test.db").as_posix())
    event.listen(engine,"connect",db.foreign_keys)
    monkeypatch.setattr(db,"engine",engine)
    monkeypatch.setattr(auth,"engine",engine)
    command.upgrade(Config("alembic.ini"),"head")
    password = secrets.token_urlsafe(16)
    with engine.begin() as conn:
        conn.execute(db.users.insert().values(role="root",username="teacher",name="Teacher",permissions=auth.ROOT,secret=auth.encode(password)))
    def login(name="teacher"):
        c = TestClient(app,base_url="https://testserver",headers={"X-Tracker-Request":"1"})
        response = c.post("/api/login",json={"identifier":name,"password":password})
        assert response.status_code == 200,response.text
        assert all(f'{part};dur=' in response.headers['Server-Timing'] for part in ('account', 'verify', 'session'))
        return c
    yield login,password
    engine.dispose()

def test_roles_and_recovery(site):
    login,password = site
    teacher = login()
    assert teacher.get("/api/state").json() == {"students":[],"stageGroups":{},"groupPlans":{}}
    form = dict(name="Student One",username="one",password=password,stage="First",group="Group")
    result = teacher.post("/api/students",json=form).json()
    uid = result["id"]
    assert result["student"]["id"] == uid and "secret" not in result["student"]
    duplicate = teacher.post("/api/students",json=form)
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["field"] == "username"
    for field in ("studentPhone", "parentPhone"):
        invalid = teacher.post("/api/students", json={**form, "username": "new.student", field: "0101234567"})
        assert invalid.status_code == 422
        assert invalid.json()["detail"]["field"] == field
    assert teacher.post("/api/groups",json={"stage":"First","name":"Group","plannedLessons":8}).is_success
    assert teacher.put("/api/groups",json={"stage":"First","name":"Group","newName":"Second"}).is_success
    lesson = teacher.post(f"/api/students/{uid}/lectures",json={"title":"A","dateStudied":"2026-12-08"}).json()["id"]
    assert teacher.post(f"/api/lectures/{lesson}/comments",json={"text":"Completed"}).is_success
    student = login("one")
    assert student.get("/api/state").status_code == 403
    dashboard = student.get("/api/dashboard").json()
    assert dashboard["student"]["id"] == uid
    assert dashboard["student"]["group"]["name"] == "Second"
    assert dashboard["progress"]["totalLessons"] == 8
    assert dashboard["summary"]["attendanceRate"] is None and dashboard["progress"]["completedLessons"] == 1
    assert any(item["notes"] == "Completed" for item in dashboard["records"])
    assert teacher.put(f"/api/lectures/{lesson}/attendance",json={"attendance":False}).is_success
    assert teacher.post("/api/team",json=dict(name="Helper",username="helper",password=password,permissions=[])).is_success
    helper = login("helper")
    assert helper.delete(f"/api/students/{uid}").status_code == 403
    assert helper.get("/api/backup").status_code == 403
    hid = helper.get("/api/session").json()["userId"]
    assert teacher.put(f"/api/team/{hid}",json={"permissions":["students.delete"]}).is_success
    payment = {"date":"2026-12-08","amount":"150.50","notes":"December"}
    assert helper.post(f"/api/students/{uid}/payments",json=payment).status_code == 403
    assert student.post(f"/api/students/{uid}/payments",json=payment).status_code == 403
    assert teacher.put(f"/api/team/{hid}",json={"permissions":["students.delete","payments.manage","lectures.manage"]}).is_success
    assert helper.post(f"/api/students/{uid}/lectures",json={"title":"Today","dateStudied":"2026-12-09","attendance":True,"initialComment":"On time"}).is_success
    recorded = helper.post(f"/api/students/{uid}/payments",json=payment)
    assert recorded.is_success and recorded.json()["payment"]["amount_minor"] == 15050
    assert helper.put(f"/api/lectures/{lesson}/grade", json={"grade": 101}).status_code == 422
    assert student.put(f"/api/lectures/{lesson}/grade", json={"grade": 90}).status_code == 403
    assert helper.put(f"/api/lectures/{lesson}/grade", json={"grade": 0}).is_success
    dash = student.get("/api/dashboard").json()
    assert dash["summary"]["averageGrade"] == 0
    assert [r["grade"] for r in dash["records"]] == [None, 0]
    assert dash["summary"]["attendanceRate"] == 50
    assert [(r["attendance"],r["notes"]) for r in dash["records"]] == [(True,"On time"),(False,"Completed")]
    assert dash["payments"][0]["amount_minor"] == 15050
    backup = teacher.get("/api/backup").json()
    assert helper.delete(f"/api/students/{uid}").is_success
    assert student.get("/api/dashboard").status_code == 401
    assert teacher.post("/api/restore",json=backup).is_success
    restored = login("one").get("/api/dashboard").json()
    assert restored["student"]["id"] == uid
    assert restored["summary"]["attendanceRate"] == 50
    assert restored["summary"]["averageGrade"] == 0
    assert restored["progress"]["totalLessons"] == 8
    assert restored["payments"][0]["amount_minor"] == 15050
    assert teacher.post("/api/restore",json={"students":backup["students"]*2}).status_code == 409
    assert len(teacher.get("/api/state").json()["students"]) == 1
    assert teacher.post("/api/restore",json={"students":[],"stageGroups":{},"groupPlans":{}}).is_success
    assert teacher.get("/api/state").json() == {"students":[],"stageGroups":{},"groupPlans":{}}
    profile = dict(name="Updated Helper", username="helper2", password="", permissions=[])
    assert helper.put(f"/api/team/{hid}/profile", json=profile).status_code == 403
    assert teacher.put(f"/api/team/{hid}/profile", json=profile).is_success
    assert login("helper2").get("/api/session").json()["displayName"] == "Updated Helper"
    new_password = secrets.token_urlsafe(16)
    assert teacher.put(f"/api/team/{hid}/profile", json={**profile, "password": new_password}).is_success
    assert helper.get("/api/session").status_code == 401
    assert helper.post("/api/login", json={"identifier": "helper2", "password": password}).status_code == 401
    assert helper.post("/api/login", json={"identifier": "helper2", "password": new_password}).is_success
    root_id = teacher.get("/api/session").json()["userId"]
    assert helper.delete(f"/api/team/{hid}").status_code == 403
    assert teacher.delete(f"/api/team/{root_id}").status_code == 404
    assert teacher.delete(f"/api/team/{hid}").is_success
    assert helper.get("/api/session").status_code == 401
    assert helper.post("/api/login", json={"identifier": "helper", "password": password}).status_code == 401
    assert teacher.post("/api/logout").is_success
    assert teacher.get("/api/state").status_code == 401


def test_invalid_inputs_leave_student_records_unchanged(site):
    login, password = site
    teacher = login()
    profile = dict(name="Student", username="learner", password=password, stage="First", group="A")
    sid = teacher.post("/api/students", json=profile).json()["id"]
    student = login("learner")
    other = teacher.post("/api/students", json={**profile, "name": "Another", "username": "another"}).json()["id"]
    lessons = f"/api/students/{sid}/lectures"
    payments = f"/api/students/{sid}/payments"
    for amount in ("0", "-1", "1.234", "NaN", "10000000000"):
        assert teacher.post(payments, json={"date": "2026-12-08", "amount": amount}).status_code == 422
    assert teacher.post(payments, json={"date": "2026-02-30", "amount": "10"}).status_code == 422
    assert teacher.post(lessons, json={"title": " ", "dateStudied": "2026-12-08"}).status_code == 422
    assert teacher.post(lessons, json={"title": "Bad date", "dateStudied": "2026-02-30"}).status_code == 422
    assert teacher.post("/api/groups", json={"stage": "First", "name": "A"}).is_success
    assert teacher.post("/api/groups", json={"stage": "First", "name": "A"}).status_code == 409
    assert teacher.put(f"/api/students/{sid}/contact", json={"lastCall": "2026-02-30"}).status_code == 422
    assert teacher.put(f"/api/students/{sid}", json={**profile, "username": "ANOTHER"}).status_code == 409
    assert student.get(f"/api/students/{other}/payments").status_code == 403
    assert student.post(f"/api/students/{other}/lectures", json={"title": "Sample", "dateStudied": "2026-12-08"}).status_code == 403
    assert student.get("/api/export").status_code == 403
    dashboard = student.get("/api/dashboard").json()
    assert dashboard["records"] == [] and dashboard["payments"] == []
    assert dashboard["student"]["id"] == sid
    assert teacher.get("/api/export").is_success
