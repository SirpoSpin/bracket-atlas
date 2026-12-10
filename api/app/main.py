from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import httpx
import asyncio
from pydantic import BaseModel
from app.startgg import parse_event_slug
from app.database import get_connection, init_database

app = FastAPI(
    title="Bracket Atlas API",
    version="0.1.0",
)


@app.on_event("startup")
async def startup() -> None:
    init_database()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class AttendanceRequest(BaseModel):
    url: str
    api_key: str


class H2HRequest(BaseModel):
    player_ids: list[int]


class PlayerScrapeRequest(BaseModel):
    api_key: str


US_STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho",
    "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi",
    "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
    "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia",
    "WI": "Wisconsin", "WY": "Wyoming", "DC": "District of Columbia",
}


def title_location_part(value: str | None) -> str | None:
    if not value:
        return None
    value = " ".join(str(value).strip().split())
    if not value:
        return None
    if value.upper() in {"US", "USA"}:
        return "United States"
    if value.upper() in US_STATES:
        return US_STATES[value.upper()]
    if value.title() in US_STATES.values():
        return value.title()
    return value.title()


def normalize_profile_location(location: str | dict | None) -> str | None:
    if not location:
        return None
    if isinstance(location, str):
        parts = [part.strip() for part in location.split(",") if part.strip()]
        if not parts:
            return None
        normalized_parts = [title_location_part(part) for part in parts]
        return ", ".join(part for part in normalized_parts if part)

    city = title_location_part(location.get("city"))
    state = title_location_part(location.get("state"))
    country = title_location_part(location.get("country"))

    if city and state:
        return f"{city}, {state}"
    if state:
        return state
    if city:
        return city
    return country


def extract_city_state(location: str | None) -> str | None:
    if not location:
        return None

    import re

    zip_match = re.search(
        r",\s*([^,\n]+),\s*([A-Z]{2})\s*\d{5}(?:-\d{4})?",
        f", {location}",
    )
    if zip_match:
        city = zip_match.group(1).strip()
        state = zip_match.group(2)
        return f"{city}, {state}"

    parts = [part.strip() for part in location.split(",") if part.strip()]
    for index in range(len(parts) - 1):
        state_match = re.fullmatch(r"[A-Z]{2}", parts[index + 1])
        if state_match:
            city = parts[index]
            if city.lower() not in {"usa", "us"}:
                return f"{city}, {state_match.group(0)}"

    return None


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


def parse_set_score(display_score: str | None) -> tuple[int | None, int | None]:
    if not display_score:
        return None, None
    scores = []
    for value in display_score.replace("-", " ").replace("–", " ").replace("—", " ").split():
        if value.isdigit():
            scores.append(int(value))
    if len(scores) >= 2:
        return scores[0], scores[1]
    return None, None


def player_name_and_id(participant: dict | None) -> tuple[int | None, str | None]:
    if not participant:
        return None, None
    player = participant.get("player") or {}
    return player.get("id"), player.get("gamerTag")


