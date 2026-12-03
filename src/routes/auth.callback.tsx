import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/head';
export const Route = createFileRoute('/auth/callback')({ head: () => pageHead('Confirm account','Confirm your email and return to SnapLoop.'), component: Callback });
function Callback() {
 const navigate=useNavigate(); const [error,setError]=useState('');
 useEffect(()=>{ void (async()=>{const code=new URLSearchParams(window.location.search).get('code'); if(code){const r=await supabase.auth.exchangeCodeForSession(code); if(r.error){setError(r.error.message);return;}} const {data}=await supabase.auth.getSession(); if(data.session){const recovery=window.location.hash.includes('type=recovery'); await navigate({to:recovery?'/reset-password':'/feed'});}else setError('This link has expired. Please request a new email.');})(); },[navigate]);
 return <div className="p-8 text-center">{error||'Confirming your account…'}</div>;
}
