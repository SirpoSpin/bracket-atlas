import pytest
from fastapi.testclient import TestClient

from app.main import app, normalize_profile_location
from app.startgg import parse_event_slug, parse_tournament_slug

client = TestClient(app)


def test_h2h_accepts_two_player_ids() -> None:
    response = client.post("/api/players/h2h", json={"player_ids": [101, 102]})

    assert response.status_code == 200
    data = response.json()
    assert data["player1_id"] == 101
    assert data["player2_id"] == 102
    assert "matches" in data
    assert "player1_set_count" in data
    assert "player2_set_count" in data


@pytest.mark.parametrize("player_ids", [[101], [101, 102, 103], [101, 101]])
def test_h2h_rejects_invalid_player_ids(player_ids: list[int]) -> None:
    response = client.post("/api/players/h2h", json={"player_ids": player_ids})

    assert response.status_code == 400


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


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        (
            "https://www.start.gg/tournament/genesis-x/event/super-smash-bros-melee",
            "tournament/genesis-x/event/super-smash-bros-melee",
        ),
        (
            "start.gg/tournament/test_123/event/multi_salt/details",
            "tournament/test_123/event/multi_salt",
        ),
    ],
)
def test_parse_event_slug(url: str, expected: str) -> None:
    assert parse_event_slug(url) == expected


@pytest.mark.parametrize(
    "url",
    [
        "",
        "https://example.com/tournament/test/event/melee",
        "https://start.gg/tournament/test",
        "https://start.gg/tournament/test/event/",
    ],
)
def test_parse_event_slug_rejects_invalid_urls(url: str) -> None:
    with pytest.raises(ValueError):
        parse_event_slug(url)
