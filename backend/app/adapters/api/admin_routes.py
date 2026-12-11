from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.adapters.api.dependencies import get_admin_service, require_admin
from app.application.admin_service import AdminService
from app.domain.entities import User

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/analytics")
def get_analytics(
    _: Annotated[User, Depends(require_admin)],
    admin_service: Annotated[AdminService, Depends(get_admin_service)],
) -> dict:
    return asdict(admin_service.get_analytics())


@router.get("/events/{event_id}/attendees.csv")
def export_attendees_csv(
    event_id: str,
    _: Annotated[User, Depends(require_admin)],
    admin_service: Annotated[AdminService, Depends(get_admin_service)],
) -> Response:
    event_code, csv_text = admin_service.export_event_attendees_csv(event_id)
    headers = {
        "Content-Disposition": f'attachment; filename="attendees-{event_code}.csv"'
    }
    return Response(content=csv_text, media_type="text/csv", headers=headers)
