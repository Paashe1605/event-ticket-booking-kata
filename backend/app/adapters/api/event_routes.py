from datetime import datetime
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.adapters.api.dependencies import (
    get_current_user,
    get_event_service,
    require_admin,
)
from app.adapters.api.schemas import EventResponse, EventUpsertRequest
from app.application.event_service import EventService
from app.domain.entities import EventSearchFilter, User

router = APIRouter(prefix="/api/events", tags=["events"])


def _build_search_filter(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    limit: int = 50,
    offset: int = 0,
) -> EventSearchFilter:
    return EventSearchFilter(
        name=name, venue=venue, category=category,
        date_from=date_from, date_to=date_to,
        min_price=min_price, max_price=max_price,
        limit=limit, offset=offset,
    )


@router.get("", response_model=list[EventResponse])
def list_upcoming_events(
    _: Annotated[User, Depends(get_current_user)],
    event_service: Annotated[EventService, Depends(get_event_service)],
    limit: int = 50,
    offset: int = 0,
) -> list[EventResponse]:
    events = event_service.list_upcoming_events(limit=limit, offset=offset)
    return [EventResponse.from_domain(e) for e in events]


@router.get("/search", response_model=list[EventResponse])
def search_events(
    _: Annotated[User, Depends(get_current_user)],
    filters: Annotated[EventSearchFilter, Depends(_build_search_filter)],
    event_service: Annotated[EventService, Depends(get_event_service)],
) -> list[EventResponse]:
    events = event_service.search_events(filters)
    return [EventResponse.from_domain(e) for e in events]


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventUpsertRequest,
    _: Annotated[User, Depends(require_admin)],
    event_service: Annotated[EventService, Depends(get_event_service)],
) -> EventResponse:
    event = event_service.create_event(
        payload.event_code, payload.name, payload.venue, payload.category,
        payload.event_datetime, payload.ticket_price, payload.seats_available,
        payload.banner_url, payload.logo_url,
    )
    return EventResponse.from_domain(event)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: str,
    payload: EventUpsertRequest,
    _: Annotated[User, Depends(require_admin)],
    event_service: Annotated[EventService, Depends(get_event_service)],
) -> EventResponse:
    event = event_service.update_event(
        event_id, payload.event_code, payload.name, payload.venue,
        payload.category, payload.event_datetime, payload.ticket_price,
        payload.seats_available, payload.banner_url, payload.logo_url,
    )
    return EventResponse.from_domain(event)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: str,
    _: Annotated[User, Depends(require_admin)],
    event_service: Annotated[EventService, Depends(get_event_service)],
) -> Response:
    event_service.delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
