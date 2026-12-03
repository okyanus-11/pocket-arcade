# Pocket Arcade

[![CI](https://github.com/okyanus-11/pocket-arcade/actions/workflows/ci.yml/badge.svg)](https://github.com/okyanus-11/pocket-arcade/actions/workflows/ci.yml) [![License](https://img.shields.io/github/license/okyanus-11/pocket-arcade)](LICENSE)

**21 games. One application. Zero accounts. Play offline.**

Pocket Arcade is a small, self-contained arcade collection built with TypeScript and Vite. It runs in a browser, can be installed as a Progressive Web App, and has a Tauri v2 desktop edition for Windows.

> **Project status: active development.** All 21 game entries now have gameplay implementations. CI, security auditing, PWA packaging, and the Windows installer pipeline are being verified. A stable v1.0.0 release will not be published until the builds and deployment are confirmed.

## The 21 games

| Arcade | Puzzle | Strategy | Quick |
|---|---|---|---|
| Snake | 2048 | Tic-Tac-Toe | Simon |
| Blockfall | Minesweeper | Connect Four | Reaction Test |
| Pong | Sudoku | Reversi | Typing Sprint |
| Breakout | Lights Out | Checkers | |
| Sky Dodge | Memory Match | Chess | |
| | Nonogram | Nim | |
| | Maze Escape | | |

Every game has an in-app instructions panel, a restart path, and responsive controls. Keyboard controls are available where they make sense; board games also support pointer/touch input.

## App features

- Search and category filters across all 21 games.
- Locally saved favorites.
- Daily featured challenge.
- Achievements and play statistics.
- Local progress and personal records using browser storage.
- Responsive interface for desktop and mobile screens.
- PWA manifest and service worker with built-asset precaching.
- Windows desktop application powered by Tauri v2.
- No account, analytics, cloud saves, external game APIs, or runtime CDN dependency.

## Play on the web

The intended GitHub Pages address is:

**https://okyanus-11.github.io/pocket-arcade/**

The Pages deployment workflow is configured in GitHub Actions. GitHub Pages must be enabled for this repository once in repository Settings → Pages, with GitHub Actions as the build and deployment source. Until that one-time repository setting is enabled and a deployment succeeds, the public site should be treated as not yet live.

For offline use, open the web app once while online and allow the service worker to finish caching the application shell and assets. The PWA can then reopen without a network connection. Browser storage is local to that browser and device.

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

## Windows desktop build

Requirements: Windows 10/11, Node.js 22+, and the Rust stable toolchain with the Microsoft C++ build tools.

```bash
npm install
npm run tauri:dev
```

Create NSIS and MSI installers:

```bash
npm run tauri:build
```

The GitHub Actions desktop workflow builds Windows installers on pushes to `main`, on version tags, and when manually dispatched. Version tags beginning with `v` publish the generated installers as GitHub Release assets.

## Privacy and data

Favorites, play history, achievements, and game records are stored locally in the browser or desktop webview. There is no sign-in, server-side profile, remote telemetry, or cloud synchronization. The Settings page includes a local-data reset control.

## Development scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run strict TypeScript checks |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run Chromium browser and offline-PWA tests |
| `npm run build` | Build the web app |
| `npm run tauri:dev` | Run the desktop app in development |
| `npm run tauri:build` | Generate app icons and build Windows installers |

## License

MIT. See [LICENSE](LICENSE).
