import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from './AppShell';
import { GAMES } from '@/games/catalog';
import { PuzzleGame } from '@/games/PuzzleGame';
import { QuickGame } from '@/games/QuickGame';
import { ArcadeGame } from '@/games/ArcadeGame';
import { useSaveScore } from '@/lib/social';
import { toast } from 'sonner';
const ARCADE=['snake','flappy','breaker','stack','maze','doodle','rhythm','crossy'];
const QUICK=['trivia','bubble','color','reaction','mole','math'];
export function GameScreen({gameId,guest=false}:{gameId:string;guest?:boolean}){const game=GAMES.find(g=>g.id===gameId);const [attempt,setAttempt]=useState(0);const [result,setResult]=useState<number|null>(null);const save=useSaveScore();if(!game)return <p className="p-8">Game not found.</p>;function finish(score:number){setResult(score);if(!guest)save.mutate({gameId,score},{onError:()=>toast.error('Score could not be saved. Try again.')});}return <><PageHeader title={game.name} left={<Button asChild size="icon" variant="ghost"><Link to={guest?'/games-public':'/games'} aria-label="Back to games"><ArrowLeft/></Link></Button>} right={<Button size="icon" variant="ghost" aria-label="Restart game" onClick={()=>{setAttempt(attempt+1);setResult(null);}}><RotateCcw/></Button>}/><div className="px-4 pb-4"><p className="mb-2.5 text-center text-xs text-muted-foreground sm:text-sm">{game.emoji} {game.category}</p><div key={attempt}>{ARCADE.includes(gameId)?<ArcadeGame gameId={game.id} onFinish={finish}/>:QUICK.includes(gameId)?<QuickGame gameId={game.id} onFinish={finish}/>:<PuzzleGame gameId={game.id} onFinish={finish}/>}</div>{result!==null&&<div role="status" className="mt-5 space-y-3 text-center"><p className="flex items-center justify-center gap-2 text-lg font-bold"><Trophy/>Score: {result}</p><Button onClick={()=>{setAttempt(attempt+1);setResult(null);}}><RotateCcw/>Play again</Button>{guest&&<p className="text-sm"><Link to="/auth" className="underline">Sign in</Link> to save your best scores.</p>}</div>}</div></>}
