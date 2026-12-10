"use client";

import { LoaderCircle } from "lucide-react";
import type { TournamentPlayer } from "../../types/QueryItem";

interface PlayerListProps {
    players: TournamentPlayer[];
    selectedPlayerIds?: number[];
    scrapingPlayerIds?: number[];
    scrapingErrorPlayerIds?: number[];
    onPlayerClick?: (player: TournamentPlayer) => void;
}

export default function PlayerList({
    players,
    selectedPlayerIds = [],
    scrapingPlayerIds = [],
    scrapingErrorPlayerIds = [],
    onPlayerClick,
}: PlayerListProps) {
    return (
        <div className="fixed right-0 top-1/2 z-20 flex w-72 -translate-y-1/2 flex-col">
            <h3 className="rounded-tl-xl border border-r-0 border-[#57ff89]/30 bg-[#072448] px-4 py-3 text-sm font-bold uppercase tracking-wide text-[#57ff89] shadow-md">
                Players
                <span className="ml-2 text-white/50">{players.length}</span>
            </h3>
            <aside
                aria-label="Tournament players"
                className="max-h-[25.75rem] overflow-y-auto rounded-bl-xl border border-r-0 border-t-0 border-[#57ff89]/30 bg-[#072448] p-4 shadow-[-12px_0_24px_rgba(0,0,0,0.35)] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#57ff89] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-black/30"
            >
            <ul className="flex flex-col gap-2">
                {[...players]
                    .sort((first, second) =>
                        first.gamer_tag.localeCompare(second.gamer_tag, undefined, {
                            sensitivity: "base",
                        }),
                    )
                    .map((player) => {
                    const isSelected = selectedPlayerIds.includes(player.id);
                    const isScraping = scrapingPlayerIds.includes(player.id);
                    const hasScrapeError = scrapingErrorPlayerIds.includes(player.id);
                    const displayName = player.prefix
                        ? `${player.prefix} | ${player.gamer_tag}`
                        : player.gamer_tag;

                    return (
                        <li key={player.id}>
                            <button
                                type="button"
                                onClick={() => onPlayerClick?.(player)}
                                aria-pressed={isSelected}
                                className={`flex w-full items-center rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                                    isSelected
                                        ? "border-[#ff9f43] bg-[#ff9f43]/15 text-[#ffb56f]"
                                        : "border-white/10 bg-black/20 text-white hover:border-[#57ff89]/50 hover:bg-[#57ff89]/10"
                                }`}
                            >
                                <span className="min-w-0 flex-1 truncate">
                                    {displayName}
                                </span>
                                {isScraping ? (
                                    <LoaderCircle
                                        aria-label={`${displayName} data is loading`}
                                        size={16}
                                        className="ml-2 shrink-0 animate-spin text-[#57ff89]"
                                    />
                                        ) : hasScrapeError ? (
                                    <span
                                        aria-label={`${displayName} data failed to load`}
                                        className="ml-2 shrink-0 text-sm font-bold text-red-400"
                                        title="Data fetch failed"
                                    >
                                        !
                                    </span>
                                ) : null}
                            </button>
                        </li>
                    );
                })}
            </ul>
            </aside>
        </div>
    );
}
