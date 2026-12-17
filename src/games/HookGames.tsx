import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { GameProps } from './types';

export function HookGame({ gameId, onFinish }: { gameId: string } & GameProps) {
  if (gameId === 'pump') return <PumpIt onFinish={onFinish} />;
  if (gameId === 'hilo') return <HiLo onFinish={onFinish} />;
  return <TileRush onFinish={onFinish} />;
}

/** Push your luck: every pump is worth more, and more likely to pop. */
const BALLOONS = 5;
function PumpIt({ onFinish }: GameProps) {
  const [balloon, setBalloon] = useState(1);
  const [pumps, setPumps] = useState(0);
  const [pot, setPot] = useState(0);
  const [banked, setBanked] = useState(0);
  const [popped, setPopped] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function nextBalloon(total: number) {
    if (balloon >= BALLOONS) { setDone(true); onFinish(total); return; }
    setBalloon(balloon + 1); setPumps(0); setPot(0); setPopped(false);
  }
  function pump() {
    if (popped || done) return;
    if (Math.random() < 0.04 + pumps * 0.035) {
      setPopped(true); setPot(0);
      timer.current = setTimeout(() => nextBalloon(banked), 900);
      return;
    }
    setPumps(pumps + 1); setPot(pot + 5 + pumps * 3);
  }
  function bank() {
    if (popped || done || pot === 0) return;
    const total = banked + pot; setBanked(total); nextBalloon(total);
  }
  const risk = Math.min(99, Math.round((0.04 + pumps * 0.035) * 100));
  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>Banked {banked}</span>
        <span className="text-muted-foreground">Balloon {Math.min(balloon, BALLOONS)} / {BALLOONS}</span>
      </div>
      <div className="game-board flex items-center justify-center">
        {done ? (
          <p className="px-6 text-center text-xl font-bold">All balloons done! You banked {banked}.</p>
        ) : popped ? (
          <p className="text-center text-3xl font-bold" role="status">💥 Popped!</p>
        ) : (
          <div className="flex flex-col items-center">
            <span
              aria-hidden
              className="transition-transform duration-150 ease-out"
              style={{ fontSize: 72, transform: `scale(${1 + pumps * 0.16})` }}
            >
              🎈
            </span>
            <p className="mt-10 text-2xl font-bold">+{pot}</p>
            <p className="text-xs text-muted-foreground">Pop risk on next pump: {risk}%</p>
          </div>
        )}
      </div>
      {!done && (
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-14 text-base" onClick={pump} disabled={popped}>Pump</Button>
          <Button className="h-14 text-base" variant="secondary" onClick={bank} disabled={popped || pot === 0}>
            Bank +{pot}
          </Button>
        </div>
      )}
      <p className="text-center text-xs text-muted-foreground">Pump to grow the prize. Bank it before it pops.</p>
    </div>
  );
}

/** One wrong call ends the run, so every streak is worth beating. */
const FACES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function drawCard(not: number) {
  let n = not;
  while (n === not) n = Math.floor(Math.random() * 13);
  return n;
}
function HiLo({ onFinish }: GameProps) {
  const [card, setCard] = useState(6); // always opens on a 7: a fixed first card keeps the server and browser render identical
  const [streak, setStreak] = useState(0);
  const [lost, setLost] = useState<number | null>(null);
  function guess(higher: boolean) {
    if (lost !== null) return;
    const next = drawCard(card);
    if (next > card === higher) { setStreak(streak + 1); setCard(next); }
    else { setLost(next); onFinish(streak * 10); }
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>Streak {streak} 🔥</span>
        <span className="text-muted-foreground">Score {streak * 10}</span>
      </div>
      <div className="game-board flex items-center justify-center gap-4">
        <div className="flex h-44 w-32 items-center justify-center rounded-2xl border-2 border-border bg-background text-6xl font-bold shadow-md">
          {FACES[card]}
        </div>
        {lost !== null && (
          <div className="flex h-44 w-32 items-center justify-center rounded-2xl border-2 border-destructive bg-background text-6xl font-bold text-destructive shadow-md">
            {FACES[lost]}
          </div>
        )}
      </div>
      {lost === null ? (
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-14 text-base" onClick={() => guess(true)}>▲ Higher</Button>
          <Button className="h-14 text-base" variant="secondary" onClick={() => guess(false)}>▼ Lower</Button>
        </div>
      ) : (
        <p className="text-center font-bold" role="status">Streak ended at {streak}.</p>
      )}
      <p className="text-center text-xs text-muted-foreground">Will the next card be higher or lower? Ace is low, King is high.</p>
    </div>
  );
}

/** Tap the dark tile in the bottom row. 20 seconds, one wrong tap ends it. */
const ROWS = 5;
const COLS = 4;
function TileRush({ onFinish }: GameProps) {
  const [rows, setRows] = useState<number[]>([1, 3, 0, 2, 1]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(20);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<number | null>(null);
  const scoreRef = useRef(0);
  const finishRef = useRef(onFinish); finishRef.current = onFinish;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setTime((n) => {
      if (n <= 1) { clearInterval(t); setRunning(false); setDone(true); finishRef.current(scoreRef.current); return 0; }
      return n - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [running]);
  function tap(row: number, col: number) {
    if (done || row !== ROWS - 1) return;
    if (!running) setRunning(true);
    if (col !== rows[ROWS - 1]) {
      setWrong(col); setRunning(false); setDone(true); onFinish(scoreRef.current); return;
    }
    scoreRef.current += 1; setScore(scoreRef.current);
    setRows([Math.floor(Math.random() * COLS), ...rows.slice(0, ROWS - 1)]);
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold"><span>Tiles {score}</span><span>{time}s</span></div>
      <div className="mx-auto grid w-full max-w-[400px] grid-cols-4 gap-1 overflow-hidden rounded-xl border border-border bg-card p-1">
        {rows.flatMap((dark, r) => Array.from({ length: COLS }, (_, c) => (
          <button
            key={`${r}-${c}`}
            type="button"
            aria-label={c === dark ? `Dark tile, row ${r + 1}` : `Light tile, row ${r + 1}`}
            disabled={done || r !== ROWS - 1}
            onPointerDown={() => tap(r, c)}
            className={cn(
              'h-16 rounded-md transition-colors sm:h-20',
              c === dark ? 'bg-foreground' : 'bg-muted',
              r === ROWS - 1 && c === dark && !done && 'ring-2 ring-primary',
              r === ROWS - 1 && wrong === c && 'bg-destructive',
            )}
          />
        )))}
      </div>
      <p className="text-center text-xs text-muted-foreground" role="status">
        {done ? (wrong !== null ? 'Wrong tile!' : 'Time’s up!') : running ? 'Keep going!' : 'Tap the dark tile in the bottom row to start.'}
      </p>
    </div>
  );
}
