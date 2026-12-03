import { createFileRoute } from '@tanstack/react-router';
import { AuthScreen } from '@/components/app/AuthScreen';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/auth/')({ head: () => pageHead('Sign in', 'Sign in or create your SnapLoop account.'), component: AuthScreen });
