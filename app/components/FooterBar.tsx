"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { QueryItem } from "../types/QueryItem";
import TabItem from "./TabItem";

interface FooterBarProps {
    tabs: QueryItem[];
    onAddTab: () => void;
    onCloseTab: (tab: QueryItem) => void;
    onTabClick?: (tab: QueryItem) => void;
    apiKey: string;
    onApiKeyChange: (apiKey: string) => void;
}

export default function FooterBar({
    tabs,
    onAddTab,
    onCloseTab,
    onTabClick,
    apiKey,
    onApiKeyChange,
}: FooterBarProps) {
    const tabListRef = useRef<HTMLElement>(null);
    const draggingRef = useRef(false);
    const apiKeyInputId = useId();
    const [scrollPosition, setScrollPosition] = useState({
        hasOverflow: false,
        progress: 0,
    });

    const updateScrollPosition = useCallback(() => {
        const tabList = tabListRef.current;
        if (!tabList) {
            return;
        }

        const maxScroll = tabList.scrollWidth - tabList.clientWidth;
        setScrollPosition({
            hasOverflow: maxScroll > 0,
            progress: maxScroll > 0 ? tabList.scrollLeft / maxScroll : 0,
        });
    }, []);

    const handleWheel = useCallback((event: WheelEvent) => {
        const tabList = tabListRef.current;
        if (!tabList) {
            return;
        }

        const maxScroll = tabList.scrollWidth - tabList.clientWidth;
        if (maxScroll <= 0) {
            return;
        }

        const delta = event.deltaX !== 0 ? event.deltaX : event.deltaY;
        const nextScroll = Math.min(
            maxScroll,
            Math.max(0, tabList.scrollLeft + delta),
        );
        if (nextScroll !== tabList.scrollLeft) {
            event.preventDefault();
            tabList.scrollLeft = nextScroll;
        }
    }, []);

    useEffect(() => {
        const tabList = tabListRef.current;
        if (!tabList) {
            return;
        }

        updateScrollPosition();
        const observer = new ResizeObserver(updateScrollPosition);
        observer.observe(tabList);
        window.addEventListener("resize", updateScrollPosition);
        tabList.addEventListener("wheel", handleWheel, { passive: false });

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", updateScrollPosition);
            tabList.removeEventListener("wheel", handleWheel);
        };
    }, [tabs.length, updateScrollPosition, handleWheel]);

    const scrollToPointer = (clientX: number, track: HTMLDivElement) => {
        const tabList = tabListRef.current;
        if (!tabList) {
            return;
        }

        const trackBounds = track.getBoundingClientRect();
        const progress = Math.min(
            1,
            Math.max(0, (clientX - trackBounds.left) / trackBounds.width),
        );
        tabList.scrollLeft =
            progress * (tabList.scrollWidth - tabList.clientWidth);
    };

    return (
        <footer className="w-full">
            <nav
                ref={tabListRef}
                id="footer-tab-list"
                aria-label="Open tabs"
                onScroll={updateScrollPosition}
                className="flex gap-2 overflow-x-auto px-4 pb-2 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {tabs.map((tab) => (
                    <TabItem
                        key={tab.id}
                        item={tab}
                        onClick={() => onTabClick?.(tab)}
                        onClose={() => onCloseTab(tab)}
                    />
                ))}
                <button
                    type="button"
                    onClick={onAddTab}
                    aria-label="Add tab"
                    title="Add tab"
                    className="flex h-10 w-10 shrink-0 items-center justify-center text-2xl leading-none text-[#57ff89] hover:text-white"
                >
                    +
                </button>
            </nav>
            {scrollPosition.hasOverflow && (
                <div
                    role="scrollbar"
                    aria-label="Scroll open tabs"
                    aria-controls="footer-tab-list"
                    aria-orientation="horizontal"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(scrollPosition.progress * 100)}
                    tabIndex={0}
                    onKeyDown={(event) => {
                        const tabList = tabListRef.current;
                        if (!tabList) {
                            return;
                        }

                        if (event.key === "ArrowLeft") {
                            tabList.scrollBy({ left: -100 });
                        } else if (event.key === "ArrowRight") {
                            tabList.scrollBy({ left: 100 });
                        } else if (event.key === "Home") {
                            tabList.scrollTo({ left: 0 });
                        } else if (event.key === "End") {
                            tabList.scrollTo({ left: tabList.scrollWidth });
                        }
                    }}
                    onPointerDown={(event) => {
                        draggingRef.current = true;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        scrollToPointer(event.clientX, event.currentTarget);
                    }}
                    onPointerMove={(event) => {
                        if (draggingRef.current) {
                            scrollToPointer(event.clientX, event.currentTarget);
                        }
                    }}
                    onPointerUp={() => {
                        draggingRef.current = false;
                    }}
                    onPointerCancel={() => {
                        draggingRef.current = false;
                    }}
                    className="relative mx-4 h-3 cursor-pointer touch-none"
                >
                    <span
                        aria-hidden="true"
                        className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#57ff89]"
                        style={{
                            left: `${scrollPosition.progress * 100}%`,
                        }}
                    />
                </div>
            )}
            <div className="relative flex h-[100px] w-full items-end justify-center bg-[#072448] px-4 pb-4 text-sm">
                <label
                    htmlFor={apiKeyInputId}
                    className="flex flex-col items-center gap-1 text-xs text-white/60"
                >
                    Start.gg API Key
                    <input
                        id={apiKeyInputId}
                        type="password"
                        value={apiKey}
                        onChange={(event) => onApiKeyChange(event.target.value)}
                        placeholder="Enter your API key"
                        autoComplete="off"
                        className="h-9 w-64 rounded-md border border-[#57ff89]/40 bg-black/40 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#57ff89] focus:ring-2 focus:ring-[#57ff89]/20"
                    />
                </label>
                <div className="absolute right-4 bottom-4 flex flex-col items-end gap-1 text-sm">
                    <span className="text-white/60">Made by SirpoSpin</span>
                    <div className="flex gap-5">
                        <a
                            href="https://bsky.app/profile/spin.sirpo.dev"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-[#57ff89] hover:text-white"
                        >
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="size-4"
                            >
                                <path d="M12 10.8c-1.35-1.05-3.15-3.75-3.15-5.55C8.85 3.98 9.68 3 10.95 3c1.04 0 1.05 1.02 1.05 2.25C12 6.48 12.01 7.5 12 10.8Zm0 0c1.35-1.05 3.15-3.75 3.15-5.55C15.15 3.98 14.32 3 13.05 3c-1.04 0-1.05 1.02-1.05 2.25C12 6.48 11.99 7.5 12 10.8Zm0 1.2c-2.7-1.1-5.78-1.03-7.2.75-1.32 1.65-.5 4.42 1.82 5.25 1.9.68 4.02-.12 5.38-2.1 1.36 1.98 3.48 2.78 5.38 2.1 2.32-.83 3.14-3.6 1.82-5.25-1.42-1.78-4.5-1.85-7.2-.75Z" />
                            </svg>
                            Bluesky
                        </a>
                        <a
                            href="https://github.com/SirpoSpin/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-[#57ff89] hover:text-white"
                        >
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="size-4"
                            >
                                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.69c-2.78.61-3.37-1.18-3.37-1.18-.46-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.98c.85 0 1.69.11 2.48.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.86V21c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
                            </svg>
                            GitHub
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
