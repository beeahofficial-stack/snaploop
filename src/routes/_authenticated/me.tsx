import { createFileRoute } from '@tanstack/react-router';
import { MeScreen } from '@/components/app/MeScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/me')({ head: () => pageHead('Me', 'SnapLoop me — your snaps, friends and comfort zone.'), component: MeScreen });
