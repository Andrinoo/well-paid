"""Guest RSVP table for Rebecca birthday invitation.

Revision ID: 057
Revises: 056
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = "057"
down_revision = "056"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "birthday_rsvps",
        sa.Column("id", UUID(as_uuid=True), nullable=False),
        sa.Column("party_slug", sa.String(length=40), nullable=False),
        sa.Column("guardian_name", sa.String(length=120), nullable=False),
        sa.Column("child_name", sa.String(length=120), nullable=False),
        sa.Column("attending", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("companions_count", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "party_slug",
            "guardian_name",
            "child_name",
            name="uq_birthday_rsvps_party_names",
        ),
    )
    op.create_index("ix_birthday_rsvps_party_slug", "birthday_rsvps", ["party_slug"])
    op.create_index("ix_birthday_rsvps_created_at", "birthday_rsvps", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_birthday_rsvps_created_at", table_name="birthday_rsvps")
    op.drop_index("ix_birthday_rsvps_party_slug", table_name="birthday_rsvps")
    op.drop_table("birthday_rsvps")
