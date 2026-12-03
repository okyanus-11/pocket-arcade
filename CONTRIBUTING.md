# Contributing

Thanks for helping improve Pocket Arcade.

## Before opening a change

1. Keep the project offline-first. Do not add runtime API calls, analytics, remote fonts, or CDN dependencies.
2. Keep game logic deterministic where possible and cover it with unit tests.
3. Preserve keyboard and touch controls where appropriate.
4. Keep all game instructions and restart paths clear.
5. Run the full quality suite:

```bash
npm install
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

## Pull requests

- Describe the user-visible behavior change.
- Include tests for gameplay rules and edge cases.
- Include screenshots for visual changes when useful.
- Do not claim a game or platform target is complete unless it has been built and verified.
