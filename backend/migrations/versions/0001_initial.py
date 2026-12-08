from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None

def col(name):
    return sa.Column(name, sa.String(), nullable=False)

def key():
    return sa.Column("id", sa.String(), primary_key=True)

def ref(name, table, primary=False):
    return sa.Column(name, sa.String(), sa.ForeignKey(table + ".id", ondelete="CASCADE"), primary_key=primary, nullable=False)

def upgrade():
    op.create_table("accounts", key(), col("username"), col("name"), col("role"), col("secret"),
                    sa.Column("permissions", sa.JSON(), nullable=False), sa.UniqueConstraint("username"))
    op.create_table("sessions", sa.Column("token", sa.String(), primary_key=True), ref("user_id","accounts"), sa.Column("expires",sa.Integer(),nullable=False))
    op.create_table("students", ref("id","accounts",True), *[col(k) for k in ("stage","group","studentPhone","parentPhone","lastCall","notes","registrationDate")])
    op.create_table("groups",key(),col("stage"),col("name"),sa.UniqueConstraint("stage","name"))
    op.create_table("lectures",key(),ref("student_id","students"),col("title"),col("dateStudied"))
    op.create_table("comments",key(),ref("lecture_id","lectures"),col("text"),col("date"))
    for table, column in [("sessions","user_id"),("lectures","student_id"),("comments","lecture_id")]:
        op.create_index("ix_"+table+"_"+column, table, [column])

def downgrade():
    for table in ("comments","lectures","groups","students","sessions","accounts"):
        op.drop_table(table)
