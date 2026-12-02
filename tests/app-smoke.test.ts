import { describe, expect, it } from "vitest";

describe("Pocket Arcade application smoke test", () => {
  it("renders and opens every game entry", async () => {
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.clear();
    await import("../src/main");

    expect(document.querySelectorAll("[data-play]")).toHaveLength(21);
    expect(document.querySelector("[data-daily]")).not.toBeNull();

    const entries = [...document.querySelectorAll<HTMLButtonElement>("[data-play]")];
    for (const entry of entries) {
      const id = entry.dataset.play!;
      const expectedTitle = entry.closest(".game-card")?.querySelector("h3")?.textContent;
      entry.click();
      expect(document.querySelector("h1")?.textContent).toBe(expectedTitle);
      expect(document.querySelector(".game-panel")).not.toBeNull();
      expect(document.querySelector('[data-view="Games"]')).not.toBeNull();
      document.querySelector<HTMLButtonElement>('[data-view="Games"]')!.click();
      expect(document.querySelector('[data-play="' + id + '"]')).not.toBeNull();
    }
  });
});
