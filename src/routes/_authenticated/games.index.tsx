import { createFileRoute } from '@tanstack/react-router';
import { GamesScreen } from '@/components/app/GamesScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/games/')({ head: () => pageHead('Games', 'SnapLoop games — your snaps, friends and comfort zone.'), component: GamesScreen });
