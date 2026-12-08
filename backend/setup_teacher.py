from getpass import getpass
from sqlalchemy import select
from .auth import ROOT, encode, username
from .db import engine, users

def main():
    with engine.begin() as conn:
        if conn.scalar(select(users.c.id).where(users.c.role=="root")):
            raise SystemExit("Teacher account already exists")
        login = username(input("Teacher username: "))
        name = input("Teacher display name: ").strip() or login
        password = getpass("Teacher password (8-128 characters): ")
        if password != getpass("Confirm password: "):
            raise SystemExit("Passwords differ")
        conn.execute(users.insert().values(username=login,name=name,role="root",permissions=ROOT,secret=encode(password)))

if __name__ == "__main__":
    main()
