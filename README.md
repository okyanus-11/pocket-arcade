# Pocket Arcade

**21 games. One application. Zero internet required.**

Pocket Arcade is an offline-first mini-game collection for the browser and, eventually, Windows desktop. The goal is a cohesive arcade launcher with 21 genuinely playable games, local records, achievements, statistics, and a PWA that works offline after its first successful load.

> **Development status: early development — not ready for v1.0.0.** The current repository contains the first application shell and an initial playable 2048 implementation. The other game entries are catalog items only and are explicitly marked as in development. Shared persistence, the remaining games, PWA caching, Tauri packaging, and release automation are not complete yet.

## Game collection

| Category | Games |
|---|---|
| Arcade | Snake, Blockfall, Pong, Breakout, Sky Dodge |
| Puzzle | 2048, Minesweeper, Sudoku, Lights Out, Memory Match, Nonogram, Maze Escape |
| Strategy | Tic-Tac-Toe, Connect Four, Reversi, Checkers, Chess, Nim |
| Quick | Simon, Reaction Test, Typing Sprint |

## Current implementation

- Vite + strict TypeScript application shell.
- Responsive dark arcade interface.
- Search and category filtering.
- Locally saved favorites.
- Initial 2048 gameplay with keyboard and on-screen controls.
- Basic GitHub Actions quality workflow.

These are implementation milestones, not a claim that all listed games or product requirements are complete.

## Development

Requirements: Node.js 22 or newer and npm.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Offline and privacy goals

The finished application is intended to run games locally without accounts, cloud saves, external APIs, or runtime CDN dependencies. The web edition will require one successful online visit to cache the application before it can be used offline. The desktop edition is intended to work offline immediately after installation. These behaviors are **not yet implemented or verified**.

## License

MIT. Third-party libraries and assets will be documented separately as they are introduced.
