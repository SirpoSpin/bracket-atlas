import pytest

from app.startgg import parse_tournament_slug


@pytest.mark.parametrize(
    ("url", "slug"),
    [
        ("https://www.start.gg/tournament/genesis-x", "genesis-x"),
        ("start.gg/tournament/super-tournament/events", "super-tournament"),
        ("https://start.gg/tournament/test_123/details", "test_123"),
    ],
)
def test_parse_tournament_slug(url: str, slug: str) -> None:
    assert parse_tournament_slug(url) == slug


@pytest.mark.parametrize(
    "url",
    [
        "",
        "https://example.com/tournament/test",
        "https://start.gg/events/test",
        "https://start.gg/tournament/",
    ],
)
def test_parse_tournament_slug_rejects_invalid_urls(url: str) -> None:
    with pytest.raises(ValueError):
        parse_tournament_slug(url)