async def scrape_player_sets(player_id: int, api_key: str) -> None:
    cutoff_epoch = int(__import__("time").time()) - (365 * 24 * 60 * 60)
    query = """
    query PlayerSets($playerId: ID!, $page: Int!, $updatedAfter: Timestamp) {
      player(id: $playerId) {
        sets(page: $page, perPage: 25, filters: { updatedAfter: $updatedAfter }) {
          pageInfo { totalPages }
          nodes {
            id
            completedAt
            displayScore
            winnerId
            event {
              name
              isOnline
              tournament {
                name
                venueAddress
                city
                addrState
                countryCode
              }
            }
            slots {
              entrant {
                id
                participants {
                  player {
                    id
                    gamerTag
                  }
                }
              }
            }
            games {
              selections {
                selectionType
                selectionValue
                character {
                  id
                  name
                }
              }
            }
          }
        }
      }
    }
    """
    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
    }
    set_count = 0

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            page = 1
            total_pages = 1
            while page <= total_pages:
                response = None
                for attempt in range(3):
                    try:
                        response = await client.post(
                            "https://api.start.gg/gql/alpha",
                            headers=headers,
                            json={
                                "query": query,
                                "variables": {
                                    "playerId": str(player_id),
                                    "page": page,
                                    "updatedAfter": cutoff_epoch,
                                },
                            },
                        )
                        break
                    except httpx.TimeoutException:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(0.5 * (attempt + 1))
                if response is None:
                    raise RuntimeError("start.gg API request did not return a response")
                if response.status_code >= 400:
                    raise RuntimeError(
                        f"start.gg API returned HTTP {response.status_code}"
                    )
                payload = response.json()
                if payload.get("errors"):
                    raise RuntimeError(
                        payload["errors"][0].get(
                            "message",
                            "start.gg API request failed",
                        )
                    )
                player = payload.get("data", {}).get("player")
                if not player:
                    raise RuntimeError("Player not found")

                sets = player.get("sets") or {}
                total_pages = sets.get("pageInfo", {}).get("totalPages", 1)
                for set_item in sets.get("nodes") or []:
                    completed_at = set_item.get("completedAt")
                    completed_epoch = (
                        int(completed_at)
                        if isinstance(completed_at, (int, float))
                        else int(__import__("datetime").datetime.fromisoformat(
                            str(completed_at).replace("Z", "+00:00")
                        ).timestamp())
                        if completed_at
                        else None
                    )
                    if completed_epoch and completed_epoch < cutoff_epoch:
                        page = total_pages + 1
                        break
                    completed_datetime = (
                        __import__("datetime").datetime.fromtimestamp(
                            completed_epoch,
                            tz=__import__("datetime").timezone.utc,
                        )
                        if completed_epoch
                        else None
                    )

                    slots = set_item.get("slots") or []
                    opponent_id = None
                    opponent_name = None
                    player_name = None
                    for slot in slots:
                        entrant = slot.get("entrant") or {}
                        for participant in entrant.get("participants") or []:
                            participant_id, participant_name = player_name_and_id(participant)
                            if participant_id == player_id:
                                player_name = participant_name
                            elif participant_id:
                                opponent_id = participant_id
                                opponent_name = participant_name

                    player_score, opponent_score = parse_set_score(
                        set_item.get("displayScore")
                    )
                    characters = sorted(
                        {
                            str(
                                (selection.get("character") or {}).get("name")
                                or selection.get("selectionValue")
                            )
                            for game in set_item.get("games") or []
                            for selection in game.get("selections") or []
                            if selection.get("selectionValue") is not None
                        }
                    )
                    event = set_item.get("event") or {}
                    tournament = event.get("tournament") or {}
                    location_parts = [
                        tournament.get("venueAddress"),
                        tournament.get("city"),
                        tournament.get("addrState"),
                        tournament.get("countryCode"),
                    ]
                    location_name = ", ".join(
                        str(part) for part in location_parts if part
                    ) or None

                    with get_connection() as connection:
                        connection.execute(
                            """
                            INSERT INTO player_sets (
                                set_id, player_id, player_name, opponent_id, opponent_name,
                                player_score, opponent_score, tournament_name,
                                tournament_location, event_name, is_wifi, characters, completed_at
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s)
                            ON CONFLICT (set_id, player_id) DO UPDATE SET
                                player_id = EXCLUDED.player_id,
                                player_name = EXCLUDED.player_name,
                                opponent_id = EXCLUDED.opponent_id,
                                opponent_name = EXCLUDED.opponent_name,
                                player_score = EXCLUDED.player_score,
                                opponent_score = EXCLUDED.opponent_score,
                                tournament_name = EXCLUDED.tournament_name,
                                tournament_location = EXCLUDED.tournament_location,
                                event_name = EXCLUDED.event_name,
                                is_wifi = EXCLUDED.is_wifi,
                                characters = EXCLUDED.characters,
                                completed_at = EXCLUDED.completed_at,
                                updated_at = CURRENT_TIMESTAMP
                            """,
                            (
                                set_item["id"],
                                player_id,
                                player_name,
                                opponent_id,
                                opponent_name,
                                player_score,
                                opponent_score,
                                tournament.get("name"),
                                location_name,
                                event.get("name"),
                                bool(event.get("isOnline")),
                                __import__("json").dumps(characters),
                                completed_datetime,
                            ),
                        )
                    set_count += 1
                page += 1

        with get_connection() as connection:
            connection.execute(
                """
                UPDATE scrape_jobs
                SET status = 'ready', set_count = %s, error = NULL,
                    last_scraped_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP
                WHERE player_id = %s
                """,
                (set_count, player_id),
            )
    except Exception as error:
        error_message = str(error).strip() or error.__class__.__name__
        with get_connection() as connection:
            connection.execute(
                """
                UPDATE scrape_jobs
                SET status = 'error', error = %s, updated_at = CURRENT_TIMESTAMP
                WHERE player_id = %s
                """,
                (error_message, player_id),
            )


