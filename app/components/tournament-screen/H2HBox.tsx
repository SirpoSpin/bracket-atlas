"use client";

import { LoaderCircle } from "lucide-react";
import type { H2HMatch } from "../../types/QueryItem";
import H2HItem from "./H2HItem";

interface H2HBoxProps {
    player1Name: string;
    player2Name: string;
    matches: H2HMatch[];
    player1SetCount?: number;
    player2SetCount?: number;
    isLoading?: boolean;
    hasError?: boolean;
}

export default function H2HBox({
    player1Name,
    player2Name,
    matches,
    player1SetCount,
    player2SetCount,
    isLoading = false,
    hasError = false,
}: H2HBoxProps) {
    if (hasError && matches.length === 0) {
        return (
            <section
                aria-label="Head-to-head data fetch error"
                className="flex w-full items-center justify-center rounded-xl border border-red-400/40 bg-[#072448] p-6 text-center text-sm font-semibold text-red-300 shadow-2xl"
            >
                An error occured while fetching data...
            </section>
        );
    }
    if (isLoading && matches.length === 0) {
        return (
            <section
                aria-label="Scraping head-to-head data"
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#57ff89]/30 bg-[#072448] p-6 text-sm font-semibold text-[#57ff89] shadow-2xl"
            >
                <LoaderCircle
                    aria-label="Scraping head-to-head data"
                    size={22}
                    className="animate-spin"
                />
                <span>Scraping H2H data...</span>
            </section>
        );
    }
    const normalizeName = (name: string) =>
        name.trim().toLocaleLowerCase();

    const player1Normalized = normalizeName(player1Name);
    const player2Normalized = normalizeName(player2Name);
    const sharedMatches = matches
        .filter((match) => {
            const names = new Set([
                normalizeName(match.player1_name),
                normalizeName(match.player2_name),
            ]);
            return names.has(player1Normalized) && names.has(player2Normalized);
        })
        .slice(0, 5);

    const resolvedPlayer1SetCount =
        player1SetCount ??
        sharedMatches.reduce((total, match) => {
            return normalizeName(match.player1_name) === player1Normalized
                ? total + match.player1_score
                : total + match.player2_score;
        }, 0);
    const resolvedPlayer2SetCount =
        player2SetCount ??
        sharedMatches.reduce((total, match) => {
            return normalizeName(match.player1_name) === player2Normalized
                ? total + match.player1_score
                : total + match.player2_score;
        }, 0);

    if (!sharedMatches.length) {
        if (isLoading) {
            return (
                <section
                    aria-label="Scraping head-to-head data"
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#57ff89]/30 bg-[#072448] p-6 text-sm font-semibold text-[#57ff89] shadow-2xl"
                >
                    <LoaderCircle
                        aria-label="Scraping head-to-head data"
                        size={22}
                        className="animate-spin"
                    />
                    <span>Scraping H2H data...</span>
                </section>
            );
        }
        return null;
    }

    return (
        <section
            aria-label={`${player1Name} versus ${player2Name} head-to-head`}
            className="flex w-full flex-col gap-2 rounded-xl border border-[#57ff89]/30 bg-[#072448] p-4 shadow-2xl"
        >
            {isLoading ? (
                <div
                    role="status"
                    className="flex items-center justify-center gap-2 text-sm font-semibold text-[#57ff89]"
                >
                    <LoaderCircle size={18} className="animate-spin" />
                    <span>Scraping H2H data...</span>
                </div>
            ) : null}
            <h3 className="text-center text-sm font-bold uppercase tracking-wide text-[#57ff89]">
                Set Count
            </h3>
            <p className="text-center text-xl font-bold text-white">
                <span
                    className={resolvedPlayer1SetCount >= resolvedPlayer2SetCount ? "text-[#57ff89]" : ""}
                >
                    {player1Name}
                </span>
                {" "}
                {resolvedPlayer1SetCount}
                <span className="text-white/50"> - </span>
                {resolvedPlayer2SetCount}
                {" "}
                <span
                >
                    {player2Name}
                </span>
            </p>
            <div className="flex flex-col gap-2">
                {sharedMatches.map((match, index) => (
                    <H2HItem
                        key={`${match.tournament_name}-${match.player1_name}-${match.player2_name}-${index}`}
                        player1Name={match.player1_name}
                        player1Score={match.player1_score}
                        player2Score={match.player2_score}
                        player2Name={match.player2_name}
                        tournamentName={match.tournament_name}
                        matchDate={match.match_date}
                        tournamentLocation={match.tournament_location}
                    />
                ))}
            </div>
            <p className="mt-1 text-center text-xs text-white/50">
                If data is missing, the application may still be scraping. Check back in a moment.
            </p>
        </section>
    );
}
