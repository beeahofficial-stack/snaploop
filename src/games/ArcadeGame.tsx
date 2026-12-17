import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { GameProps } from './types';

const W = 320, H = 400;
type Input = { left: boolean; right: boolean; up: boolean; down: boolean; tap: boolean };
type Ctx = { ctx: CanvasRenderingContext2D; input: Input; dt: number; fg: string; accent: string; muted: string };
type Game = { step: (c: Ctx) => void; score: () => number; over: () => boolean };

function rand(a: number, b: number) { return a + Math.random() * (b - a); }

function snake(): Game {
  const N = 16, S = W / N; let body = [{ x: 8, y: 10 }], dir = { x: 1, y: 0 }, food = { x: 4, y: 4 }, t = 0, dead = false, pts = 0;
  return { score: () => pts, over: () => dead, step: ({ ctx, input, dt, fg, accent }) => {
    if (input.left && dir.x === 0) dir = { x: -1, y: 0 }; else if (input.right && dir.x === 0) dir = { x: 1, y: 0 };
    else if (input.up && dir.y === 0) dir = { x: 0, y: -1 }; else if (input.down && dir.y === 0) dir = { x: 0, y: 1 };
    t += dt; if (t > 0.12) { t = 0; const h = body[0]!; const n = { x: h.x + dir.x, y: h.y + dir.y };
      if (n.x < 0 || n.y < 0 || n.x >= N || n.y >= H / S || body.some(b => b.x === n.x && b.y === n.y)) { dead = true; return; }
      body.unshift(n); if (n.x === food.x && n.y === food.y) { pts += 10; food = { x: Math.floor(rand(0, N)), y: Math.floor(rand(0, H / S)) }; } else body.pop(); }
    ctx.fillStyle = accent; ctx.fillRect(food.x * S + 3, food.y * S + 3, S - 6, S - 6);
    ctx.fillStyle = fg; body.forEach(b => ctx.fillRect(b.x * S + 1, b.y * S + 1, S - 2, S - 2));
  } };
}
function flappy(): Game {
  let y = 200, v = 0, pipes: { x: number; gap: number; passed: boolean }[] = [], t = 0, dead = false, pts = 0;
  return { score: () => pts, over: () => dead, step: ({ ctx, input, dt, fg, accent }) => {
    if (input.tap || input.up) v = -260; v += 700 * dt; y += v * dt; t += dt;
    if (t > 1.6) { t = 0; pipes.push({ x: W, gap: rand(90, H - 150), passed: false }); }
    pipes.forEach(p => { p.x -= 120 * dt; if (!p.passed && p.x < 60) { p.passed = true; pts++; }
      if (p.x < 72 && p.x + 50 > 48 && (y - 10 < p.gap || y + 10 > p.gap + 120)) dead = true; });
    pipes = pipes.filter(p => p.x > -60); if (y > H || y < 0) dead = true;
    ctx.fillStyle = fg; pipes.forEach(p => { ctx.fillRect(p.x, 0, 50, p.gap); ctx.fillRect(p.x, p.gap + 120, 50, H); });
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(60, y, 11, 0, 7); ctx.fill();
  } };
}
function breaker(): Game {
  let px = 130, bx = 160, by = 300, vx = 150, vy = -220, dead = false, pts = 0;
  let bricks = Array.from({ length: 30 }, (_, i) => ({ x: (i % 6) * 52 + 4, y: Math.floor(i / 6) * 22 + 30, on: true }));
  return { score: () => pts, over: () => dead || bricks.every(b => !b.on), step: ({ ctx, input, dt, fg, accent }) => {
    if (input.left) px -= 300 * dt; if (input.right) px += 300 * dt; px = Math.max(0, Math.min(W - 60, px));
    bx += vx * dt; by += vy * dt; if (bx < 6 || bx > W - 6) vx = -vx; if (by < 6) vy = -vy;
    if (by > H - 26 && by < H - 14 && bx > px && bx < px + 60 && vy > 0) { vy = -vy; vx = (bx - px - 30) * 6; }
    if (by > H) dead = true;
    bricks.forEach(b => { if (b.on && bx > b.x && bx < b.x + 48 && by > b.y && by < b.y + 18) { b.on = false; vy = -vy; pts += 10; } });
    ctx.fillStyle = fg; bricks.forEach(b => b.on && ctx.fillRect(b.x, b.y, 48, 18)); ctx.fillRect(px, H - 20, 60, 8);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill();
  } };
}
function stack(): Game {
  let blocks = [{ x: 85, w: 150 }], cx = 0, dirx = 1, dead = false, pts = 0;
  return { score: () => pts, over: () => dead, step: ({ ctx, input, dt, fg, accent }) => {
    const top = blocks[blocks.length - 1]!; cx += dirx * (140 + pts * 8) * dt; if (cx < 0 || cx + top.w > W) dirx = -dirx;
    if (input.tap) { const l = Math.max(cx, top.x), r = Math.min(cx + top.w, top.x + top.w);
      if (r <= l) dead = true; else { blocks.push({ x: l, w: r - l }); pts++; cx = 0; } }
    const off = Math.max(0, blocks.length - 14) * 24;
    blocks.forEach((b, i) => { ctx.fillStyle = i % 2 ? accent : fg; ctx.fillRect(b.x, H - 24 - i * 24 + off, b.w, 22); });
    ctx.fillStyle = accent; ctx.fillRect(cx, H - 24 - blocks.length * 24 + off, top.w, 22);
  } };
}
function maze(): Game {
  const M = ['##########','#........#','#.##.###.#','#........#','#.#.##.#.#','#.#....#.#','#...##...#','#.#....#.#','#........#','#.##.##..#','#........#','##########'];
  const S = 32; const dots = new Set<string>(); M.forEach((r, y) => [...r].forEach((c, x) => c === '.' && dots.add(`${x},${y}`)));
  let p = { x: 1, y: 1 }, g = { x: 8, y: 10 }, t = 0, gt = 0, dead = false, pts = 0;
  const free = (x: number, y: number) => M[y]?.[x] === '.';
  return { score: () => pts, over: () => dead || dots.size === 0, step: ({ ctx, input, dt, fg, accent, muted }) => {
    t += dt; gt += dt;
    if (t > 0.15) { const d = input.left ? [-1, 0] : input.right ? [1, 0] : input.up ? [0, -1] : input.down ? [0, 1] : null;
      if (d && free(p.x + d[0]!, p.y + d[1]!)) { p = { x: p.x + d[0]!, y: p.y + d[1]! }; t = 0; } }
    if (dots.delete(`${p.x},${p.y}`)) pts += 10;
    if (gt > 0.35) { gt = 0; const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => free(g.x + a!, g.y + b!));
      opts.sort((a, b) => (Math.abs(g.x + a[0]! - p.x) + Math.abs(g.y + a[1]! - p.y)) - (Math.abs(g.x + b[0]! - p.x) + Math.abs(g.y + b[1]! - p.y)) + rand(-1.5, 1.5));
      const o = opts[0]; if (o) g = { x: g.x + o[0]!, y: g.y + o[1]! }; }
    if (g.x === p.x && g.y === p.y) dead = true;
    M.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { ctx.fillStyle = fg; ctx.fillRect(x * S, y * S + 8, S, S); } }));
    ctx.fillStyle = muted; dots.forEach(k => { const [x, y] = k.split(',').map(Number); ctx.fillRect(x! * S + 14, y! * S + 22, 4, 4); });
    ctx.font = '24px sans-serif'; ctx.fillText('😋', p.x * S + 3, p.y * S + 34); ctx.fillText('👻', g.x * S + 3, g.y * S + 34); void accent;
  } };
}
function doodle(): Game {
  let x = 160, y = 300, v = -400, plats = Array.from({ length: 8 }, (_, i) => ({ x: rand(0, W - 60), y: H - i * 55 })), dead = false, pts = 0;
  return { score: () => Math.floor(pts), over: () => dead, step: ({ ctx, input, dt, fg, accent }) => {
    if (input.left) x -= 240 * dt; if (input.right) x += 240 * dt; x = (x + W) % W;
    v += 800 * dt; y += v * dt;
    if (v > 0) plats.forEach(p => { if (x > p.x - 8 && x < p.x + 68 && y > p.y - 14 && y < p.y + 4) v = -460; });
    if (y < 180) { const d = 180 - y; y = 180; pts += d / 10; plats.forEach(p => p.y += d); }
    plats = plats.filter(p => p.y < H); while (plats.length < 8) plats.push({ x: rand(0, W - 60), y: Math.min(...plats.map(p => p.y)) - rand(45, 70) });
    if (y > H) dead = true;
    ctx.fillStyle = fg; plats.forEach(p => ctx.fillRect(p.x, p.y, 60, 8)); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x, y - 10, 10, 0, 7); ctx.fill();
  } };
}
function rhythm(): Game {
  let notes: { lane: number; y: number }[] = [], t = 0, miss = 0, pts = 0, flash = -1;
  return { score: () => pts, over: () => miss >= 5, step: ({ ctx, input, dt, fg, accent, muted }) => {
    t += dt; if (t > 0.6) { t = 0; notes.push({ lane: Math.floor(rand(0, 3)), y: 0 }); }
    notes.forEach(n => n.y += (180 + pts) * dt);
    const lane = input.left ? 0 : input.down || input.up || input.tap ? 1 : input.right ? 2 : -1;
    if (lane >= 0) { flash = lane; const hit = notes.find(n => n.lane === lane && Math.abs(n.y - (H - 50)) < 40);
      if (hit) { notes = notes.filter(n => n !== hit); pts += 10; } else miss++; }
    notes = notes.filter(n => { if (n.y > H) { miss++; return false; } return true; });
    for (let i = 0; i < 3; i++) { ctx.fillStyle = flash === i ? accent : muted; ctx.fillRect(i * 107 + 10, H - 60, 87, 20); }
    flash = -1; ctx.fillStyle = fg; notes.forEach(n => ctx.fillRect(n.lane * 107 + 20, n.y, 67, 16));
    ctx.fillText(`Misses ${miss}/5`, 10, 20);
  } };
}
function crossy(): Game {
  const L = 40; let row = 0, col = 4, best = 0, dead = false, t = 0;
  const lanes = new Map<number, { speed: number; cars: number[] }>();
  const lane = (r: number) => { if (!lanes.has(r)) lanes.set(r, r % 3 === 0 ? { speed: 0, cars: [] } : { speed: rand(60, 140) * (r % 2 ? 1 : -1), cars: [rand(0, W), rand(0, W)] }); return lanes.get(r)!; };
  return { score: () => best, over: () => dead, step: ({ ctx, input, dt, fg, accent, muted }) => {
    t += dt; if (t > 0.12) { if (input.up) { row++; t = 0; } else if (input.down && row > 0) { row--; t = 0; } else if (input.left && col > 0) { col--; t = 0; } else if (input.right && col < 7) { col++; t = 0; } }
    best = Math.max(best, row);
    for (let i = -1; i < 10; i++) { const r = row - 2 + i; if (r < 0) continue; const ln = lane(r); const y = H - (i + 1) * L;
      ln.cars = ln.cars.map(c => (c + ln.speed * dt + W + 60) % (W + 60) - 30);
      ctx.fillStyle = ln.speed ? muted : 'transparent'; ctx.fillRect(0, y, W, L - 2); ctx.fillStyle = fg; ln.cars.forEach(c => ctx.fillRect(c, y + 8, 50, L - 18));
      if (r === row && ln.cars.some(c => col * L + 30 > c && col * L + 10 < c + 50)) dead = true; }
    ctx.fillStyle = accent; ctx.font = '26px sans-serif'; ctx.fillText('🐔', col * L + 6, H - 3 * L + 30);
  } };
}
function dash(): Game {
  const G = H - 60; let y = 0, v = 0, obs: { x: number; w: number; h: number }[] = [], t = 0, next = 1, dist = 0, dead = false;
  return { score: () => Math.floor(dist / 10), over: () => dead, step: ({ ctx, input, dt, fg, accent, muted }) => {
    const speed = 170 + dist / 25;
    if ((input.tap || input.up) && y === 0) v = 430;
    v -= 1300 * dt; y = Math.max(0, y + v * dt); if (y === 0 && v < 0) v = 0;
    dist += speed * dt; t += dt;
    if (t > next) { t = 0; next = rand(0.8, 1.6) * (170 / speed) + 0.35; obs.push({ x: W, w: rand(14, 26), h: rand(22, 46) }); }
    obs.forEach(o => { o.x -= speed * dt; if (o.x < 62 && o.x + o.w > 42 && y < o.h - 4) dead = true; });
    obs = obs.filter(o => o.x > -40);
    ctx.fillStyle = muted; ctx.fillRect(0, G, W, 3);
    ctx.fillStyle = fg; obs.forEach(o => ctx.fillRect(o.x, G - o.h, o.w, o.h));
    ctx.fillStyle = accent; ctx.fillRect(42, G - 20 - y, 20, 20);
  } };
}
function pins(): Game {
  const TAU = Math.PI * 2, cx = W / 2, cy = 150, R = 46, L = 62;
  let rot = 0, dir = 1, stuck: number[] = [0, 2.1, 4.2], fly = -1, dead = false, pts = 0;
  return { score: () => pts, over: () => dead, step: ({ ctx, input, dt, fg, accent }) => {
    rot += (1.4 + pts * 0.06) * dir * dt;
    if (input.tap && fly < 0) fly = H - 30;
    if (fly >= 0) { fly -= 700 * dt;
      if (fly <= cy + R + L) { const a = ((Math.PI / 2 - rot) % TAU + TAU) % TAU;
        if (stuck.some(s => { const d = Math.abs(s - a) % TAU; return Math.min(d, TAU - d) < 0.2; })) dead = true;
        else { stuck.push(a); pts++; if (pts % 5 === 0) dir = -dir; }
        fly = -1; } }
    ctx.strokeStyle = fg; ctx.fillStyle = fg; ctx.lineWidth = 3;
    stuck.forEach(s => { const a = s + rot, ex = cx + Math.cos(a) * (R + L), ey = cy + Math.sin(a) * (R + L);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, ey, 7, 0, 7); ctx.fill(); });
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    const py = fly >= 0 ? fly : H - 30;
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, py - L); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, py, 7, 0, 7); ctx.fill();
  } };
}
function catcher(): Game {
  let px = 130, items: { x: number; y: number; bad: boolean }[] = [], t = 0, lives = 3, pts = 0;
  return { score: () => pts, over: () => lives <= 0, step: ({ ctx, input, dt, fg }) => {
    if (input.left) px -= 320 * dt; if (input.right) px += 320 * dt; px = Math.max(0, Math.min(W - 60, px));
    t += dt; if (t > Math.max(0.35, 0.9 - pts * 0.004)) { t = 0; items.push({ x: rand(14, W - 14), y: -10, bad: Math.random() < 0.22 }); }
    items = items.filter(i => { i.y += (150 + pts * 1.5) * dt;
      if (i.y > H - 36 && i.y < H - 10 && i.x > px - 8 && i.x < px + 68) { if (i.bad) lives = 0; else pts += 10; return false; }
      if (i.y > H + 10) { if (!i.bad) lives--; return false; }
      return true; });
    ctx.font = '22px sans-serif'; items.forEach(i => ctx.fillText(i.bad ? '💣' : '⭐', i.x - 11, i.y + 8));
    ctx.fillStyle = fg; ctx.fillRect(px, H - 22, 60, 10); ctx.fillRect(px, H - 34, 6, 14); ctx.fillRect(px + 54, H - 34, 6, 14);
    ctx.font = '14px sans-serif'; ctx.fillText('❤️'.repeat(Math.max(0, lives)), 8, 20);
  } };
}
const MAKERS: Record<string, () => Game> = { snake, flappy, breaker, stack, maze, doodle, rhythm, crossy, dash, pins, catch: catcher };
const HELP: Record<string, string> = { snake: 'Arrows or buttons to steer', flappy: 'Tap or press Space to flap', breaker: 'Left/right to move the paddle', stack: 'Tap to drop the block', maze: 'Arrows to eat all dots, avoid the ghost', doodle: 'Left/right to steer your jumps', rhythm: 'Hit the lane when the note reaches the bar', crossy: 'Up to hop forward, dodge the cars', dash: 'Tap or press Space to jump', pins: 'Tap to throw a pin. Don’t hit another pin', catch: 'Catch stars, dodge bombs' };

