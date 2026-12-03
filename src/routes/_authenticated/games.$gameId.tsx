import { createFileRoute } from '@tanstack/react-router';
import { GameScreen } from '@/components/app/GameScreen';
import { pageHead } from '@/lib/head';
export const Route=createFileRoute('/_authenticated/games/$gameId')({head:()=>pageHead('Play','Play SnapLoop mini-games and track your best scores.'),component:()=>{const {gameId}=Route.useParams();return <GameScreen gameId={gameId}/>;}});
