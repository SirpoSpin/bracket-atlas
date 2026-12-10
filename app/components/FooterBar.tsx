"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { QueryItem } from "../types/QueryItem";
import TabItem from "./TabItem";

interface FooterBarProps {
    tabs: QueryItem[];
    onAddTab: () => void;
    onCloseTab: (tab: QueryItem) => void;
    onTabClick?: (tab: QueryItem) => void;
}

export default function FooterBar({
    tabs,
    onAddTab,
    onCloseTab,
    onTabClick,
}: FooterBarProps) {
    const tabListRef = useRef<HTMLElement>(null);
    const draggingRef = useRef(false);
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
            <div className="flex h-[100px] w-full items-end justify-end gap-5 bg-[#072448] px-4 pb-4 text-sm">
                <a
                    href="https://bsky.app/profile/spin.sirpo.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#57ff89] hover:text-white"
                >
                    Bluesky
                </a>
                <a
                    href="https://github.com/SirpoSpin/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#57ff89] hover:text-white"
                >
                    GitHub
                </a>
            </div>
        </footer>
    );
}
