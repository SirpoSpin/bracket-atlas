
export interface QueryItem {
    id: string;
    type: "tournament" | "player" | "tab";
    name: string;
    image: string;
    tournamentUrl?: string;
    tournamentStatus?: "loading" | "ready";
    players?: TournamentPlayer[];
    selectedPlayerIds?: number[];
    h2hMatches?: H2HMatch[];
    h2hSetCount?: {
        player1: number;
        player2: number;
    };
    scrapingPlayerIds?: number[];
    scrapingErrorPlayerIds?: number[];
}

export interface TournamentPlayer {
    id: number;
    gamer_tag: string;
    prefix?: string;
    location?: string;
    main_character?: string;
    pronouns?: string;
    secondary_characters?: string[];
    h2h?: H2HMatch[];
}

export interface H2HMatch {
    player1_name: string;
    player1_score: number;
    player2_score: number;
    player2_name: string;
    tournament_name: string;
    match_date?: string;
    tournament_location?: string;
}
