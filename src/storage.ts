export type PlayerStats = {
  gamesPlayed: number;
  gamesWon: number;
  uniqueGames: string[];
  winsByGame: Record<string, number>;
};

const EMPTY_STATS: PlayerStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  uniqueGames: [],
  winsByGame: {},
};

function safeCount(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

/** Read and validate saved statistics without letting damaged browser data crash startup. */
export function loadStats(storage: Pick<Storage, "getItem"> = localStorage): PlayerStats {
  try {
    const parsed: unknown = JSON.parse(storage.getItem("pa-stats") ?? "null");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...EMPTY_STATS, uniqueGames: [], winsByGame: {} };
    }

    const value = parsed as Record<string, unknown>;
    const uniqueGames = Array.isArray(value.uniqueGames)
      ? [...new Set(value.uniqueGames.filter((item): item is string => typeof item === "string"))]
      : [];
    const winsByGame: Record<string, number> = {};
    if (value.winsByGame && typeof value.winsByGame === "object" && !Array.isArray(value.winsByGame)) {
      for (const [id, wins] of Object.entries(value.winsByGame as Record<string, unknown>)) {
        if (typeof wins === "number" && Number.isSafeInteger(wins) && wins >= 0) {
          winsByGame[id] = wins;
        }
      }
    }

    return {
      gamesPlayed: safeCount(value.gamesPlayed),
      gamesWon: safeCount(value.gamesWon),
      uniqueGames,
      winsByGame,
    };
  } catch {
    return { ...EMPTY_STATS, uniqueGames: [], winsByGame: {} };
  }
}

/** Favorites are untrusted local data; ignore malformed values instead of throwing. */
export function loadFavorites(storage: Pick<Storage, "getItem"> = localStorage): Set<string> {
  try {
    const parsed: unknown = JSON.parse(storage.getItem("pa-favorites") ?? "[]");
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string" && item.length > 0));
  } catch {
    return new Set();
  }
}
