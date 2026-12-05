import { describe, expect, it } from "vitest";
import { loadFavorites, loadStats } from "../src/storage";

function storageWith(value: string | null) {
  return { getItem: () => value } as unknown as Storage;
}

describe("safe local storage loading", () => {
  it("recovers from malformed JSON for both preferences and statistics", () => {
    const storage = storageWith("{broken");
    expect(loadStats(storage)).toEqual({
      gamesPlayed: 0,
      gamesWon: 0,
      uniqueGames: [],
      winsByGame: {},
    });
    expect(loadFavorites(storage)).toEqual(new Set());
  });

  it("recovers when saved values have the wrong shape", () => {
    const storage = storageWith(JSON.stringify({ gamesPlayed: "many", uniqueGames: null, winsByGame: [] }));
    expect(loadStats(storage)).toEqual({
      gamesPlayed: 0,
      gamesWon: 0,
      uniqueGames: [],
      winsByGame: {},
    });
    expect(loadFavorites(storage)).toEqual(new Set());
  });

  it("sanitizes partially valid statistics and favorites", () => {
    const stats = storageWith(JSON.stringify({
      gamesPlayed: 12,
      gamesWon: -1,
      uniqueGames: ["snake", 42, "snake", "chess"],
      winsByGame: { snake: 3, chess: "two", invalid: -1 },
    }));
    expect(loadStats(stats)).toEqual({
      gamesPlayed: 12,
      gamesWon: 0,
      uniqueGames: ["snake", "chess"],
      winsByGame: { snake: 3 },
    });
    expect(loadFavorites(storageWith('["snake", 7, "chess", null]'))).toEqual(new Set(["snake", "chess"]));
  });

  it("handles storage APIs that throw", () => {
    const storage = { getItem: () => { throw new Error("storage unavailable"); } } as unknown as Storage;
    expect(loadStats(storage).gamesPlayed).toBe(0);
    expect(loadFavorites(storage)).toEqual(new Set());
  });
});
