import { describe, expect, it } from "vitest";
import { games } from "../src/games/catalog";
import { Chess } from "chess.js";

describe("game catalog", () => {
  it("contains all 21 planned games exactly once", () => {
    expect(games).toHaveLength(21);
    expect(new Set(games.map((game) => game.id)).size).toBe(21);
  });

  it("has a category, description, and icon for every game", () => {
    for (const game of games) {
      expect(game.category).toBeTruthy();
      expect(game.description.length).toBeGreaterThan(5);
      expect(game.icon).toBeTruthy();
    }
  });

  it("marks the complete game collection as playable", () => {
    expect(games.every((game) => game.status === "ready")).toBe(true);
  });
});

describe("chess rules integration", () => {
  it("starts with the standard 20 legal opening moves", () => {
    const chess = new Chess();
    expect(chess.moves()).toHaveLength(20);
  });

  it("detects checkmate and prevents further moves", () => {
    const chess = new Chess();
    chess.move("f3");
    chess.move("e5");
    chess.move("g4");
    chess.move("Qh4#");
    expect(chess.isCheckmate()).toBe(true);
    expect(chess.moves()).toHaveLength(0);
  });

  it("supports castling when the path is clear", () => {
    const chess = new Chess();
    chess.move("e4");
    chess.move("e5");
    chess.move("Nf3");
    chess.move("Nc6");
    chess.move("Bc4");
    chess.move("Nf6");
    chess.move("O-O");
    expect(chess.fen()).toContain("K");
  });
});
