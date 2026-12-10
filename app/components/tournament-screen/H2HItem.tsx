interface H2HItemProps {
    player1Name: string;
    player1Score: number;
    player2Score: number;
    player2Name: string;
    tournamentName: string;
    matchDate?: string;
    tournamentLocation?: string;
}

export default function H2HItem({
    player1Name,
    player1Score,
    player2Score,
    player2Name,
    tournamentName,
    matchDate,
    tournamentLocation,
}: H2HItemProps) {
    const player1IsWinner = player1Score > player2Score;
    const player2IsWinner = player2Score > player1Score;
    const formattedMatchDate = matchDate
        ? new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
        }).format(new Date(matchDate))
        : null;

    return (
        <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
            <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_minmax(0,1fr)] items-center gap-2">
                <span className="truncate text-sm font-semibold text-white">
                    {player1Name}
                </span>
                <span
                    className={`flex h-9 items-center justify-center rounded-md border text-sm font-bold ${
                        player1IsWinner
                            ? "border-[#57ff89] bg-[#57ff89]/20 text-[#57ff89]"
                            : "border-white/10 bg-black/30 text-white"
                    }`}
                >
                    {player1Score}
                </span>
                <span
                    className={`flex h-9 items-center justify-center rounded-md border text-sm font-bold ${
                        player2IsWinner
                            ? "border-[#57ff89] bg-[#57ff89]/20 text-[#57ff89]"
                            : "border-white/10 bg-black/30 text-white"
                    }`}
                >
                    {player2Score}
                </span>
                <span className="truncate text-right text-sm font-semibold text-white">
                    {player2Name}
                </span>
            </div>
            <p className="mt-1 text-center text-xs text-white/50">
                {tournamentName}
                {formattedMatchDate ? ` • ${formattedMatchDate}` : ""}
                {tournamentLocation ? ` • ${tournamentLocation}` : ""}
            </p>
        </div>
    );
}
