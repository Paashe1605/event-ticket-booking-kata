from typing import Annotated, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.adapters.api.dependencies import get_current_user, get_tixie_service
from app.application.tixie_service import TixieService
from app.domain.entities import User

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    lang: str = Field(default="en", max_length=10)


class AssistantActionResponse(BaseModel):
    type: str
    label: str
    payload: dict[str, Any]


class AssistantChatResponse(BaseModel):
    message: str
    detected_lang: str
    suggestions: list[str]
    sources: list[str]
    action: AssistantActionResponse | None = None


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_tixie(
    body: AssistantChatRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    service: Annotated[TixieService, Depends(get_tixie_service)],
) -> AssistantChatResponse:
    reply = service.chat(current_user, body.message, body.lang)
    action = (
        AssistantActionResponse(
            type=reply.action.type.value,
            label=reply.action.label,
            payload=reply.action.payload,
        )
        if reply.action
        else None
    )
    return AssistantChatResponse(
        message=reply.message,
        detected_lang=reply.detected_lang,
        suggestions=reply.suggestions,
        sources=reply.sources,
        action=action,
    )
