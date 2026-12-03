import { createFileRoute } from '@tanstack/react-router';
import { FeedScreen } from '@/components/app/FeedScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/feed')({ head: () => pageHead('Feed', 'SnapLoop feed — your snaps, friends and comfort zone.'), component: FeedScreen });
