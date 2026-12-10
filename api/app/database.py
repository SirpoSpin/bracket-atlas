import os
from pathlib import Path

import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv


load_dotenv(Path(__file__).resolve().parents[2] / ".env.local")


def get_connection() -> psycopg.Connection:
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not configured")
    return psycopg.connect(database_url, row_factory=dict_row)


def init_database() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS players (
                id BIGINT PRIMARY KEY,
                prefix TEXT,
                gamer_tag TEXT NOT NULL,
                pronouns TEXT,
                location TEXT,
                main_character TEXT,
                secondary_characters JSONB NOT NULL DEFAULT '[]'::jsonb,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS prefix TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS gamer_tag TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS pronouns TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS location TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS main_character TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS secondary_characters JSONB NOT NULL DEFAULT '[]'::jsonb
            """
        )
        connection.execute(
            """
            ALTER TABLE players
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS scrape_jobs (
                player_id BIGINT PRIMARY KEY,
                status TEXT NOT NULL,
                set_count INTEGER NOT NULL DEFAULT 0,
                error TEXT,
                last_scraped_at TIMESTAMPTZ,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS player_sets (
                set_id BIGINT NOT NULL,
                player_id BIGINT NOT NULL,
                player_name TEXT,
                opponent_id BIGINT,
                opponent_name TEXT,
                player_score INTEGER,
                opponent_score INTEGER,
                tournament_name TEXT,
                tournament_location TEXT,
                event_name TEXT,
                is_wifi BOOLEAN,
                characters JSONB,
                completed_at TIMESTAMPTZ,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (set_id, player_id)
            )
            """
        )
        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_player_sets_player_completed
            ON player_sets(player_id, completed_at)
            """
        )
        connection.execute(
            """
            ALTER TABLE player_sets
            ADD COLUMN IF NOT EXISTS tournament_location TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE player_sets
            ADD COLUMN IF NOT EXISTS player_name TEXT
            """
        )
        connection.execute(
            """
            ALTER TABLE scrape_jobs
            ADD COLUMN IF NOT EXISTS last_scraped_at TIMESTAMPTZ
            """
        )
        connection.execute(
            """
            ALTER TABLE player_sets DROP CONSTRAINT IF EXISTS player_sets_pkey
            """
        )
        connection.execute(
            """
            ALTER TABLE player_sets
            ADD CONSTRAINT player_sets_pkey PRIMARY KEY (set_id, player_id)
            """
        )
