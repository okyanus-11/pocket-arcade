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

  await page.locator("#ticReset").click();
  await expect(firstCell).toHaveText("");
});

test("Nim updates turns and remaining counters", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-play="nim"]').click();
  await page.locator('[data-take="3"]').click();

  await expect(page.locator("#nimStatus")).toHaveText("Player 2's turn · 18 remaining");
});

test("service worker installs and the app reloads offline", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) throw new Error("Service workers are unavailable");
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("main h1")).toHaveText("Home");
});

test("Memory Match recovers cleanly when leaving during a mismatched pair", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-play="memory-match"]').click();

  const cards = page.locator("[data-memory]");
  let foundMismatch = false;
  for (let index = 0; index < 16; index += 2) {
    await cards.nth(index).click();
    await cards.nth(index + 1).click();
    const openUnmatched = await cards.evaluateAll(elements =>
      elements.filter(element => !element.classList.contains("matched") && element.textContent !== "?").length
    );
    if (openUnmatched === 2) {
      foundMismatch = true;
      break;
    }
  }
  expect(foundMismatch).toBe(true);

  await page.locator('[data-view="Games"]').click();
  await page.locator('[data-play="memory-match"]').click();
  const firstUnmatched = page.locator(".memory-card:not(.matched)").first();
  await firstUnmatched.click();

  const openAfterResume = await cards.evaluateAll(elements =>
    elements.filter(element => !element.classList.contains("matched") && element.textContent !== "?").length
  );
  expect(openAfterResume).toBe(1);
});
