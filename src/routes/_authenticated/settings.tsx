import { createFileRoute } from '@tanstack/react-router';
import { SettingsScreen } from '@/components/app/SettingsScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/_authenticated/settings')({ head: () => pageHead('Settings', 'SnapLoop settings — your snaps, friends and comfort zone.'), component: SettingsScreen });
