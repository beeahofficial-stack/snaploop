import { createFileRoute } from '@tanstack/react-router';
import { CreateScreen } from '@/components/app/CreateScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/create')({ head: () => pageHead('Create', 'SnapLoop create — your snaps, friends and comfort zone.'), component: CreateScreen });
