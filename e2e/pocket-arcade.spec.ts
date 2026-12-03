import { expect, test } from "@playwright/test";

test("all 21 games open with a visible playable surface and no page errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/");
  const entries = page.locator("[data-play]");
  await expect(entries).toHaveCount(21);
  const ids = await entries.evaluateAll(elements =>
    elements.map(element => (element as HTMLButtonElement).dataset.play!)
  );
  const restartControls: Record<string, string> = {
    snake: "#snakeStart",
    blockfall: "#blockStart",
    pong: "#pongStart",
    breakout: "#breakoutStart",
    "sky-dodge": "#skyStart",
    "2048": "#reset2048",
    minesweeper: "#mineReset",
    sudoku: "#sudokuReset",
    "lights-out": "#lightsReset",
    "memory-match": "#memoryReset",
    nonogram: "#nonoReset",
    "maze-escape": "#mazeReset",
    "tic-tac-toe": "#ticReset",
    "connect-four": "#connectReset",
    reversi: "#reversiReset",
    checkers: "#checkersReset",
    chess: "#chessReset",
    nim: "#nimReset",
    simon: "#simonReset",
    "reaction-test": "#reactionButton",
    "typing-sprint": "#typingStart"
  };

  for (const id of ids) {
    const launch = page.locator(`[data-play="${id}"]`);
    const title = await launch.locator("xpath=ancestor::article").locator("h3").innerText();
    await launch.click();

    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.locator(".game-panel")).toBeVisible();
    await expect(page.locator(".game-panel button, .game-panel input, .game-panel canvas").first()).toBeVisible();

    const restart = page.locator(restartControls[id]);
    await expect(restart).toBeVisible();
    await restart.click();
    await expect(page.locator(".game-panel")).toBeVisible();

    await page.locator('[data-view="Games"]').click();
    await expect(page.locator(`[data-play="${id}"]`)).toBeVisible();
  }

  expect(pageErrors).toEqual([]);
});

test("Tic-Tac-Toe accepts a move and its restart control resets the board", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-play="tic-tac-toe"]').click();

  const firstCell = page.locator('[data-tic="0"]');
  await firstCell.click();
  await expect(firstCell).toHaveText("X");
  await page.locator('[data-tic="1"]').click();
  await expect(page.locator('[data-tic="1"]')).toHaveText("O");

  await page.locator("#ticReset").click();
  await expect(firstCell).toHaveText("");
});

test("Nim updates turns and remaining counters", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-play="nim"]').click();
  await page.locator('[data-take="3"]').click();

  await expect(page.locator("#nimStatus")).toHaveText("Player 2's turn · 18 remaining");
});

test("the app and hashed JavaScript/CSS assets work after an offline reload", async ({ page, context }) => {
  page.on("requestfailed", request => console.log("PWA request failed:", request.url(), request.failure()?.errorText));
  page.on("pageerror", error => console.log("PWA page error:", error.message));
  page.on("console", message => { if (message.type() === "error") console.log("PWA console error:", message.text()); });

  await page.goto("/");
  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) throw new Error("Service workers are unavailable");
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  const cacheState = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find(key => key.startsWith("pocket-arcade-"))!);
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  console.log("PWA cached paths:", JSON.stringify(cacheState));
  expect(cacheState).toContain("/");
  expect(cacheState).toContain("/index.html");
  expect(cacheState.filter(path => path.endsWith(".js") || path.endsWith(".css")).length).toBeGreaterThanOrEqual(2);

  await context.setOffline(true);
  const offlineFetch = await page.evaluate(async () => {
    const response = await fetch("./");
    return { status: response.status, bodyStart: (await response.text()).slice(0, 100) };
  }).catch(error => ({ error: String(error) }));
  console.log("PWA offline fetch:", JSON.stringify(offlineFetch));

  await page.reload({ waitUntil: "domcontentloaded" });
  const offlineDocument = await page.evaluate(() => ({
    url: location.href,
    title: document.title,
    body: document.body.innerText.slice(0, 300)
  })).catch(error => ({ error: String(error) }));
  console.log("PWA offline document:", JSON.stringify(offlineDocument));
  await expect(page.locator("main h1")).toHaveText("Home");
  await expect(page.locator("[data-play]")).toHaveCount(21);
});

test("Memory Match accepts two cards and clears a pending mismatch on navigation", async ({ page }) => {
  await page.addInitScript(() => {
    // Stable sort leaves the original paired deck order intact for a deterministic mismatch.
    Math.random = () => 0.5;
  });
  await page.goto("/");
  await page.locator('[data-play="memory-match"]').click();

  await page.locator('[data-memory="0"]').click();
  await page.locator('[data-memory="2"]').click();
  await expect(page.locator("#memoryMoves")).toHaveText("1");
  await expect(page.locator('[data-memory="0"]')).not.toHaveText("?");
  await expect(page.locator('[data-memory="2"]')).not.toHaveText("?");

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="memory-match"]').click();

  await page.locator('[data-memory="0"]').click();
  await expect(page.locator("#memoryMoves")).toHaveText("1");
  await expect(page.locator('[data-memory="0"]')).not.toHaveText("?");
  await expect(page.locator('[data-memory="2"]')).toHaveText("?");
});

test("redrawn puzzle and strategy boards keep accepting moves", async ({ page }) => {
  await page.goto("/");

  await page.locator('[data-play="lights-out"]').click();
  await page.locator('[data-light="0"]').click();
  await page.locator('[data-light="1"]').click();
  await expect(page.locator("#lightsMoves")).toHaveText("2");

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="nonogram"]').click();
  await page.locator('[data-nono="0"]').click();
  await page.locator('[data-nono="1"]').click();
  await expect(page.locator('[data-nono="1"]')).toHaveClass(/filled/);

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="connect-four"]').click();
  await page.locator('[data-connect="0"]').first().click();
  await page.locator('[data-connect="1"]').first().click();
  await expect(page.locator(".connect-cell.red")).toHaveCount(1);
  await expect(page.locator(".connect-cell.yellow")).toHaveCount(1);

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="reversi"]').click();
  await page.locator('#reversiBoard button:has(.legal-dot)').first().click();
  await page.locator('#reversiBoard button:has(.legal-dot)').first().click();
  await expect(page.locator("#reversiBoard .disc")).toHaveCount(6);

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="chess"]').click();
  await page.locator('[data-chess="e2"]').click();
  await page.locator('[data-chess="e4"]').click();
  await expect(page.locator('[data-chess="e4"] .chess-piece')).toBeVisible();

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="checkers"]').click();
  await page.locator('[data-checker="40"]').click();
  await expect(page.locator('[data-checker="33"]')).toHaveClass(/target/);
  await page.locator('[data-checker="33"]').click();
  await expect(page.locator('[data-checker="33"] .checker-piece')).toBeVisible();

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="minesweeper"]').click();
  await page.locator("#mineFlagToggle").click();
  await page.locator('[data-mine="0"]').click();
  await page.locator('[data-mine="1"]').click();
  await expect(page.locator('[data-mine="0"]')).toHaveText("⚑");
  await expect(page.locator('[data-mine="1"]')).toHaveText("⚑");
});
