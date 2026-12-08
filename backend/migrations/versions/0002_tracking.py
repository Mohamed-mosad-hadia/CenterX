from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"

def upgrade():
    op.add_column("lectures", sa.Column("attendance", sa.Boolean(), nullable=True))
    op.create_table(
        "payments",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("student_id", sa.String(), sa.ForeignKey("students.id", ondelete="CASCADE"), nullable=False),
        sa.Column("date", sa.String(), nullable=False),
        sa.Column("amount_minor", sa.Integer(), nullable=False),
        sa.Column("notes", sa.String(), nullable=False),
    )
    op.create_index("ix_payments_student_id", "payments", ["student_id"])

def downgrade():
    op.drop_table("payments")
    with op.batch_alter_table("lectures") as table:
        table.drop_column("attendance")
