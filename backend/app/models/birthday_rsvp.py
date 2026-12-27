from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class BirthdayRsvp(Base):
    __tablename__ = "birthday_rsvps"
    __table_args__ = (
        UniqueConstraint(
            "party_slug",
            "guardian_name",
            "child_name",
            name="uq_birthday_rsvps_party_names",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    party_slug: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    guardian_name: Mapped[str] = mapped_column(String(120), nullable=False)
    child_name: Mapped[str] = mapped_column(String(120), nullable=False)
    attending: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    companions_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
    )
