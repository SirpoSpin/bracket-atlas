"use client";

import { useState } from "react";
import FooterBar from "./components/FooterBar";
import HeroButton from "./components/HeroButton";
import Modal from "./components/Modal";
import TournamentTextbox from "./components/TournamentTextbox";
import type { QueryItem } from "./types/QueryItem";
import { Search, Trophy } from "lucide-react";

const MAX_TAB_ITEMS = 8;
const API_BASE_URL = "http://localhost:8000";
const POLL_INTERVAL_MS = 1500;
const MAX_POLL_ATTEMPTS = 40;

interface TournamentStatusResult {
  ready?: boolean;
  scrape_required?: boolean;
  scraping_required?: boolean;
  needs_scrape?: boolean;
  requires_scrape?: boolean;
  status?: "loading" | "processing" | "scraping" | "ready";
  tournament?: {
    name?: string;
  };
}

const isTournamentReady = (result: TournamentStatusResult) => {
  if (result.ready === true) {
    return true;
  }
  if (result.status === "ready") {
    return true;
  }
  return !(
    result.scrape_required ||
    result.scraping_required ||
    result.needs_scrape ||
    result.requires_scrape ||
    result.status === "loading" ||
    result.status === "processing" ||
    result.status === "scraping"
  );
};

export default function Home() {
  const [activeLookup, setActiveLookup] = useState<"tournament" | "player" | null>(null);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [areHeroButtonsMounted, setAreHeroButtonsMounted] = useState(true);
  const [isTabLimitModalOpen, setIsTabLimitModalOpen] = useState(false);
  const [queryItems, setQueryItems] = useState<QueryItem[]>([]);
  const activeTab = queryItems.find((item) => item.id === activeTabId);
  const activeTournamentUrl =
    activeLookup === "tournament" ? activeTab?.tournamentUrl ?? "" : "";

  const addQueryTab = (type: "tournament" | "player") => {
    if (queryItems.length >= MAX_TAB_ITEMS) {
      setIsTabLimitModalOpen(true);
      return;
    }

    const id = crypto.randomUUID();
    setQueryItems((items) => [
      ...items,
      {
        id,
        type,
        name:
          type === "tournament"
            ? "New Tournament Query"
            : "New Player Query",
        image: "",
        tournamentUrl: type === "tournament" ? "" : undefined,
      },
    ]);
    setActiveTabId(id);
    setActiveLookup(type);
  };

  const handleAddTab = () => {
    setActiveLookup(null);
    setActiveTabId(null);
    setAreHeroButtonsMounted(true);
  };

  const updateActiveTournamentUrl = (tournamentUrl: string) => {
    if (!activeTabId) {
      return;
    }
    setQueryItems((items) =>
      items.map((item) =>
        item.id === activeTabId
          ? { ...item, tournamentUrl }
          : item,
      ),
    );
  };

  const browseTournament = async (tabId: string, url: string) => {
    setQueryItems((items) =>
      items.map((item) =>
        item.id === tabId
          ? { ...item, tournamentUrl: url, tournamentStatus: "loading" }
          : item,
      ),
    );

    try {
      for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
        const response = await fetch(
          `${API_BASE_URL}/api/tournaments/attendance`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ url }),
          },
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.detail || "Unable to browse tournament");
        }

        const result = (await response.json()) as TournamentStatusResult;
        if (isTournamentReady(result)) {
          setQueryItems((items) =>
            items.map((item) =>
              item.id === tabId
                ? {
                    ...item,
                    name: result.tournament?.name || item.name,
                    tournamentStatus: "ready",
                  }
                : item,
            ),
          );
          return;
        }

        await new Promise((resolve) => window.setTimeout(resolve, POLL_INTERVAL_MS));
      }

      console.error("Tournament data did not become ready in time");
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? { ...item, tournamentStatus: undefined }
            : item,
        ),
      );
    }
  };

  return (
    <main className="flex min-h-screen flex-col overflow-hidden">
      <section className="relative flex flex-1 overflow-hidden">
        {areHeroButtonsMounted && (
          <div
            aria-hidden={activeLookup !== null}
            inert={activeLookup !== null}
            onTransitionEnd={(event) => {
              if (
                activeLookup !== null &&
                event.target === event.currentTarget &&
                (event.propertyName === "translate" ||
                  event.propertyName === "transform")
              ) {
                setAreHeroButtonsMounted(false);
              }
            }}
            className={`absolute inset-0 flex flex-col items-end justify-center gap-4 py-8 transition-transform duration-500 ease-in-out ${
              activeLookup !== null
                ? "pointer-events-none translate-x-full md:translate-x-1/2"
                : "translate-x-0"
            }`}
          >
            <HeroButton
              heading="Lookup a tournament"
              subheading="Find a tournament using a startgg url"
              icon={Trophy}
              size="compact"
              onClick={() => addQueryTab("tournament")}
            />
            <HeroButton
              heading="Lookup a player"
              subheading="Find a player using their startgg id or player name"
              icon={Search}
              onClick={() => addQueryTab("player")}
            />
          </div>
        )}
        <TournamentTextbox
            isVisible={activeLookup === "tournament"}
            value={activeTournamentUrl}
            onValueChange={updateActiveTournamentUrl}
          onBrowseTournament={(url) => {
              if (activeTabId) {
                void browseTournament(activeTabId, url);
              }
          }}
        />
      </section>
      <FooterBar
        tabs={queryItems}
        onAddTab={handleAddTab}
        onCloseTab={(tab) => {
          setQueryItems((items) => items.filter((item) => item.id !== tab.id));
          if (activeTabId === tab.id) {
            setActiveLookup(null);
            setActiveTabId(null);
            setAreHeroButtonsMounted(true);
          }
        }}
        onTabClick={(tab) => {
          if (tab.type === "tournament" || tab.type === "player") {
            setAreHeroButtonsMounted(false);
            setActiveTabId(tab.id);
            setActiveLookup(tab.type);
          }
        }}
      />
      <Modal
        isOpen={isTabLimitModalOpen}
        onClose={() => setIsTabLimitModalOpen(false)}
        title="Tab limit reached"
      >
        <p>
          You can have up to {MAX_TAB_ITEMS} tabs open at once. Please close a
          tab before opening another.
        </p>
      </Modal>
    </main>
  );
}
