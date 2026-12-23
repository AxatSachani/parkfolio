import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getDeploymentQueue } from '@/lib/deployment-queue';
export const runtime='nodejs';
const bodySchema=z.object({domainId:z.string().min(1).max(80)});
export async function POST(request:NextRequest){
  const parsed=bodySchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'A valid domainId is required.'},{status:400});
  if(!process.env.DASHBOARD_USER||!process.env.DASHBOARD_PASSWORD)return NextResponse.json({error:'Configure dashboard authentication before enabling publishing.'},{status:503});
  if(!process.env.CLOUDFLARE_ACCOUNT_ID||!process.env.CLOUDFLARE_API_TOKEN)return NextResponse.json({error:'Cloudflare Pages credentials are not configured.'},{status:503});
  if(!process.env.TRACKING_API_URL||!process.env.TRACKING_HASH_SECRET||!process.env.REDIS_URL)return NextResponse.json({error:'Configure tracking endpoint, hash secret, and Redis before publishing.'},{status:503});
  const domain=await prisma.domain.findUnique({where:{id:parsed.data.domainId},select:{id:true}});if(!domain)return NextResponse.json({error:'Domain not found.'},{status:404});
  const latestRevision=await prisma.domainRevision.findFirst({where:{domainId:domain.id},orderBy:{version:'desc'},select:{version:true}});
  if(!latestRevision)return NextResponse.json({error:'Save domain content before publishing.'},{status:409});
  const version=latestRevision.version;
  const deployment=await prisma.deployment.create({data:{domainId:domain.id,status:'QUEUED',revision:version}});
  try{const queue=getDeploymentQueue();await queue.add('publish-domain',{deploymentId:deployment.id,domainId:domain.id,revision:version},{jobId:deployment.id});return NextResponse.json({deploymentId:deployment.id,status:'QUEUED',revision:version},{status:202});}
  catch(error){await prisma.deployment.update({where:{id:deployment.id},data:{status:'FAILED',errorMessage:'The deployment queue is unavailable.',finishedAt:new Date()}});console.error('deployment.enqueue.failed',error);return NextResponse.json({error:'The deployment queue is unavailable.'},{status:503});}
}
