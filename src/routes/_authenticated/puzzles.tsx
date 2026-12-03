import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route=createFileRoute('/_authenticated/puzzles')({beforeLoad:()=>{throw redirect({to:'/games'});}});
