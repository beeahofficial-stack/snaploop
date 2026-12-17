// Personal bests and the daily play streak, kept on the device so guests get them too.
export type Progress = { best: Record<string, number>; streak: number; lastDay: string; plays: number };

const KEY = 'snaploop:game-progress';
export const EMPTY_PROGRESS: Progress = { best: {}, streak: 0, lastDay: '', plays: 0 };

export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - 1));
}

/** A streak only counts if the player has played today or yesterday. */
export function currentStreak(progress: Progress, today: string): number {
  return progress.lastDay === today || progress.lastDay === previousDay(today) ? progress.streak : 0;
}

export function applyPlay(progress: Progress, gameId: string, score: number, today: string) {
  const previousBest = progress.best[gameId] ?? 0;
  const isNewBest = score > previousBest;
  const streak =
    progress.lastDay === today
      ? Math.max(1, progress.streak)
      : progress.lastDay === previousDay(today)
        ? progress.streak + 1
        : 1;
  const next: Progress = {
    best: isNewBest ? { ...progress.best, [gameId]: score } : progress.best,
    streak,
    lastDay: today,
    plays: progress.plays + 1,
  };
  return { progress: next, isNewBest, previousBest };
}

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY_PROGRESS;
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      best: p.best && typeof p.best === 'object' ? p.best : {},
      streak: typeof p.streak === 'number' ? p.streak : 0,
      lastDay: typeof p.lastDay === 'string' ? p.lastDay : '',
      plays: typeof p.plays === 'number' ? p.plays : 0,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordPlay(gameId: string, score: number) {
  const result = applyPlay(loadProgress(), gameId, score, dayKey(new Date()));
  try {
    window.localStorage.setItem(KEY, JSON.stringify(result.progress));
  } catch {
    /* storage unavailable: the round still counts on screen */
  }
  return result;
}
