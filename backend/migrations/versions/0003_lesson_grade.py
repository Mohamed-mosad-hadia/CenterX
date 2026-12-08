from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"

def upgrade():
    op.add_column("lectures", sa.Column("grade", sa.Integer(), nullable=True))

def downgrade():
    with op.batch_alter_table("lectures") as table:
        table.drop_column("grade")
