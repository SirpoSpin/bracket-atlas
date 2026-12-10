"use client";

import { useId } from "react";
import type { FormEvent } from "react";

interface TournamentTextboxProps {
    isVisible: boolean;
    value: string;
    onValueChange: (url: string) => void;
    onBrowseTournament: (url: string) => void;
}

export default function TournamentTextbox({
    isVisible,
    value,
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
        <section
            aria-hidden={!isVisible}
            inert={!isVisible}
            className={`absolute inset-0 flex items-center justify-center p-4 transition-[transform,opacity] duration-500 ease-out ${
                isVisible
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-8 opacity-0"
            }`}
        >
            <div className="w-full max-w-3xl rounded-xl border border-[#57ff89]/30 bg-[#072448] p-6 shadow-2xl sm:p-10">
                <h2 className="mb-6 text-center text-xl font-bold text-[#57ff89] sm:text-2xl">
                    Please provide the Start.gg Tournament URL
                </h2>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <label htmlFor={inputId} className="sr-only">
                        Start.gg Tournament URL
                    </label>
                    <input
                        id={inputId}
                        name="tournamentUrl"
                        type="url"
                        placeholder="https://www.start.gg/tournament/..."
                        autoComplete="url"
                        value={value}
                        onChange={(event) => onValueChange(event.target.value)}
                        required
                        disabled={!isVisible}
                        className="h-16 w-full rounded-lg border border-[#57ff89]/50 bg-black/50 px-5 text-base text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#57ff89] focus:ring-2 focus:ring-[#57ff89]/30 sm:text-lg"
                    />
                    <button
                        type="submit"
                        disabled={!isVisible}
                        className="h-12 self-end rounded-lg bg-[#57ff89] px-6 font-semibold text-[#072448] transition-colors hover:bg-[#76ff9e] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Browse Tournament
                    </button>
                </form>
            </div>
        </section>
    );
}
