import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route=createFileRoute('/_authenticated/explore')({beforeLoad:()=>{throw redirect({to:'/search'});}});
