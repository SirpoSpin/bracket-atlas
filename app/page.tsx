"use client";

import { useEffect, useState } from "react";
import FooterBar from "./components/FooterBar";
import HeroButton from "./components/HeroButton";
import Modal from "./components/Modal";
import TournamentContainer from "./components/tournament-screen/TournamentContainer";
import type { QueryItem } from "./types/QueryItem";
import {
  fetchH2HData,
  fetchTournamentAttendance,
  getPlayerScrapeStatus,
  startPlayerScrape,
  TOURNAMENT_REQUEST_TIMEOUT_MS,
} from "./APILibrary";
import { Search, Trophy } from "lucide-react";

const MAX_TAB_ITEMS = 8;
const STARTGG_API_KEY_STORAGE_KEY = "bracket-atlas:startgg-api-key";


export default function Home() {
  const [activeLookup, setActiveLookup] = useState<"tournament" | "player" | null>(null);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [areHeroButtonsMounted, setAreHeroButtonsMounted] = useState(true);
  const [isTabLimitModalOpen, setIsTabLimitModalOpen] = useState(false);
  const [startggApiKey, setStartggApiKey] = useState(() =>
    typeof window === "undefined"
      ? ""
      : window.localStorage.getItem(STARTGG_API_KEY_STORAGE_KEY) ?? "",
  );
  const [queryItems, setQueryItems] = useState<QueryItem[]>([]);
  const activeTab = queryItems.find((item) => item.id === activeTabId);
  const activeTournamentUrl =
    activeLookup === "tournament" ? activeTab?.tournamentUrl ?? "" : "";

  useEffect(() => {
    if (startggApiKey) {
      window.localStorage.setItem(
        STARTGG_API_KEY_STORAGE_KEY,
        startggApiKey,
      );
    } else {
      window.localStorage.removeItem(STARTGG_API_KEY_STORAGE_KEY);
    }
  }, [startggApiKey]);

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

  const fetchH2H = async (tabId: string, playerIds: number[]) => {
    if (playerIds.length !== 2) {
      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? { ...item, h2hMatches: undefined, h2hSetCount: undefined }
            : item,
        ),
      );
      return;
    }

    try {
      const result = await fetchH2HData(playerIds);
      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? {
                ...item,
                h2hMatches: result.matches.slice(0, 5),
                h2hSetCount: {
                  player1: result.player1_set_count,
                  player2: result.player2_set_count,
                },
                scrapingPlayerIds: (item.scrapingPlayerIds ?? []).filter(
                  (id) => !playerIds.includes(id),
                ),
                scrapingErrorPlayerIds: (item.scrapingErrorPlayerIds ?? []).filter(
                  (id) => !playerIds.includes(id),
                ),
              }
            : item,
        ),
      );
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    }
  };

  const scrapePlayer = async (
    tabId: string,
    playerId: number,
    selectedPlayerIds: number[],
  ) => {
    setQueryItems((items) =>
      items.map((item) =>
        item.id === tabId
          ? {
              ...item,
              scrapingPlayerIds: [
                ...(item.scrapingPlayerIds ?? []).filter((id) => id !== playerId),
                playerId,
              ],
              scrapingErrorPlayerIds: (item.scrapingErrorPlayerIds ?? []).filter(
                (id) => id !== playerId,
              ),
            }
          : item,
      ),
    );

    try {
      let shouldStartScrape = true;
      try {
        const existingStatus = await getPlayerScrapeStatus(playerId);
        const lastScrapedAt = existingStatus.last_scraped_at
          ? new Date(existingStatus.last_scraped_at)
          : null;
        const wasScrapedRecently =
          existingStatus.status === "ready" &&
          lastScrapedAt !== null &&
          Date.now() - lastScrapedAt.getTime() < 24 * 60 * 60 * 1000;
        if (existingStatus.status === "ready" && wasScrapedRecently) {
          setQueryItems((items) =>
            items.map((item) =>
              item.id === tabId
                ? {
                    ...item,
                    scrapingPlayerIds: (item.scrapingPlayerIds ?? []).filter(
                      (id) => id !== playerId,
                    ),
                  }
                : item,
            ),
          );
          if (selectedPlayerIds.length === 2) {
            await fetchH2H(tabId, selectedPlayerIds);
          }
          return;
        }
        if (existingStatus.status === "loading") {
          shouldStartScrape = false;
        }
      } catch (error) {
        console.error(error instanceof Error ? error.message : error);
      }

      if (shouldStartScrape) {
        await startPlayerScrape(playerId, startggApiKey);
      }

      for (let attempt = 0; attempt < 90; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 2000));
        let status;
        try {
          status = await getPlayerScrapeStatus(playerId);
        } catch {
          continue;
        }
        if (status.status === "ready" || status.status === "error") {
          setQueryItems((items) =>
            items.map((item) =>
              item.id === tabId
                ? {
                    ...item,
                    scrapingPlayerIds: (item.scrapingPlayerIds ?? []).filter(
                      (id) => id !== playerId,
                    ),
                    scrapingErrorPlayerIds:
                      status.status === "error"
                        ? [
                            ...(item.scrapingErrorPlayerIds ?? []).filter(
                              (id) => id !== playerId,
                            ),
                            playerId,
                          ]
                        : (item.scrapingErrorPlayerIds ?? []).filter(
                            (id) => id !== playerId,
                          ),
                  }
                : item,
            ),
          );
          if (status.status === "error") {
            console.error(status.error?.trim() || "Player scrape failed");
          } else if (selectedPlayerIds.length === 2) {
            await fetchH2H(tabId, selectedPlayerIds);
          }
          return;
        }
      }

      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? {
                ...item,
                scrapingPlayerIds: (item.scrapingPlayerIds ?? []).filter(
                  (id) => id !== playerId,
                ),
                scrapingErrorPlayerIds: [
                  ...(item.scrapingErrorPlayerIds ?? []).filter(
                    (id) => id !== playerId,
                  ),
                  playerId,
                ],
              }
            : item,
        ),
      );
      console.error("Player scrape timed out");
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? {
                ...item,
                scrapingPlayerIds: (item.scrapingPlayerIds ?? []).filter(
                  (id) => id !== playerId,
                ),
                scrapingErrorPlayerIds: [
                  ...(item.scrapingErrorPlayerIds ?? []).filter(
                    (id) => id !== playerId,
                  ),
                  playerId,
                ],
              }
            : item,
        ),
      );
    }
  };

  const browseTournament = async (tabId: string, url: string) => {
    setQueryItems((items) =>
      items.map((item) =>
        item.id === tabId
          ? { ...item, tournamentUrl: url, tournamentStatus: "loading" }
          : item,
      ),
    );

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TOURNAMENT_REQUEST_TIMEOUT_MS,
    );

    try {
      const result = await fetchTournamentAttendance(
        url,
        startggApiKey,
        controller.signal,
      );
      window.clearTimeout(timeoutId);
      setQueryItems((items) =>
        items.map((item) =>
          item.id === tabId
            ? {
                ...item,
                name: result.tournament?.name || item.name,
                tournamentStatus: "ready",
                players: result.players,
              }
            : item,
        ),
      );
    } catch (error) {
      window.clearTimeout(timeoutId);
      const message =
        error instanceof DOMException && error.name === "AbortError"
          ? "start.gg did not respond before the timeout"
          : error instanceof Error
            ? error.message
            : "Unable to browse tournament";
      console.error(message);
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
        <TournamentContainer
            isVisible={activeLookup === "tournament"}
            value={activeTournamentUrl}
            tournamentName={activeTab?.name}
            tournamentStatus={activeTab?.tournamentStatus}
            onValueChange={updateActiveTournamentUrl}
            players={activeTab?.players}
            selectedPlayerIds={activeTab?.selectedPlayerIds}
            h2hMatches={activeTab?.h2hMatches}
            player1SetCount={activeTab?.h2hSetCount?.player1}
            player2SetCount={activeTab?.h2hSetCount?.player2}
            scrapingPlayerIds={activeTab?.scrapingPlayerIds}
            scrapingErrorPlayerIds={activeTab?.scrapingErrorPlayerIds}
            onPlayerClick={(player) => {
              if (!activeTabId) {
                return;
              }
              const currentTabId = activeTabId;
              setQueryItems((items) =>
                items.map((item) => {
                  if (item.id !== currentTabId) {
                    return item;
                  }

                  const selectedPlayerIds = item.selectedPlayerIds ?? [];
                  const isSelected = selectedPlayerIds.includes(player.id);
                  let nextSelectedPlayerIds: number[];
                  if (isSelected) {
                    nextSelectedPlayerIds = selectedPlayerIds.filter(
                      (id) => id !== player.id,
                    );
                  } else if (selectedPlayerIds.length < 2) {
                    nextSelectedPlayerIds = [...selectedPlayerIds, player.id];
                  } else {
                    nextSelectedPlayerIds = [selectedPlayerIds[0], player.id];
                  }

                  if (!isSelected) {
                    void scrapePlayer(
                      currentTabId,
                      player.id,
                      nextSelectedPlayerIds,
                    );
                  }
                  void fetchH2H(currentTabId, nextSelectedPlayerIds);
                  return { ...item, selectedPlayerIds: nextSelectedPlayerIds };
                }),
              );
            }}
          onBrowseTournament={(url) => {
              if (activeTabId) {
                void browseTournament(activeTabId, url);
              }
          }}
        />
      </section>
      <FooterBar
        tabs={queryItems}
        apiKey={startggApiKey}
        onApiKeyChange={setStartggApiKey}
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
