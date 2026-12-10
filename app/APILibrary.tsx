import type { H2HMatch, TournamentPlayer } from "./types/QueryItem";

const API_BASE_URL = "http://localhost:8000";
export const TOURNAMENT_REQUEST_TIMEOUT_MS = 35000;

export interface TournamentStatusResult {
  ready?: boolean;
  scrape_required?: boolean;
  scraping_required?: boolean;
  needs_scrape?: boolean;
  requires_scrape?: boolean;
  status?: "loading" | "processing" | "scraping" | "ready";
  tournament?: {
    name?: string;
  };
  players?: TournamentPlayer[];
}

export interface H2HResult {
  player1_id: number;
  player2_id: number;
  player1_set_count: number;
  player2_set_count: number;
  matches: H2HMatch[];
}

export interface PlayerScrapeStatus {
  player_id: number;
  status: "idle" | "loading" | "ready" | "error";
  set_count: number;
  error?: string | null;
  last_scraped_at?: string | null;
  skipped?: boolean;
  already_running?: boolean;
}

export async function fetchH2HData(
  playerIds: number[],
): Promise<H2HResult> {
  const response = await fetch(`${API_BASE_URL}/api/players/h2h`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ player_ids: playerIds }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Unable to load head-to-head data");
  }
  return response.json();
}

export async function getPlayerScrapeStatus(
  playerId: number,
): Promise<PlayerScrapeStatus> {
  const response = await fetch(
    `${API_BASE_URL}/api/players/${playerId}/scrape`,
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Unable to read player scrape status");
  }
  return response.json();
}

export async function startPlayerScrape(
  playerId: number,
  apiKey: string,
): Promise<PlayerScrapeStatus> {
  const response = await fetch(
    `${API_BASE_URL}/api/players/${playerId}/scrape`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey }),
    },
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Unable to start player scrape");
  }
  return response.json();
}

export async function fetchTournamentAttendance(
  url: string,
  apiKey: string,
  signal: AbortSignal,
): Promise<TournamentStatusResult> {
  const response = await fetch(
    `${API_BASE_URL}/api/tournaments/attendance`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url, api_key: apiKey }),
      signal,
    },
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Unable to browse tournament");
  }
  return response.json();
}
