import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Trophy, Search, Bell, ArrowLeft, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Wordmark } from './AppShell';
import { ALL_GAMES, CATEGORIES } from '@/games/catalog';
import { EMPTY_PROGRESS, currentStreak, dayKey, loadProgress, type Progress } from '@/games/progress';

export function GamesScreen({ guest = false }: { guest?: boolean }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [today, setToday] = useState('');
  useEffect(() => {
    setProgress(loadProgress());
    setToday(dayKey(new Date()));
  }, []);
  const streak = today ? currentStreak(progress, today) : 0;
  const playedToday = progress.lastDay === today && today !== '';
  const games = ALL_GAMES.filter(
    (g) => (category === 'All' || g.category === category) && g.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title={<Wordmark />}
        hideOnScroll
        left={
          guest ? (
            <Button asChild variant="ghost" size="icon">
              <Link to="/auth" aria-label="Back to sign in"><ArrowLeft /></Link>
            </Button>
          ) : undefined
        }
        right={
          !guest ? (
            <Button asChild variant="ghost" size="icon">
              <Link to="/notifications" aria-label="Notifications"><Bell /></Link>
            </Button>
          ) : undefined
        }
      />
      <main className="px-4 pb-6">
        <div className="relative my-3">
          <Search className="absolute left-3 top-3 size-5 text-primary" />
          <Input
            className="h-12 rounded-xl pl-11"
            placeholder="Find your next game"
            aria-label="Search games"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
            <Flame className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold">
              {streak > 0 ? `${streak}-day streak` : 'Start your streak'}
            </p>
            <p className="text-xs text-muted-foreground">
              {playedToday
                ? 'Nice — you played today. Come back tomorrow to keep it going.'
                : streak > 0
                  ? 'Play any game today to keep your streak alive.'
                  : 'Play one game a day and watch it grow.'}
            </p>
          </div>
        </div>
        <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto pb-2">
          {CATEGORIES.map((c) => (
            <Button size="sm" variant={category === c ? 'secondary' : 'ghost'} key={c} onClick={() => setCategory(c)}>
              {c}
            </Button>
          ))}
        </div>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Trophy className="text-primary" />
            Mini Games
          </h2>
          <span className="text-sm text-muted-foreground">{games.length} games</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {games.map((g, i) => {
            const best = progress.best[g.id];
            return (
              <Link
                to={guest ? '/play/$gameId' : '/games/$gameId'}
                params={{ gameId: g.id }}
                key={g.id}
                className="group relative flex min-h-44 flex-col items-center justify-center rounded-2xl border border-border bg-card p-4 text-center transition-transform hover:-translate-y-1"
              >
                {g.tag && (
                  <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                    {g.tag === 'new' ? 'New' : 'Hot'}
                  </span>
                )}
                <span className={`game-icon game-icon-${i % 5} mb-3 flex size-20 items-center justify-center rounded-full border-2 border-border text-4xl`}>
                  {g.emoji}
                </span>
                <h3 className="text-sm font-bold sm:text-base">{g.name}</h3>
                <p className="mt-2 text-xs text-muted-foreground">
                  {best !== undefined ? `Best ${best} · beat it` : g.category}
                </p>
              </Link>
            );
          })}
        </div>
        {games.length === 0 && <p className="py-10 text-center text-muted-foreground">No games found.</p>}
      </main>
    </>
  );
}
