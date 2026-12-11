from dataclasses import dataclass
from enum import StrEnum
from typing import Any


class AssistantActionType(StrEnum):
    BOOK_TICKETS = "book_tickets"
    PREFILL_EVENT = "prefill_event"
    NAVIGATE = "navigate"


@dataclass(frozen=True, slots=True)
class AssistantAction:
    type: AssistantActionType
    label: str
    payload: dict[str, Any]


@dataclass(frozen=True, slots=True)
class AssistantReply:
    message: str
    detected_lang: str
    suggestions: list[str]
    sources: list[str]
    action: AssistantAction | None = None
