import { describe, expect, it } from "vitest";
import { GAMES } from "@/games/catalog";
import { EMPTY_PROGRESS, applyPlay, currentStreak } from "@/games/progress";

describe("game catalog", () => {
  it("uses no other company's game titles", () => {
    const banned = ["flappy", "pac-", "pacman", "doodle jump", "crossy", "2048", "simon says", "connect four", "color switch", "minesweeper", "whack-a-mole"];
    for (const g of GAMES) {
      for (const b of banned) expect(g.name.toLowerCase()).not.toContain(b);
    }
  });
  it("has unique ids", () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
  });
});

describe("streak and personal best", () => {
  it("starts a streak of 1 on the first play and records the best", () => {
    const r = applyPlay(EMPTY_PROGRESS, "dash", 40, "2026-12-16");
    expect(r.progress.streak).toBe(1);
    expect(r.isNewBest).toBe(true);
    expect(r.progress.best["dash"]).toBe(40);
  });
  it("does not grow the streak for a second play on the same day, and keeps the higher best", () => {
    const a = applyPlay(EMPTY_PROGRESS, "dash", 40, "2026-12-16").progress;
    const r = applyPlay(a, "dash", 10, "2026-12-16");
    expect(r.progress.streak).toBe(1);
    expect(r.isNewBest).toBe(false);
    expect(r.progress.best["dash"]).toBe(40);
  });
  it("grows the streak on the next day, across a month boundary", () => {
    const a = applyPlay(EMPTY_PROGRESS, "dash", 1, "2026-11-30").progress;
    expect(applyPlay(a, "hilo", 1, "2026-12-01").progress.streak).toBe(2);
  });
  it("resets the streak after a missed day", () => {
    const a = applyPlay(EMPTY_PROGRESS, "dash", 1, "2026-12-14").progress;
    expect(currentStreak(a, "2026-12-16")).toBe(0);
    expect(applyPlay(a, "dash", 1, "2026-12-16").progress.streak).toBe(1);
  });
});
