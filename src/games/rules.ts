export type CheckersMove = { to: number; capture: number };

export function connectFourHasFour(board: number[], index: number, player: number): boolean {
  const row = Math.floor(index / 7);
  const col = index % 7;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    let count = 1;
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < 6 && c >= 0 && c < 7 && board[r * 7 + c] === player) {
        count += 1;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}

export function reversiGetFlips(board: number[], index: number, player: number): number[] {
  if (board[index] !== 0) return [];
  const row = Math.floor(index / 8);
  const col = index % 8;
  const flips: number[] = [];
  for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
    let r = row + dr;
    let c = col + dc;
    const line: number[] = [];
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === 3 - player) {
      line.push(r * 8 + c);
      r += dr;
      c += dc;
    }
    if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === player) flips.push(...line);
  }
  return flips;
}

export function checkersOwner(piece: number): number {
  return piece === 1 || piece === 3 ? 1 : piece === 2 || piece === 4 ? 2 : 0;
}

export function checkersGetMoves(board: number[], index: number): CheckersMove[] {
  const piece = board[index];
  if (!piece) return [];
  const player = checkersOwner(piece);
  const king = piece >= 3;
  const row = Math.floor(index / 8);
  const col = index % 8;
  const directions = king ? [-1, 1] : [player === 1 ? -1 : 1];
  const moves: CheckersMove[] = [];
  for (const dr of directions) {
    for (const dc of [-1, 1]) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r > 7 || c < 0 || c > 7) continue;
      const to = r * 8 + c;
      if (board[to] === 0) moves.push({ to, capture: -1 });
      else if (checkersOwner(board[to]) !== player) {
        const r2 = r + dr;
        const c2 = c + dc;
        if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && board[r2 * 8 + c2] === 0) {
          moves.push({ to: r2 * 8 + c2, capture: to });
        }
      }
    }
  }
  return moves;
}

export function nonogramSolved(marks: number[], solution: number[]): boolean {
  return marks.length === solution.length && solution.every((cell, index) =>
    cell === 1 ? marks[index] === 1 : marks[index] !== 1
  );
}
