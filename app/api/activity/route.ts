import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
export const runtime='nodejs';
export async function GET(){
  try{
    const [inquiries,deployments,unreadCount]=await Promise.all([
      prisma.inquiry.findMany({include:{domain:{select:{hostname:true}}},orderBy:{createdAt:'desc'},take:5}),
      prisma.deployment.findMany({include:{domain:{select:{hostname:true}}},orderBy:{startedAt:'desc'},take:5}),
      prisma.inquiry.count({where:{status:'NEW'}}),
    ]);
    const activity=[...inquiries.map(item=>({id:`inquiry-${item.id}`,domain:item.domain.hostname,kind:'inquiry' as const,label:'New buyer inquiry',detail:item.email,at:item.createdAt.toISOString()})),...deployments.map(item=>({id:`deployment-${item.id}`,domain:item.domain.hostname,kind:'deployment' as const,label:item.status==='LIVE'?'Site deployed':item.status==='FAILED'?'Deployment failed':'Deployment queued',detail:`Version ${item.revision}`,at:(item.finishedAt??item.startedAt).toISOString()}))].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,8);
    return NextResponse.json({activity,unreadCount});
  }catch(error){console.error('activity.query.failed',error);return NextResponse.json({activity:[]});}
}
