import { createFileRoute } from '@tanstack/react-router';
import { SearchScreen } from '@/components/app/SearchScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/search')({ head: () => pageHead('Search', 'SnapLoop search — your snaps, friends and comfort zone.'), component: SearchScreen });
