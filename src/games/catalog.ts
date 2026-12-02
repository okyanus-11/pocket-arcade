export type Category = "Arcade" | "Puzzle" | "Strategy" | "Quick";
export type Game = { id: string; name: string; category: Category; description: string; icon: string; status: "ready" | "in-progress" };
export const games: Game[] = [
  ["snake","Snake","Arcade","Eat, grow, and avoid your own tail.","🐍"],
  ["blockfall","Blockfall","Arcade","Fit falling shapes and clear lines.","🧱"],
  ["pong","Pong","Arcade","A timeless paddle duel.","🏓"],
  ["breakout","Breakout","Arcade","Bounce the ball and clear the wall.","🟪"],
  ["sky-dodge","Sky Dodge","Arcade","Survive an endless stream of hazards.","✈️"],
  ["2048","2048","Puzzle","Merge matching tiles to reach 2048.","🔢"],
  ["minesweeper","Minesweeper","Puzzle","Clear the board without hitting a mine.","💣"],
  ["sudoku","Sudoku","Puzzle","Complete the classic number grid.","🔠"],
  ["lights-out","Lights Out","Puzzle","Turn every light off.","💡"],
  ["memory-match","Memory Match","Puzzle","Find every matching pair.","🃏"],
  ["nonogram","Nonogram","Puzzle","Use the clues to reveal a picture.","🧩"],
  ["maze-escape","Maze Escape","Puzzle","Find your way through the maze.","🌀"],
  ["tic-tac-toe","Tic-Tac-Toe","Strategy","Get three in a row.","❎"],
  ["connect-four","Connect Four","Strategy","Connect four pieces before your rival.","🔴"],
  ["reversi","Reversi","Strategy","Outflank your opponent.","⚫"],
  ["checkers","Checkers","Strategy","Capture pieces and reach the far side.","♟️"],
  ["chess","Chess","Strategy","The classic game of kings.","♜"],
  ["nim","Nim","Strategy","Take the final counter to win.","🪵"],
  ["simon","Simon","Quick","Repeat the growing light sequence.","🎛️"],
  ["reaction-test","Reaction Test","Quick","Measure how quickly you react.","⚡"],
  ["typing-sprint","Typing Sprint","Quick","Type fast and accurately.","⌨️"]
].map(([id,name,category,description,icon]) => ({id,name,category:category as Category,description,icon,status:["2048","tic-tac-toe","memory-match","lights-out","nim","reaction-test","typing-sprint","minesweeper","connect-four","simon","sudoku","maze-escape","reversi","checkers","snake","chess","blockfall","pong","breakout","sky-dodge","nonogram"].includes(id)?"ready":"in-progress"} as Game));
