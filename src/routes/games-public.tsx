import { createFileRoute } from '@tanstack/react-router';
import { GamesScreen } from '@/components/app/GamesScreen';
import { pageHead } from '@/lib/head';
export const Route=createFileRoute('/games-public')({head:()=>pageHead('Mini-games','Browse 30+ cozy mini-games on SnapLoop.'),component:()=> <div className="mx-auto max-w-xl"><GamesScreen guest/></div>});
