"use client";

import Image from "next/image";
import { LoaderCircle, X } from "lucide-react";
import type { QueryItem } from "../types/QueryItem";

interface TabItemProps {
    item: QueryItem;
    onClick?: () => void;
    onClose: () => void;
}

export default function TabItem({ item, onClick, onClose }: TabItemProps) {
    return (
        <div className="flex h-10 w-28 shrink-0 items-center rounded-lg border border-[#57ff89] bg-[#072448] text-sm text-white">
            <button
                type="button"
                onClick={onClick}
                title={item.name}
                aria-label={item.name}
                className="flex min-w-0 flex-1 items-center gap-2 pl-2 pr-0 text-left"
            >
                <span className="relative h-3.5 w-3.5 shrink-0 overflow-hidden rounded-full border border-[#57ff89]">
                    {item.type === "tournament" && item.tournamentStatus === "loading" ? (
                        <LoaderCircle
                            aria-label="Tournament data is being prepared"
                            size={14}
                            className="animate-spin text-[#57ff89]"
                        />
                    ) : item.type === "tournament" && item.tournamentStatus === "ready" ? (
                        <span
                            aria-label="Tournament is ready"
                            className="absolute inset-0 rounded-full bg-[#57ff89]"
                        />
                    ) : item.image ? (
                        <Image
                            src={item.image}
                            alt=""
                            fill
                            sizes="14px"
                            className="object-cover"
                        />
                    ) : null}
                </span>
                <span className="relative min-w-0 flex-1 overflow-hidden whitespace-nowrap">
                    <span>{item.name}</span>
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-r from-transparent to-[#072448]"
                    />
                </span>
            </button>
            <button
                type="button"
                onClick={onClose}
                title={`Close ${item.name}`}
                aria-label={`Close ${item.name}`}
                className="mr-1 flex size-6 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-[#57ff89] focus-visible:outline-2 focus-visible:outline-[#57ff89]"
            >
                <X aria-hidden="true" size={12} />
            </button>
        </div>
    );
}
