
export interface QueryItem {
    id: string;
    type: "tournament" | "player" | "tab";
    name: string;
    image: string;
    tournamentUrl?: string;
    tournamentStatus?: "loading" | "ready";
}
