import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { domainUpdateSchema } from '@/lib/domain-validation';
import { toDomainRecord, updateDomain } from '@/lib/domain-repository';
export const runtime='nodejs';
type Context={params:Promise<{id:string}>};
export async function GET(request:NextRequest,{params}:Context){
  const {id}=await params;const version=Number(request.nextUrl.searchParams.get('version'));
  const domain=await prisma.domain.findUnique({where:{id},select:{id:true}});if(!domain)return NextResponse.json({error:'Domain not found.'},{status:404});
  if(Number.isInteger(version)&&version>0){const row=await prisma.domainRevision.findUnique({where:{domainId_version:{domainId:id,version}}});if(!row)return NextResponse.json({error:'Revision not found.'},{status:404});return NextResponse.json({revision:{id:row.id,version:row.version,note:row.note,createdAt:row.createdAt.toISOString(),snapshot:row.snapshot}})}
  const revisions=await prisma.domainRevision.findMany({where:{domainId:id},orderBy:{version:'desc'},select:{id:true,version:true,note:true,createdAt:true}});
  return NextResponse.json({revisions});
}
export async function POST(request:NextRequest,{params}:Context){
  const {id}=await params;const body=await request.json().catch(()=>null) as {version?:unknown}|null;
  if(!Number.isInteger(body?.version)||Number(body?.version)<1)return NextResponse.json({error:'A valid revision number is required.'},{status:400});
  const revision=await prisma.domainRevision.findUnique({where:{domainId_version:{domainId:id,version:Number(body?.version)}}});
  if(!revision)return NextResponse.json({error:'Revision not found.'},{status:404});
  const parsed=domainUpdateSchema.safeParse(revision.snapshot);if(!parsed.success)return NextResponse.json({error:'Saved revision has invalid content.'},{status:422});
  try{const restored=await updateDomain(id,parsed.data,`Restored version ${revision.version}`);return NextResponse.json({domain:restored});}
  catch(error){console.error('revision.restore.failed',{id,version:revision.version,error});return NextResponse.json({error:'Could not restore revision.'},{status:500});}
}
