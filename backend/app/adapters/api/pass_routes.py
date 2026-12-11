from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.adapters.api.dependencies import (
    get_current_user,
    get_pass_service,
    require_admin,
)
from app.application.pass_service import PassService
from app.domain.entities import User

router = APIRouter(prefix="/api/bookings", tags=["passes"])


class VerifyPassRequest(BaseModel):
    pass_token: str


@router.get("/{booking_id}/pass")
def get_booking_pass(
    booking_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    pass_service: Annotated[PassService, Depends(get_pass_service)],
) -> dict:
    return asdict(pass_service.get_booking_pass(current_user.id, booking_id))


@router.post("/verify-pass")
def verify_pass(
    payload: VerifyPassRequest,
    _: Annotated[User, Depends(require_admin)],
    pass_service: Annotated[PassService, Depends(get_pass_service)],
) -> dict:
    return asdict(pass_service.verify_pass(payload.pass_token))