@app.post("/api/players/{player_id}/scrape")
async def start_player_scrape(
    player_id: int,
    request: PlayerScrapeRequest,
    background_tasks: BackgroundTasks,
) -> dict:
    if not request.api_key.strip():
        raise HTTPException(status_code=400, detail="A start.gg API key is required")

    with get_connection() as connection:
        existing_job = connection.execute(
            """
            SELECT status, last_scraped_at
            FROM scrape_jobs
            WHERE player_id = %s
            """,
            (player_id,),
        ).fetchone()
        if (
            existing_job
            and existing_job["status"] == "ready"
            and existing_job["last_scraped_at"] is not None
        ):
            from datetime import datetime, timezone, timedelta

            if datetime.now(timezone.utc) - existing_job["last_scraped_at"] < timedelta(hours=24):
                return {
                    "player_id": player_id,
                    "status": "ready",
                    "skipped": True,
                    "last_scraped_at": existing_job["last_scraped_at"].isoformat(),
                }

        if existing_job and existing_job["status"] == "loading":
            return {"player_id": player_id, "status": "loading", "already_running": True}

        connection.execute(
            """
            INSERT INTO scrape_jobs (
                player_id, status, set_count, error, updated_at
            ) VALUES (%s, 'loading', 0, NULL, CURRENT_TIMESTAMP)
            ON CONFLICT (player_id) DO UPDATE SET
                status = 'loading',
                set_count = 0,
                error = NULL,
                updated_at = CURRENT_TIMESTAMP
            """,
            (player_id,),
        )
    background_tasks.add_task(
        scrape_player_sets,
        player_id,
        request.api_key,
    )
    return {"player_id": player_id, "status": "loading"}


@app.get("/api/players/{player_id}/scrape")
def player_scrape_status(player_id: int) -> dict:
    with get_connection() as connection:
        job = connection.execute(
            "SELECT * FROM scrape_jobs WHERE player_id = %s",
            (player_id,),
        ).fetchone()
    if not job:
        return {
            "player_id": player_id,
            "status": "idle",
            "set_count": 0,
            "last_scraped_at": None,
        }
    return {
        "player_id": player_id,
        "status": job["status"],
        "set_count": job["set_count"],
        "error": job["error"],
        "last_scraped_at": (
            job["last_scraped_at"].isoformat()
            if job["last_scraped_at"] is not None
            else None
        ),
    }


@app.post("/api/players/h2h")
async def player_h2h(request: H2HRequest) -> dict:
    if len(request.player_ids) != 2:
        raise HTTPException(
            status_code=400,
            detail="Exactly two player IDs are required",
        )
    if request.player_ids[0] == request.player_ids[1]:
        raise HTTPException(
            status_code=400,
            detail="Player IDs must be different",
        )

    first_id, second_id = request.player_ids
    try:
        with get_connection() as connection:
            rows = connection.execute(
                """
                SELECT set_id, player_id, player_name, opponent_id, opponent_name,
                       player_score, opponent_score, tournament_name,
                       tournament_location, completed_at
                FROM player_sets
                WHERE (player_id = %s AND opponent_id = %s)
                   OR (player_id = %s AND opponent_id = %s)
                ORDER BY completed_at DESC NULLS LAST, set_id DESC
                """,
                (first_id, second_id, second_id, first_id),
            ).fetchall()
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Unable to read head-to-head data",
        ) from error

    unique_rows = {}
    for row in rows:
        unique_rows.setdefault(row["set_id"], row)

    first_name = None
    second_name = None
    first_set_count = 0
    second_set_count = 0
    matches = []

    for row in unique_rows.values():
        if row["player_id"] == first_id:
            normalized_first_name = row["player_name"] or f"Player {first_id}"
            normalized_second_name = row["opponent_name"] or f"Player {second_id}"
            first_score = row["player_score"]
            second_score = row["opponent_score"]
        else:
            normalized_first_name = row["opponent_name"] or f"Player {first_id}"
            normalized_second_name = row["player_name"] or f"Player {second_id}"
            first_score = row["opponent_score"]
            second_score = row["player_score"]

        first_name = first_name or normalized_first_name
        second_name = second_name or normalized_second_name

        if first_score is not None and second_score is not None:
            if first_score > second_score:
                first_set_count += 1
            elif second_score > first_score:
                second_set_count += 1

        if len(matches) < 5:
            matches.append(
                {
                    "player1_name": normalized_first_name,
                    "player1_score": first_score or 0,
                    "player2_score": second_score or 0,
                    "player2_name": normalized_second_name,
                    "tournament_name": row["tournament_name"] or "Unknown tournament",
                    "tournament_location": extract_city_state(row["tournament_location"]),
                    "match_date": (
                        row["completed_at"].isoformat()
                        if row["completed_at"] is not None
                        else None
                    ),
                }
            )

    first_name = first_name or f"Player {first_id}"
    second_name = second_name or f"Player {second_id}"

    return {
        "player1_id": first_id,
        "player2_id": second_id,
        "player1_name": first_name,
        "player2_name": second_name,
        "player1_set_count": first_set_count,
        "player2_set_count": second_set_count,
        "matches": matches,
    }


