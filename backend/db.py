import os
from pathlib import Path
from uuid import uuid4
from sqlalchemy import (create_engine, event, MetaData, Table, Column, String,
                        Integer, Boolean, JSON, ForeignKey, UniqueConstraint)
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool

database_url = os.getenv("DATABASE_URL")
if database_url:
    url = make_url(database_url)
    if url.drivername not in {"postgres", "postgresql", "postgresql+psycopg"}:
        raise RuntimeError("DATABASE_URL must point to PostgreSQL")
    engine = create_engine(url.set(drivername="postgresql+psycopg"), poolclass=NullPool)
else:
    if os.getenv("VERCEL") == "1" and os.getenv("VERCEL_ENV") != "development":
        raise RuntimeError("Set DATABASE_URL to a persistent PostgreSQL database before deploying to Vercel")
    path = Path(os.environ.get("TRACKER_DB", Path(__file__).with_name("tracker.sqlite3"))).resolve()
    engine = create_engine("sqlite:///" + path.as_posix(), connect_args={"timeout": 10})

def foreign_keys(connection, _):
    connection.execute("PRAGMA foreign_keys=ON")

if engine.dialect.name == "sqlite":
    event.listen(engine, "connect", foreign_keys)

schema = MetaData()

def key():
    return Column("id", String, primary_key=True, default=lambda: uuid4().hex)

def parent(name, target):
    return Column(name, String, ForeignKey(target, ondelete="CASCADE"), nullable=False, index=True)

users = Table("accounts", schema, key(), Column("username", String, unique=True, nullable=False),
              Column("name", String, nullable=False), Column("role", String, nullable=False),
              Column("secret", String, nullable=False), Column("permissions", JSON, nullable=False))
sessions = Table("sessions", schema, Column("token", String, primary_key=True),
                 parent("user_id", "accounts.id"), Column("expires", Integer, nullable=False, index=True))
students = Table("students", schema, Column("id", String, ForeignKey("accounts.id", ondelete="CASCADE"), primary_key=True),
                 *[Column(k, String, nullable=False) for k in
                   ("stage","group","studentPhone","parentPhone","lastCall","notes","registrationDate")])
groups = Table("groups", schema, key(), Column("stage", String, nullable=False),
               Column("name", String, nullable=False), Column("planned_lessons", Integer), UniqueConstraint("stage","name"))
lectures = Table("lectures", schema, key(), parent("student_id", "students.id"),
                 Column("title", String, nullable=False), Column("dateStudied", String, nullable=False), Column("attendance", Boolean), Column("grade", Integer))
comments = Table("comments", schema, key(), parent("lecture_id", "lectures.id"),
                 Column("text", String, nullable=False), Column("date", String, nullable=False))

payments = Table("payments", schema, key(), parent("student_id", "students.id"),
                 Column("date", String, nullable=False), Column("amount_minor", Integer, nullable=False),
                 Column("notes", String, nullable=False))
