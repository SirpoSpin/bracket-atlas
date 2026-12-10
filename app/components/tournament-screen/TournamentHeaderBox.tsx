"use client";

interface TournamentHeaderBoxProps {
    tournamentName?: string;
    tournamentUrl: string;
}

export default function TournamentHeaderBox({
    tournamentName,
    tournamentUrl,
}: TournamentHeaderBoxProps) {
    return (
        <header className="w-full max-w-5xl pt-2">
            <label className="sr-only" htmlFor="ready-tournament-url">
                Tournament URL
            </label>
            <input
                id="ready-tournament-url"
                type="url"
                value={tournamentUrl}
                disabled
                className="h-12 w-full rounded-lg border border-white/10 bg-black/30 px-4 text-sm text-white/50 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
            />
            {tournamentName ? (
                <h2 className="mt-2 text-center text-xl font-bold text-[#57ff89] sm:text-2xl">
                    {tournamentName}
                </h2>
            ) : null}
        </header>
    );
}