@app.post("/api/tournaments/attendance")
async def tournament_attendance(request: AttendanceRequest) -> dict:
    try:
        event_slug = parse_event_slug(request.url)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    if not request.api_key.strip():
        raise HTTPException(status_code=400, detail="A start.gg API key is required")

    query = """
    query EventAttendance($slug: String!, $page: Int!) {
      event(slug: $slug) {
        id
        name
        tournament {
          id
          name
          slug
        }
        entrants(query: { page: $page, perPage: 100 }) {
          pageInfo {
            totalPages
          }
          nodes {
            id
            name
            participants {
              player {
                id
                gamerTag
                prefix
                user {
                  genderPronoun
                  location {
                    city
                    state
                    country
                  }
                }
              }
            }
          }
        }
      }
    }
    """
    full_slug = event_slug
    headers = {
        "Authorization": f"Bearer {request.api_key.strip()}",
        "Content-Type": "application/json",
    }
    players: dict[int, dict] = {}
    tournament = None

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(
                20.0,
                connect=5.0,
                read=20.0,
                write=5.0,
                pool=5.0,
            ),
        ) as client:
            page = 1
            total_pages = 1
            while page <= total_pages and page <= 50:
                response = await client.post(
                    "https://api.start.gg/gql/alpha",
                    headers=headers,
                    json={
                        "query": query,
                        "variables": {"slug": full_slug, "page": page},
                    },
                )
                if response.status_code >= 400:
                    raise HTTPException(
                        status_code=502,
                        detail=f"start.gg API returned HTTP {response.status_code}",
                    )
                try:
                    payload = response.json()
                except ValueError as error:
                    raise HTTPException(
                        status_code=502,
                        detail="start.gg API returned an invalid response",
                    ) from error
                if payload.get("errors"):
                    message = payload["errors"][0].get("message", "start.gg API request failed")
                    raise HTTPException(status_code=502, detail=message)
                event = payload.get("data", {}).get("event")
                if not event:
                    raise HTTPException(status_code=404, detail="Event not found")
                tournament = event.get("tournament")
                entrants = event.get("entrants") or {}
                total_pages = entrants.get("pageInfo", {}).get("totalPages", 1)
                for entrant in entrants.get("nodes") or []:
                    for participant in entrant.get("participants") or []:
                        player = participant.get("player")
                        if not player:
                            continue
                        player_id = player["id"]
                        user = player.get("user") or {}
                        user_location = user.get("location")
                        user_location = normalize_profile_location(user_location)
                        with get_connection() as connection:
                            connection.execute(
                                """
                                INSERT INTO players (
                                    id, prefix, gamer_tag, pronouns,
                                    location, updated_at
                                ) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
                                ON CONFLICT (id) DO UPDATE SET
                                    prefix = EXCLUDED.prefix,
                                    gamer_tag = EXCLUDED.gamer_tag,
                                    pronouns = EXCLUDED.pronouns,
                                    location = COALESCE(EXCLUDED.location, players.location),
                                    updated_at = CURRENT_TIMESTAMP
                                """,
                                (
                                    player_id,
                                    player.get("prefix"),
                                    player.get("gamerTag") or entrant.get("name") or "",
                                    user.get("genderPronoun"),
                                    user_location,
                                ),
                            )
                            if user_location is None:
                                existing_player = connection.execute(
                                    "SELECT location FROM players WHERE id = %s",
                                    (player_id,),
                                ).fetchone()
                                if existing_player:
                                    user_location = existing_player["location"]
                        players[player_id] = {
                            "id": player_id,
                            "gamer_tag": player.get("gamerTag") or entrant.get("name") or "",
                            "prefix": player.get("prefix"),
                            "pronouns": user.get("genderPronoun"),
                            "location": user_location,
                            "main_character": None,
                            "secondary_characters": [],
                        }
                page += 1
    except HTTPException:
        raise
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(status_code=502, detail="Unable to reach start.gg API") from error

    player_list = list(players.values())
    return {
        "ready": True,
        "scrape_required": False,
        "status": "ready",
        "tournament": tournament or {"slug": event_slug.split("/")[1], "name": "Tournament"},
        "event": {"slug": event_slug.split("/")[-1]},
        "player_count": len(player_list),
        "players": player_list,
        "source": "startgg-api",
    }
