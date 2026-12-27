from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.schemas.birthday_rsvp import BirthdayRsvpWrite


def test_rsvp_write_normalizes_fields() -> None:
    body = BirthdayRsvpWrite(
        guardian_name="  Ana   Silva ",
        child_name=" Lia ",
        attending=True,
        companions_count=3,
        message="  Vamos sim!  ",
    )
    assert body.guardian_name == "Ana Silva"
    assert body.child_name == "Lia"
    assert body.message == "Vamos sim!"


def test_rsvp_write_requires_names() -> None:
    with pytest.raises(ValidationError):
        BirthdayRsvpWrite(
            guardian_name="A",
            child_name="Lia",
        )
