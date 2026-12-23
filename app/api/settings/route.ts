import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { redis } from '@/lib/redis';
export const runtime='nodejs';
export async function GET(){
  const [database,cache]=await Promise.all([
    prisma.$queryRaw`SELECT 1`.then(()=>true).catch(()=>false),
    redis?(async()=>{try{if(redis.status==='wait')await redis.connect();return await redis.ping()==='PONG'}catch{return false}})():Promise.resolve(false),
  ]);
  return NextResponse.json({database,redis:cache,cloudflare:Boolean(process.env.CLOUDFLARE_ACCOUNT_ID&&process.env.CLOUDFLARE_API_TOKEN),tracking:Boolean(process.env.TRACKING_API_URL&&process.env.TRACKING_HASH_SECRET),basicAuth:Boolean(process.env.DASHBOARD_USER&&process.env.DASHBOARD_PASSWORD),ownerName:(process.env.DASHBOARD_OWNER_NAME??'').trim().slice(0,80)});
}
