from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_superuser
from app.core.database import get_db
from app.core.limiter import limiter
from app.models.birthday_rsvp import BirthdayRsvp
from app.models.user import User
from app.schemas.birthday_rsvp import (
    BirthdayRsvpListResponse,
    BirthdayRsvpRow,
    BirthdayRsvpSubmitResponse,
    BirthdayRsvpWrite,
)

router = APIRouter(prefix="/public/rebecca", tags=["rebecca-invite"])

PARTY_SLUG = "rebecca"


@router.post("/rsvp", response_model=BirthdayRsvpSubmitResponse)
@limiter.limit("8/minute")
def submit_rsvp(
    request: Request,
    body: BirthdayRsvpWrite,
    db: Annotated[Session, Depends(get_db)],
) -> BirthdayRsvpSubmitResponse:
    existing = db.scalar(
        select(BirthdayRsvp).where(
            BirthdayRsvp.party_slug == PARTY_SLUG,
            func.lower(BirthdayRsvp.guardian_name) == body.guardian_name.lower(),
            func.lower(BirthdayRsvp.child_name) == body.child_name.lower(),
        )
    )
    now = datetime.now(UTC)
    if existing is None:
        row = BirthdayRsvp(
            party_slug=PARTY_SLUG,
            guardian_name=body.guardian_name,
            child_name=body.child_name,
            attending=body.attending,
            companions_count=body.companions_count if body.attending else 1,
            message=body.message,
            created_at=now,
            updated_at=now,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return BirthdayRsvpSubmitResponse(updated=False, rsvp=BirthdayRsvpRow.model_validate(row))

    existing.guardian_name = body.guardian_name
    existing.child_name = body.child_name
    existing.attending = body.attending
    existing.companions_count = body.companions_count if body.attending else 1
    existing.message = body.message
    existing.updated_at = now
    db.commit()
    db.refresh(existing)
    return BirthdayRsvpSubmitResponse(updated=True, rsvp=BirthdayRsvpRow.model_validate(existing))


@router.get("/rsvps", response_model=BirthdayRsvpListResponse)
@limiter.limit("30/minute")
def list_rsvps(
    request: Request,
    _: Annotated[User, Depends(get_current_superuser)],
    db: Annotated[Session, Depends(get_db)],
) -> BirthdayRsvpListResponse:
    rows = list(
        db.scalars(
            select(BirthdayRsvp)
            .where(BirthdayRsvp.party_slug == PARTY_SLUG)
            .order_by(BirthdayRsvp.updated_at.desc())
        )
    )
    attending = [row for row in rows if row.attending]
    declined = [row for row in rows if not row.attending]
    guests_expected = sum(row.companions_count for row in attending)
    return BirthdayRsvpListResponse(
        items=[BirthdayRsvpRow.model_validate(row) for row in rows],
        total=len(rows),
        attending_count=len(attending),
        declined_count=len(declined),
        guests_expected=guests_expected,
    )


@router.get("/health")
def rebecca_invite_health() -> dict[str, str]:
    return {"status": "ok", "party": PARTY_SLUG}
