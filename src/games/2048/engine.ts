export type Direction = "left" | "right" | "up" | "down";
export type MoveResult = { board: number[]; score: number; changed: boolean };

export function slideRow(input: number[]): { tiles: number[]; score: number } {
  const values = input.filter((value) => value !== 0);
  const tiles: number[] = [];
  let score = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] === values[i + 1]) {
      const merged = values[i] * 2;
      tiles.push(merged);
      score += merged;
      i += 1;
    } else {
      tiles.push(values[i]);
    }
  }
  while (tiles.length < input.length) tiles.push(0);
  return { tiles, score };
}

export function moveBoard(board: number[], direction: Direction): MoveResult {
  if (board.length !== 16) throw new Error("2048 board must contain 16 cells");
  const next = [...board];
  let score = 0;
  for (let line = 0; line < 4; line += 1) {
    const indexes = Array.from({ length: 4 }, (_, i) =>
      direction === "left" ? line * 4 + i :
      direction === "right" ? line * 4 + (3 - i) :
      direction === "up" ? i * 4 + line :
      (3 - i) * 4 + line
    );
    const result = slideRow(indexes.map((index) => board[index]));
    score += result.score;
    result.tiles.forEach((value, i) => { next[indexes[i]] = value; });
  }
  return { board: next, score, changed: next.some((value, i) => value !== board[i]) };
}

export function spawnTile(board: number[], random = Math.random): number[] {
  const empty = board.map((value, index) => value === 0 ? index : -1).filter((index) => index >= 0);
  if (empty.length === 0) return [...board];
  const next = [...board];
  const index = empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))];
  next[index] = random() < 0.9 ? 2 : 4;
  return next;
}

export function hasMoves(board: number[]): boolean {
  if (board.some((value) => value === 0)) return true;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const index = row * 4 + col;
      if (col < 3 && board[index] === board[index + 1]) return true;
      if (row < 3 && board[index] === board[index + 4]) return true;
    }
  }
  return false;
}
