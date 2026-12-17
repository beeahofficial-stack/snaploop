import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Flame, RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from './AppShell';
import { ALL_GAMES, ARCADE_IDS, HOOK_IDS, QUICK_IDS, type GameId } from '@/games/catalog';
import { PuzzleGame } from '@/games/PuzzleGame';
import { QuickGame } from '@/games/QuickGame';
import { ArcadeGame } from '@/games/ArcadeGame';
import { HookGame } from '@/games/HookGames';
import { currentStreak, dayKey, loadProgress, recordPlay } from '@/games/progress';
import { useSaveScore } from '@/lib/social';
import { toast } from 'sonner';

type Result = { score: number; isNewBest: boolean; best: number; streak: number };

export function GameScreen({ gameId, guest = false }: { gameId: string; guest?: boolean }) {
  const game = ALL_GAMES.find((g) => g.id === gameId);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const save = useSaveScore();

  useEffect(() => {
    const p = loadProgress();
    setBest(p.best[gameId] ?? 0);
    setStreak(currentStreak(p, dayKey(new Date())));
  }, [gameId]);

  if (!game) return <p className="p-8">Game not found.</p>;

  function finish(score: number) {
    const r = recordPlay(gameId, score);
    const newBest = Math.max(r.previousBest, score);
    setBest(newBest);
    setStreak(r.progress.streak);
    setResult({ score, isNewBest: r.isNewBest, best: newBest, streak: r.progress.streak });
    if (!guest)
      save.mutate({ gameId, score }, { onError: () => toast.error('Score could not be saved. Try again.') });
  }
  function restart() {
    setAttempt(attempt + 1);
    setResult(null);
  }
  const id = game.id as GameId;

  return (
    <>
      <PageHeader
        title={game.name}
        left={
          <Button asChild size="icon" variant="ghost">
            <Link to={guest ? '/games-public' : '/games'} aria-label="Back to games">
              <ArrowLeft />
            </Link>
          </Button>
        }
        right={
          <Button size="icon" variant="ghost" aria-label="Restart game" onClick={restart}>
            <RotateCcw />
          </Button>
        }
      />
      <div className="px-4 pb-4">
        <p className="mb-2.5 flex items-center justify-center gap-3 text-xs text-muted-foreground sm:text-sm">
          <span>{game.emoji} {game.category}</span>
          <span className="flex items-center gap-1"><Trophy className="size-3.5" />Best {best}</span>
          {streak > 0 && (
            <span className="flex items-center gap-1"><Flame className="size-3.5" />{streak}-day streak</span>
          )}
        </p>
        <div key={attempt}>
          {ARCADE_IDS.includes(gameId) ? (
            <ArcadeGame gameId={gameId} onFinish={finish} />
          ) : HOOK_IDS.includes(gameId) ? (
            <HookGame gameId={gameId} onFinish={finish} />
          ) : QUICK_IDS.includes(gameId) ? (
            <QuickGame gameId={id} onFinish={finish} />
          ) : (
            <PuzzleGame gameId={id} onFinish={finish} />
          )}
        </div>
        {result !== null && (
          <div role="status" className="mt-5 space-y-3 rounded-2xl border border-border/60 bg-card p-4 text-center">
            <p className="flex items-center justify-center gap-2 text-lg font-bold">
              <Trophy />
              Score: {result.score}
            </p>
            <p className="text-sm font-semibold">
              {result.isNewBest
                ? '🎉 New personal best!'
                : `${result.best - result.score} more to beat your best of ${result.best}`}
            </p>
            <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
              <Flame className="size-3.5" />
              {result.streak}-day streak · come back tomorrow to keep it
            </p>
            <Button className="w-full" onClick={restart}>
              <RotateCcw />
              Play again
            </Button>
            {guest && (
              <p className="text-sm">
                <Link to="/auth" className="underline">Sign in</Link> to save your best scores.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
