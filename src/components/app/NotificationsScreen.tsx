import { Link } from '@tanstack/react-router';
import { Bell, CheckCheck } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { PageHeader } from './AppShell';
import { UserAvatar } from './UserAvatar';
import { useNotifications } from '@/lib/social';
import { useMe } from '@/hooks/use-me';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
export function NotificationsScreen(){const q=useNotifications();const me=useMe();const qc=useQueryClient();const rows=q.data?.filter(n=>!me.data||me.data.style_prefs[n.type==='like'?'notifyLikes':n.type==='comment'?'notifyComments':'notifyFollows']);return <><PageHeader title="Notifications" right={<Button aria-label="Mark all read" variant="ghost" size="icon" onClick={async()=>{if(me.data){await supabase.from('notifications').update({read:true}).eq('recipient_id',me.data.id);await qc.invalidateQueries({queryKey:['notifications']});}}}><CheckCheck/></Button>}/><div className="px-5">{rows?.map(n=><Link key={n.id} to="/profile/$username" params={{username:n.actor?.username??'user'}} className={`flex gap-3 border-b border-border/20 py-5 ${!n.read?'bg-secondary/30':''}`}><UserAvatar src={n.actor?.avatar_url} name={n.actor?.username}/><div><p className="text-sm"><strong>{n.actor?.username}</strong> {n.type==='like'?'liked your snap':n.type==='comment'?'commented on your snap':'started following you'}.</p><p className="mt-1 text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.created_at),{addSuffix:true})}</p></div></Link>)}{rows?.length===0&&<div className="py-20 text-center"><Bell className="mx-auto mb-4 size-10 text-primary"/><p className="font-semibold">All caught up</p><p className="mt-2 text-sm text-muted-foreground">Your friends’ activity will appear here.</p></div>}</div></>}
