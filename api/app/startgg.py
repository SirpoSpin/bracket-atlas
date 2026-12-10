import re
from urllib.parse import urlparse


def parse_tournament_slug(url: str) -> str:
    value = url.strip()
    if not value:
        raise ValueError("A start.gg tournament URL is required")

    if "://" not in value:
        value = f"https://{value}"

    parsed = urlparse(value)
    if parsed.hostname not in {"start.gg", "www.start.gg"}:
        raise ValueError("URL must belong to start.gg")

    segments = [segment for segment in parsed.path.split("/") if segment]
    if "tournament" not in segments:
        raise ValueError("URL must contain /tournament/")

    tournament_index = segments.index("tournament")
    if tournament_index + 1 >= len(segments):
        raise ValueError("Tournament slug is missing")

    slug = segments[tournament_index + 1]
    if not re.fullmatch(r"[A-Za-z0-9_-]+", slug):
        raise ValueError("Tournament slug is invalid")
    return slug


