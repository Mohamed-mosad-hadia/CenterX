from alembic import op

revision = "0005"
down_revision = "0004"

def upgrade():
    op.create_index("ix_sessions_expires", "sessions", ["expires"])

def downgrade():
    op.drop_index("ix_sessions_expires", table_name="sessions")
