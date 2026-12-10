"use client";

import { useId } from "react";
import type { FormEvent } from "react";
import { LoaderCircle } from "lucide-react";

interface TournamentTextboxProps {
    isVisible: boolean;
    value: string;
    isLoading: boolean;
    onValueChange: (url: string) => void;
    onBrowseTournament: (url: string) => void;
}

export default function TournamentTextbox({
    isVisible,
    value,
    isLoading,
    onValueChange,
    onBrowseTournament,
}: TournamentTextboxProps) {
    const inputId = useId();

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const url = new FormData(event.currentTarget).get("tournamentUrl");
        if (typeof url === "string") {
            onBrowseTournament(url);
        }
    };

    return (
        <div className="rounded-xl border border-[#57ff89]/30 bg-[#072448] p-6 shadow-2xl sm:p-10">
                <h2 className="mb-6 text-center text-xl font-bold text-[#57ff89] sm:text-2xl">
                    Please provide the Start.gg Event URL
                </h2>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <label htmlFor={inputId} className="sr-only">
                        Start.gg Tournament URL
                    </label>
                    <input
                        id={inputId}
                        name="tournamentUrl"
                        type="url"
                        placeholder="https://www.start.gg/tournament/.../event/..."
                        autoComplete="url"
                        value={value}
                        onChange={(event) => onValueChange(event.target.value)}
                        required
                        disabled={!isVisible || isLoading}
                        className="h-16 w-full rounded-lg border border-[#57ff89]/50 bg-black/50 px-5 text-base text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#57ff89] focus:ring-2 focus:ring-[#57ff89]/30 disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-black/30 disabled:text-white/50 sm:text-lg"
                    />
                    <div className="flex items-center justify-end gap-3">
                        {isLoading ? (
                            <LoaderCircle
                                aria-label="Loading tournament"
                                size={22}
                                className="animate-spin text-[#57ff89]"
                            />
                        ) : null}
                        <button
                            type="submit"
                            disabled={!isVisible || isLoading}
                            className="h-12 rounded-lg bg-[#57ff89] px-6 font-semibold text-[#072448] transition-colors hover:bg-[#76ff9e] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40 disabled:opacity-70"
                        >
                            Browse Tournament
                        </button>
                    </div>
                </form>
        </div>
    );
}
