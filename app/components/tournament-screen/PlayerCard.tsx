"use client";

interface PlayerCardProps {
    name: string;
    location?: string;
    mainCharacter?: string;
}

export default function PlayerCard({
    name,
    location,
    mainCharacter,
}: PlayerCardProps) {
    const formatLocation = (value?: string) => {
        if (!value) {
            return "Location unavailable";
        }

        const parts = value
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean);
        const states: Record<string, string> = {
            AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas",
            CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
            FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho",
            IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas",
            KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
            MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
            MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
            NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
            NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
            OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
            SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
            VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
            WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia",
        };
        const titleCase = (part: string) =>
            part
                .toLowerCase()
                .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

        const normalizedParts = parts.map((part) => {
            const upper = part.toUpperCase();
            return states[upper] || titleCase(part);
        });
        if (normalizedParts.length >= 2) {
            const stateIndex = normalizedParts.findIndex((part) =>
                Object.values(states).includes(part),
            );
            if (stateIndex >= 0) {
                const city = normalizedParts[0];
                const state = normalizedParts[stateIndex];
                if (stateIndex > 0 && city && normalizedParts.length > 1) {
                    return `${city}, ${state}`;
                }
                return state;
            }
        }
        return normalizedParts[0] || "Location unavailable";
    };

    return (
        <article
            aria-label={`${name} player details`}
            className="flex w-full max-w-md flex-col gap-3 rounded-xl border border-[#57ff89]/30 bg-[#072448] p-5 shadow-2xl"
        >
            <h3 className="text-xl font-bold text-[#57ff89]">{name}</h3>
            <p className="text-sm text-white/60">
                {formatLocation(location)}
            </p>
            <p className="text-sm text-[#57ff89]">
                Main: {mainCharacter || "Unknown"}
            </p>
        </article>
    );
}
