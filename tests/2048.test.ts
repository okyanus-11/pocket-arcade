import { describe, expect, it } from "vitest";
import { hasMoves, moveBoard, slideRow, spawnTile } from "../src/games/2048/engine";

describe("2048 engine", () => {
  it("compresses tiles toward the movement edge", () => {
    expect(slideRow([0, 2, 0, 4]).tiles).toEqual([2, 4, 0, 0]);
  });
  it("merges equal tiles once per move and scores the merge", () => {
    expect(slideRow([2, 2, 2, 2])).toEqual({ tiles: [4, 4, 0, 0], score: 8 });
    expect(slideRow([2, 2, 4, 0])).toEqual({ tiles: [4, 4, 0, 0], score: 4 });
  });
  it("moves rows in the requested direction", () => {
    const result = moveBoard([2,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0], "right");
    expect(result.board.slice(0,4)).toEqual([0,0,0,2]);
    expect(result.changed).toBe(true);
  });
  it("moves columns vertically", () => {
    const result = moveBoard([0,0,0,0, 2,0,0,0, 2,0,0,0, 0,0,0,0], "up");
    expect(result.board[0]).toBe(4);
    expect(result.score).toBe(4);
  });
  it("does not spawn into an occupied cell", () => {
    const board = [2, ...Array(15).fill(0)];
    const next = spawnTile(board, () => 0);
    expect(next[0]).toBe(2);
    expect(next.filter((value) => value !== 0)).toHaveLength(2);
  });
  it("detects full boards with and without legal moves", () => {
    expect(hasMoves(Array(16).fill(2))).toBe(true);
    expect(hasMoves([2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2])).toBe(false);
  });
});
