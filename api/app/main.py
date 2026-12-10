from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.startgg import parse_tournament_slug

app = FastAPI(
    title="Bracket Atlas API",
    version="0.1.0",
)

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


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/tournaments/attendance")
async def tournament_attendance(request: AttendanceRequest) -> dict:
    try:
        slug = parse_tournament_slug(request.url)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    return {
        "ready": True,
        "scrape_required": False,
        "status": "ready",
        "tournament": {
            "id": 1001,
            "slug": slug,
            "name": "Test Tournament",
        },
        "player_count": 6,
        "players": [
            {"id": 101, "gamer_tag": "Alpha", "prefix": "TS"},
            {"id": 102, "gamer_tag": "Bravo", "prefix": "T1"},
            {"id": 103, "gamer_tag": "Charlie", "prefix": "GG"},
            {"id": 104, "gamer_tag": "Delta", "prefix": "RC"},
            {"id": 105, "gamer_tag": "Echo", "prefix": "MX"},
            {"id": 106, "gamer_tag": "Foxtrot", "prefix": "SS"},
        ],
        "source": "test-data",
    }
