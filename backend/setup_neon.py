"""Create the schema and first teacher in a fresh PostgreSQL database."""
import os
from getpass import getpass

from alembic import command
from alembic.config import Config
from sqlalchemy.engine import make_url


def main():
    database_url = os.getenv("DATABASE_URL") or getpass("Neon direct connection URL (hidden): ").strip()
    url = make_url(database_url)
    if url.get_backend_name() not in {"postgres", "postgresql"}:
        raise SystemExit("A PostgreSQL connection URL is required.")
    if not url.host or "-pooler." in url.host:
        raise SystemExit("Use the direct connection URL from Neon, with connection pooling turned off.")
    os.environ["DATABASE_URL"] = database_url

    from .setup_teacher import main as setup_teacher

    command.upgrade(Config("alembic.ini"), "head")
    setup_teacher()


if __name__ == "__main__":
    main()
