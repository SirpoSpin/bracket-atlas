"use client";

import type { H2HMatch, TournamentPlayer } from "../../types/QueryItem";
import H2HBox from "./H2HBox";
import PlayerCard from "./PlayerCard";
import PlayerList from "./PlayerList";
import TournamentHeaderBox from "./TournamentHeaderBox";
import TournamentTextbox from "./TournamentTextbox";

interface TournamentContainerProps {
    isVisible: boolean;
    value: string;
    tournamentName?: string;
    tournamentStatus?: "loading" | "ready";
    onValueChange: (url: string) => void;
    onBrowseTournament: (url: string) => void;
    players?: TournamentPlayer[];
    selectedPlayerIds?: number[];
    h2hMatches?: H2HMatch[];
    player1SetCount?: number;
    player2SetCount?: number;
    scrapingPlayerIds?: number[];
    scrapingErrorPlayerIds?: number[];
    onPlayerClick?: (player: TournamentPlayer) => void;
}

export default function TournamentContainer({
    isVisible,
    value,
    tournamentName,
    tournamentStatus,
    onValueChange,
    onBrowseTournament,
    players,
    selectedPlayerIds = [],
    h2hMatches = [],
    player1SetCount,
    player2SetCount,
    scrapingPlayerIds = [],
    scrapingErrorPlayerIds = [],
    onPlayerClick,
}: TournamentContainerProps) {
    const selectedPlayers =
        players?.filter((player) => selectedPlayerIds.includes(player.id)) ?? [];
    const isH2HLoading =
        selectedPlayerIds.length === 2 &&
        selectedPlayerIds.some((playerId) =>
            scrapingPlayerIds.includes(playerId),
        );
    const hasH2HError =
        selectedPlayerIds.length === 2 &&
        selectedPlayerIds.some((playerId) =>
            scrapingErrorPlayerIds.includes(playerId),
        );
    return (
        <section
            aria-hidden={!isVisible}
            inert={!isVisible}
            className={`absolute inset-0 flex flex-col items-center p-4 transition-[transform,opacity] duration-500 ease-out ${
                isVisible
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-8 opacity-0"
            }`}
        >
            {tournamentStatus === "ready" ? (
                <TournamentHeaderBox
                    tournamentName={tournamentName}
                    tournamentUrl={value}
                />
            ) : null}

            <div
                className={`relative grid w-full flex-1 items-center gap-4 ${
                    tournamentStatus === "ready"
                        ? "grid-cols-1"
                        : "max-w-3xl grid-cols-1"
                }`}
            >
                {tournamentStatus !== "ready" ? (
                    <TournamentTextbox
                        isVisible={isVisible}
                        value={value}
                        isLoading={tournamentStatus === "loading"}
                        onValueChange={onValueChange}
                        onBrowseTournament={onBrowseTournament}
                    />
                ) : null}

                {selectedPlayers.length ? (
                    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 lg:mx-0 lg:w-[calc(100%-18rem)] lg:max-w-none">
                        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2">
                        {selectedPlayers.map((player) => (
                            <PlayerCard
                                key={player.id}
                                name={
                                    player.prefix
                                        ? `${player.prefix} | ${player.gamer_tag}`
                                        : player.gamer_tag
                                }
                                location={player.location}
                                mainCharacter={player.main_character}
                            />
                        ))}
                        </div>
                        {selectedPlayers.length === 2 ? (
                            <div className="mx-auto w-full max-w-5xl">
                                <H2HBox
                                    player1Name={selectedPlayers[0].gamer_tag}
                                    player2Name={selectedPlayers[1].gamer_tag}
                                    matches={h2hMatches}
                                    player1SetCount={player1SetCount}
                                    player2SetCount={player2SetCount}
                                    isLoading={isH2HLoading}
                                    hasError={hasH2HError}
                                />
                            </div>
                        ) : null}
                    </div>
                ) : null}

                {players?.length ? (
                    <PlayerList
                        players={players}
                        selectedPlayerIds={selectedPlayerIds}
                        scrapingPlayerIds={scrapingPlayerIds}
                        scrapingErrorPlayerIds={scrapingErrorPlayerIds}
                        onPlayerClick={onPlayerClick}
                    />
                ) : null}
            </div>
        </section>
    );
}
