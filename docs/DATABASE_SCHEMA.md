# Database DDL and ERD

This document describes the SQLite application schema defined by [`backend/migrations/versions/0001_initial.py`](../backend/migrations/versions/0001_initial.py) and [`backend/db.py`](../backend/db.py). The migration is the source of truth for deployed schema changes. The SQL below is an equivalent, readable SQLite DDL representation of migration `0001`; it is documentation, not a replacement for running Alembic. No database rows are included.

## DDL

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE accounts (
    id          VARCHAR NOT NULL PRIMARY KEY,
    username    VARCHAR NOT NULL UNIQUE,
    name        VARCHAR NOT NULL,
    role        VARCHAR NOT NULL,
    secret      VARCHAR NOT NULL,
    permissions JSON    NOT NULL
);

CREATE TABLE sessions (
    token   VARCHAR NOT NULL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    expires INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES accounts (id) ON DELETE CASCADE
);

CREATE TABLE students (
    id               VARCHAR NOT NULL PRIMARY KEY,
    stage            VARCHAR NOT NULL,
    "group"          VARCHAR NOT NULL,
    studentPhone     VARCHAR NOT NULL,
    parentPhone      VARCHAR NOT NULL,
    lastCall         VARCHAR NOT NULL,
    notes            VARCHAR NOT NULL,
    registrationDate VARCHAR NOT NULL,
    FOREIGN KEY (id) REFERENCES accounts (id) ON DELETE CASCADE
);

CREATE TABLE groups (
    id    VARCHAR NOT NULL PRIMARY KEY,
    stage VARCHAR NOT NULL,
    name  VARCHAR NOT NULL,
    UNIQUE (stage, name)
);

CREATE TABLE lectures (
    id          VARCHAR NOT NULL PRIMARY KEY,
    student_id  VARCHAR NOT NULL,
    title       VARCHAR NOT NULL,
    dateStudied VARCHAR NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
);

CREATE TABLE comments (
    id         VARCHAR NOT NULL PRIMARY KEY,
    lecture_id VARCHAR NOT NULL,
    text       VARCHAR NOT NULL,
    date       VARCHAR NOT NULL,
    FOREIGN KEY (lecture_id) REFERENCES lectures (id) ON DELETE CASCADE
);

CREATE INDEX ix_sessions_user_id ON sessions (user_id);
CREATE INDEX ix_lectures_student_id ON lectures (student_id);
CREATE INDEX ix_comments_lecture_id ON comments (lecture_id);
```

Alembic also maintains its own `alembic_version` bookkeeping table. The SQLAlchemy SQLite connection enables foreign key enforcement with `PRAGMA foreign_keys=ON`; the pragma must also be enabled by any other SQLite client that modifies the database.

## ERD

```mermaid
erDiagram
    accounts ||--o{ sessions : "has"
    accounts ||--o| students : "student profile"
    students ||--o{ lectures : "studies"
    lectures ||--o{ comments : "has"

    accounts {
        string id PK
        string username UK
        string name
        string role
        string secret
        json permissions
    }
    sessions {
        string token PK
        string user_id FK
        int expires
    }
    students {
        string id PK,FK
        string stage
        string group
        string studentPhone
        string parentPhone
        string lastCall
        string notes
        string registrationDate
    }
    groups {
        string id PK
        string stage
        string name
    }
    lectures {
        string id PK
        string student_id FK
        string title
        string dateStudied
    }
    comments {
        string id PK
        string lecture_id FK
        string text
        string date
    }
```

`groups` is deliberately separate in the ERD: `students.stage` and `students."group"` hold the stage and group name as strings, but there is **no database foreign key** to `groups`. The application updates matching student strings when a group is renamed. The uniqueness rule on `groups` covers the **pair** `(stage, name)`, not either column individually.

## Column and relationship notes

- `accounts` stores root, assistant, and student identities. `role` is a string with no database `CHECK` constraint. `secret` holds the password verifier, not plaintext. `permissions` is a SQLAlchemy JSON column; SQLite stores JSON values without a native JSON storage class.
- A student profile shares its primary key with its account (`students.id → accounts.id`). Root and assistant accounts have no student row. Deleting an account cascades to its sessions and, if present, its student profile, lectures, and comments.
- A session token is the primary key of `sessions`; `expires` is a Unix timestamp in seconds, as used by the authentication code.
- `lastCall`, `registrationDate`, `dateStudied`, and comment `date` are strings rather than SQLite date/time columns. The API formats calendar dates as ISO strings and comment timestamps as ISO date-times.
- Student, lecture, comment, and group IDs are created by application code. The migration defines no SQL default for those IDs.
- There are no database tables for attendance, grades, or payments in migration `0001`.

## Source references

- [Initial Alembic migration](../backend/migrations/versions/0001_initial.py)
- [SQLAlchemy table definitions and SQLite connection](../backend/db.py)
- [API data operations](../backend/api.py)
