from alembic import op
import sqlalchemy as sa

revision = "0004"
down_revision = "0003"

def upgrade():
    op.add_column("groups", sa.Column("planned_lessons", sa.Integer(), nullable=True))

def downgrade():
    with op.batch_alter_table("groups") as table:
        table.drop_column("planned_lessons")
