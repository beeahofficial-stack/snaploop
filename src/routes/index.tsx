import { createFileRoute, Navigate } from '@tanstack/react-router';
import { pageHead } from '@/lib/head';
import { AuthScreen } from '@/components/app/AuthScreen';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/')({ head: () => pageHead('SnapLoop', 'Share snaps, follow friends and play 25 mini-games in your comfort zone.'), component: Index });
function Index() {
  const { data } = useQuery({ queryKey: ['session'], queryFn: async () => (await supabase.auth.getSession()).data.session });
  return data ? <Navigate to="/feed" /> : <AuthScreen />;
}
