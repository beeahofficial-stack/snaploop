import { createFileRoute } from '@tanstack/react-router';
import { ProfileScreen } from '@/components/app/ProfileScreen';
import { pageHead } from '@/lib/head';
export const Route=createFileRoute('/_authenticated/profile/$username')({head:()=>pageHead('Profile','Snaps, achievements and comfort zones on SnapLoop.'),component:()=>{const {username}=Route.useParams();return <ProfileScreen username={username}/>;}});
