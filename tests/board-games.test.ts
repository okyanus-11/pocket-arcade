import { describe, expect, it } from "vitest";
import {
  checkersGetMoves,
  checkersOwner,
  connectFourHasFour,
  nonogramSolved,
  reversiGetFlips
} from "../src/games/rules";

describe("Connect Four rules", () => {
  it("detects horizontal, vertical, and diagonal wins", () => {
    const horizontal = Array(42).fill(0); [35,36,37,38].forEach(i => horizontal[i]=1);
    expect(connectFourHasFour(horizontal, 38, 1)).toBe(true);
    const vertical = Array(42).fill(0); [3,10,17,24].forEach(i => vertical[i]=2);
    expect(connectFourHasFour(vertical, 24, 2)).toBe(true);
    const diagonal = Array(42).fill(0); [0,8,16,24].forEach(i => diagonal[i]=1);
    expect(connectFourHasFour(diagonal, 24, 1)).toBe(true);
  });
  it("does not report a win for three pieces", () => {
    const board=Array(42).fill(0);[35,36,37].forEach(i=>board[i]=1);
    expect(connectFourHasFour(board,37,1)).toBe(false);
  });
});

describe("Reversi rules", () => {
  it("finds the four legal opening moves and flips", () => {
    const board=Array(64).fill(0);board[27]=2;board[28]=1;board[35]=1;board[36]=2;
    expect([19,26,37,44].filter(i=>reversiGetFlips(board,i,1).length>0)).toHaveLength(4);
    expect(reversiGetFlips(board,19,1)).toEqual([27]);
  });
  it("rejects occupied squares", () => {
    const board=Array(64).fill(0);board[27]=2;
    expect(reversiGetFlips(board,27,1)).toEqual([]);
  });
});

describe("Checkers rules", () => {
  it("identifies normal and king ownership", () => {
    expect([1,3].map(checkersOwner)).toEqual([1,1]);
    expect([2,4].map(checkersOwner)).toEqual([2,2]);
  });
  it("moves men forward and kings in both directions", () => {
    const board=Array(64).fill(0);board[42]=1;board[21]=3;
    expect(checkersGetMoves(board,42).map(m=>m.to)).toEqual([33,35]);
    expect(checkersGetMoves(board,21).map(m=>m.to)).toEqual([12,14,28,30]);
  });
  it("detects a legal capture", () => {
    const board=Array(64).fill(0);board[26]=1;board[17]=2;
    expect(checkersGetMoves(board,26)).toContainEqual({to:8,capture:17});
  });
});

describe("Nonogram rules", () => {
  it("accepts a correct filled pattern and ignores X marks in empty cells", () => {
    const solution=[0,1,1,0];
    expect(nonogramSolved([2,1,1,2],solution)).toBe(true);
    expect(nonogramSolved([0,1,0,2],solution)).toBe(false);
  });
});
