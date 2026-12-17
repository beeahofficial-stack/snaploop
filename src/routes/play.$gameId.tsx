import { createFileRoute } from '@tanstack/react-router';
import { GameScreen } from '@/components/app/GameScreen';
import { pageHead } from '@/lib/head';
export const Route=createFileRoute('/play/$gameId')({head:()=>pageHead('Play mini-games','Play 30+ mini-games on SnapLoop.'),component:()=>{const {gameId}=Route.useParams();return <div className="mx-auto max-w-xl"><GameScreen gameId={gameId} guest/></div>;}});
