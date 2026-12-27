import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class BirthdayRsvpWrite(BaseModel):
    guardian_name: str = Field(min_length=2, max_length=120)
    child_name: str = Field(min_length=2, max_length=120)
    attending: bool = True
    companions_count: int = Field(default=1, ge=1, le=12)
    message: str | None = Field(default=None, max_length=500)

    @field_validator("guardian_name", "child_name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        if isinstance(value, str):
            return " ".join(value.split())
        return value

    @field_validator("message", mode="before")
    @classmethod
    def strip_message(cls, value: object) -> object:
        if value is None:
            return None
        if isinstance(value, str):
            text = value.strip()
            return text or None
        return value

    @field_validator("companions_count")
    @classmethod
    def companions_when_absent(cls, value: int, info) -> int:
        attending = info.data.get("attending", True)
        if attending is False:
            return 1
        return value


class BirthdayRsvpRow(BaseModel):
    id: uuid.UUID
    party_slug: str
    guardian_name: str
    child_name: str
    attending: bool
    companions_count: int
    message: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BirthdayRsvpListResponse(BaseModel):
    items: list[BirthdayRsvpRow]
    total: int
    attending_count: int
    declined_count: int
    guests_expected: int


class BirthdayRsvpSubmitResponse(BaseModel):
    ok: bool = True
    updated: bool = False
    rsvp: BirthdayRsvpRow