export function ArcadeGame({ gameId, onFinish }: { gameId: string } & GameProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const held = useRef<Input>({ left: false, right: false, up: false, down: false, tap: false });
  const pulse = useRef<Partial<Input>>({});
  const [score, setScore] = useState(0); const [running, setRunning] = useState(false); const [done, setDone] = useState(false);
  const finishRef = useRef(onFinish); finishRef.current = onFinish;
  useEffect(() => {
    if (!running) return; const canvas = ref.current; const ctx = canvas?.getContext('2d'); if (!canvas || !ctx) return;
    const css = getComputedStyle(canvas); const fg = css.getPropertyValue('--primary') ? css.color : '#333';
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--chart-2').trim() || '#7a5'; const muted = 'rgba(127,127,127,.25)';
    const game = MAKERS[gameId]!(); let last = performance.now(), raf = 0;
    const key = (e: KeyboardEvent, v: boolean) => { const m: Record<string, keyof Input> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'tap' }; const k = m[e.key]; if (k) { e.preventDefault(); held.current[k] = v; if (v) pulse.current[k] = true; } };
    const kd = (e: KeyboardEvent) => key(e, true), ku = (e: KeyboardEvent) => key(e, false);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const tapOnce = ['flappy', 'stack', 'rhythm', 'crossy', 'maze', 'snake', 'dash', 'pins'].includes(gameId);
    const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; ctx.clearRect(0, 0, W, H); ctx.font = '14px sans-serif';
      const p = pulse.current; const h = held.current;
      const input: Input = tapOnce ? { left: !!p.left, right: !!p.right, up: !!p.up, down: !!p.down, tap: !!p.tap } : { ...h, tap: !!p.tap };
      if (gameId === 'snake' || gameId === 'maze' || gameId === 'crossy') Object.assign(input, { left: input.left || (gameId !== 'crossy' && h.left), right: input.right || (gameId !== 'crossy' && h.right), up: input.up || (gameId !== 'crossy' && h.up), down: input.down || (gameId !== 'crossy' && h.down) });
      pulse.current = {}; game.step({ ctx, input, dt, fg, accent, muted }); setScore(game.score());
      if (game.over()) { setRunning(false); setDone(true); finishRef.current(game.score()); return; }
      raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [running, gameId]);
  const press = (k: keyof Input) => ({ onPointerDown: () => { held.current[k] = true; pulse.current[k] = true; }, onPointerUp: () => { held.current[k] = false; }, onPointerLeave: () => { held.current[k] = false; } });
  return <div className="space-y-2.5">
    <div className="flex justify-between text-xs font-bold sm:text-sm"><span>Score {score}</span><span className="text-muted-foreground">{HELP[gameId]}</span></div>
    <canvas ref={ref} width={W} height={H} onPointerDown={() => { pulse.current.tap = true; }} className="mx-auto block aspect-[4/5] max-h-[44dvh] w-auto max-w-[300px] touch-none rounded-2xl border bg-card text-primary sm:max-h-none sm:w-full sm:max-w-[320px]" aria-label="Game board" />
    {!running && <Button className="w-full" onClick={() => { setDone(false); setScore(0); setRunning(true); }}>{done ? 'Game over · Play again' : 'Start'}</Button>}
    {running && <div className="mx-auto grid max-w-[216px] grid-cols-3 gap-1.5">
      <span /><Button variant="outline" size="sm" className="h-9" aria-label="Up" {...press('up')}>▲</Button><span />
      <Button variant="outline" size="sm" className="h-9" aria-label="Left" {...press('left')}>◀</Button><Button variant="outline" size="sm" className="h-9" aria-label="Action" {...press('tap')}>●</Button><Button variant="outline" size="sm" className="h-9" aria-label="Right" {...press('right')}>▶</Button>
      <span /><Button variant="outline" size="sm" className="h-9" aria-label="Down" {...press('down')}>▼</Button><span />
    </div>}
  </div>;
}
