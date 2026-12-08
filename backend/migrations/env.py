from alembic import context
from backend.db import engine, schema

with engine.begin() as conn:
    context.configure(connection=conn, target_metadata=schema, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
