import { Button } from '@/components/ui/button';
import { useMe } from '@/hooks/use-me';

import { ProfileScreen } from './ProfileScreen';

export function MeScreen() {
	const me = useMe();

	if (me.data) return <ProfileScreen username={me.data.username} />;
	if (me.isLoading) return <p className="p-8">Loading your profile…</p>;

	return (
		<div className="p-8 text-center">
			<p className="mb-4">Could not load your profile.</p>
			<p className="mb-5 text-sm text-muted-foreground">
				{me.error instanceof Error
					? me.error.message
					: 'Supabase is unavailable or the profiles table is missing.'}
			</p>
			<Button onClick={() => void me.refetch()}>Try again</Button>
		</div>
	);
}
