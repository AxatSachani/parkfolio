import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;const deployment=await prisma.deployment.findUnique({where:{id},include:{domain:{select:{hostname:true}}}});
  if(!deployment)return NextResponse.json({error:'Deployment not found.'},{status:404});
  return NextResponse.json({deployment:{id:deployment.id,domain:deployment.domain.hostname,status:deployment.status,revision:deployment.revision,pagesUrl:deployment.pagesUrl,error:deployment.errorMessage,startedAt:deployment.startedAt.toISOString(),finishedAt:deployment.finishedAt?.toISOString()??null}});
}
