import re
import secrets
from decimal import Decimal, InvalidOperation
from typing import Any

SUPPORTED_LANGS = {"en", "hi", "gu", "mr", "es", "fr", "de", "ja"}
CATEGORIES = ("concert", "conference", "sports", "theatre")
PREFIX_MAP = {"concert": "CONC", "conference": "CONF", "sports": "SPRT", "theatre": "THTR"}


def detect_language(message: str, lang_hint: str) -> str:
    if re.search(r"[\u0900-\u097f]", message):
        return "hi"
    if re.search(r"[\u0a80-\u0aff]", message):
        return "gu"
    if re.search(r"[\u3040-\u30ff\u4e00-\u9fff]", message):
        return "ja"
    hint = (lang_hint or "en").strip().lower()
    return hint if hint in SUPPORTED_LANGS else "en"


def extract_ticket_count(message: str) -> int:
    match = re.search(r"\b(\d+)\b", message)
    if not match:
        return 1
    return max(1, min(int(match.group(1)), 50))


def extract_category(message: str) -> str | None:
    lower = message.lower()
    return next((cat for cat in CATEGORIES if cat in lower), None)


def extract_max_price(message: str) -> Decimal | None:
    match = re.search(r"(?:under|below|max|<=)\s*\$?(\d+(?:\.\d+)?)", message, re.IGNORECASE)
    if not match:
        return None
    try:
        return Decimal(match.group(1))
    except InvalidOperation:
        return None


def extract_event_draft(message: str, year: int) -> dict[str, Any]:
    category = extract_category(message) or "conference"
    venue = "Main Hall"
    name = "New Event"

    at_match = re.search(
        r"\bat\s+([A-Za-z0-9\s\-]+?)(?:\s+(?:for|on|with)\b|$)", message, re.IGNORECASE
    )
    if at_match:
        venue = at_match.group(1).strip()

    cleaned = re.sub(
        r"^(?:please\s+)?(?:create|draft|add|new)\s+", "", message.strip(), flags=re.IGNORECASE
    )
    cleaned = re.sub(
        r"\b(?:concert|conference|sports|theatre|event)\b", "", cleaned, flags=re.IGNORECASE
    )
    if at_match:
        cleaned = cleaned[: cleaned.lower().find(" at ")] if " at " in cleaned.lower() else cleaned
    candidate_name = " ".join(cleaned.split()).strip(" -:")
    if candidate_name:
        name = candidate_name

    suffix = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(4))
    return {
        "event_code": f"{PREFIX_MAP[category]}-{year}-{suffix}",
        "name": name,
        "venue": venue,
        "category": category,
        "ticket_price": "50.00",
        "seats_available": 100,
    }
