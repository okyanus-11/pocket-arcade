import { describe, expect, it } from "vitest";

describe("Pocket Arcade application smoke test", () => {
  it("renders and opens all games and saves local app preferences", async () => {
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.clear();
    localStorage.setItem("pa-stats", JSON.stringify({
      gamesPlayed: 0,
      gamesWon: 0,
      uniqueGames: ['<img src=x onerror="alert(1)">'],
      winsByGame: {},
    }));
    localStorage.setItem("pa-2048-best", '<img src=x onerror="alert(1)">');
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
      if (id === "2048") {
        expect(document.querySelector("#best2048 img")).toBeNull();
        expect(document.querySelector("#best2048")?.textContent).toBe("0");
      }
      expect(document.querySelector('[data-view="Games"]')).not.toBeNull();
      document.querySelector<HTMLButtonElement>('[data-view="Games"]')!.click();
      expect(document.querySelector('[data-play="' + id + '"]')).not.toBeNull();
    }

    document.querySelector<HTMLButtonElement>('[data-fav="snake"]')!.click();
    document.querySelector<HTMLButtonElement>('[data-view="Favorites"]')!.click();
    expect(document.querySelectorAll("[data-play]")).toHaveLength(1);

    document.querySelector<HTMLButtonElement>('[data-view="Statistics"]')!.click();
    expect(document.querySelector(".stat-card strong")?.textContent).toBe("21");
    expect(document.querySelector(".history-list img")).toBeNull();
    expect(document.querySelector(".history-list")?.innerHTML).toContain("&lt;img");

    document.querySelector<HTMLButtonElement>('[data-view="Achievements"]')!.click();
    expect(document.querySelectorAll(".achievement")).toHaveLength(5);

    document.querySelector<HTMLButtonElement>('[data-view="Settings"]')!.click();
    document.querySelector<HTMLButtonElement>("#soundToggle")!.click();
    expect(localStorage.getItem("pa-sound")).toBe("true");
  });
});
