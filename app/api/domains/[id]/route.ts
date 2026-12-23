import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';
import { toDomainRecord, updateDomain } from '@/lib/domain-repository';
import { domainUpdateSchema } from '@/lib/domain-validation';
export const runtime='nodejs';
type Context={params:Promise<{id:string}>};
export async function GET(_request:NextRequest,{params}:Context){
  const {id}=await params;const row=await prisma.domain.findUnique({where:{id}});
  if(!row)return NextResponse.json({error:'Domain not found.'},{status:404});
  return NextResponse.json({domain:await toDomainRecord(row)});
}
export async function PUT(request:NextRequest,{params}:Context){
  const {id}=await params;const parsed=domainUpdateSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:'Invalid domain content.',details:parsed.error.flatten()},{status:400});
  try{return NextResponse.json({domain:await updateDomain(id,parsed.data)});}
  catch(error){
    if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2025')return NextResponse.json({error:'Domain not found.'},{status:404});
    if(error instanceof SyntaxError||error instanceof Error&&/Schema JSON-LD|Schema must/.test(error.message))return NextResponse.json({error:error.message},{status:400});
    console.error('domains.update.failed',{id,error});return NextResponse.json({error:'Could not save this domain.'},{status:500});
  }
}
