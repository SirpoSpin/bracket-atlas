"use client";

import type { LucideIcon } from "lucide-react";

interface HeroButtonProps {
    heading: string;
    subheading: string;
    icon: LucideIcon;
    size?: "compact" | "regular";
    onClick?: () => void;
}

export default function HeroButton({
    heading,
    subheading,
    icon: Icon,
    size = "regular",
    onClick,
}: HeroButtonProps) {
    const widthClass =
        size === "compact" ? "w-[92%] md:w-[46%]" : "w-full md:w-1/2";

    return (
        <button
            type="button"
            onClick={onClick}
            className={`relative h-24 origin-right overflow-hidden border-y border-[#57ff89]/30 bg-black text-left text-[#57ff89] transition-all duration-200 hover:scale-x-[1.02] hover:bg-[#071321] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#57ff89] ${widthClass}`}
        >
            <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-8 bg-[#57ff89]"
                style={{
                    clipPath: "polygon(45% 0, 100% 0, 55% 100%, 0 100%)",
                }}
            />
            <Icon
                aria-hidden="true"
                className="absolute left-[8%] top-1/2 size-28 -translate-y-1/2 text-[#57ff89] opacity-20 sm:left-[14%] sm:size-36"
                strokeWidth={1.5}
            />
            <span className="absolute left-[35%] right-4 top-1/2 -translate-y-1/2 sm:left-[42%]">
                <span className="block text-[clamp(1rem,2.15vw,1.875rem)] font-black italic">
                    {heading}
                </span>
                <span className="block text-[clamp(0.75rem,1.3vw,1.125rem)] font-medium">
                    {subheading}
                </span>
            </span>
        </button>
    );
}
