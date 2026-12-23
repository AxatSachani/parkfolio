import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';
import { createDomain, toDomainRecord } from '@/lib/domain-repository';
import { domainCreateSchema } from '@/lib/domain-validation';
export const runtime='nodejs';
export async function GET(){
  try{const rows=await prisma.domain.findMany({orderBy:{updatedAt:'desc'}});return NextResponse.json({domains:await Promise.all(rows.map(toDomainRecord))});}
  catch(error){console.error('domains.list.failed',error);return NextResponse.json({error:'Database is unavailable. Start PostgreSQL and apply migrations.'},{status:503});}
}
export async function POST(request:NextRequest){
  const parsed=domainCreateSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:'Invalid domain content.',details:parsed.error.flatten()},{status:400});
  try{return NextResponse.json({domain:await createDomain(parsed.data)},{status:201});}
  catch(error){
    if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002')return NextResponse.json({error:'This domain is already in your portfolio.'},{status:409});
    if(error instanceof SyntaxError||error instanceof Error&&/Schema JSON-LD|Schema must/.test(error.message))return NextResponse.json({error:error.message},{status:400});
    console.error('domains.create.failed',error);return NextResponse.json({error:'Could not save this domain.'},{status:500});
  }
}
