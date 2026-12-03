import { createFileRoute } from '@tanstack/react-router';
import { NotificationsScreen } from '@/components/app/NotificationsScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/notifications')({ head: () => pageHead('Notifications', 'SnapLoop notifications — your snaps, friends and comfort zone.'), component: NotificationsScreen });
