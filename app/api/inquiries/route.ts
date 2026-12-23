import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
export const runtime='nodejs';
export async function GET(request:NextRequest){
  const status=request.nextUrl.searchParams.get('status');
  const inquiries=await prisma.inquiry.findMany({where:status&&['NEW','REPLIED','ARCHIVED'].includes(status)?{status:status as 'NEW'|'REPLIED'|'ARCHIVED'}:{},include:{domain:{select:{hostname:true,askingPrice:true}}},orderBy:{createdAt:'desc'},take:200});
  return NextResponse.json({inquiries:inquiries.map(item=>({id:item.id,domain:item.domain.hostname,askingPrice:Number(item.domain.askingPrice),buyerName:item.buyerName,email:item.email,message:item.message,status:item.status,createdAt:item.createdAt.toISOString()}))});
}
export async function PATCH(request:NextRequest){
  const body=await request.json().catch(()=>null) as {id?:unknown;status?:unknown}|null;
  if(typeof body?.id!=='string'||!['NEW','REPLIED','ARCHIVED'].includes(String(body.status)))return NextResponse.json({error:'A valid inquiry id and status are required.'},{status:400});
  const result=await prisma.inquiry.updateMany({where:{id:body.id},data:{status:body.status as 'NEW'|'REPLIED'|'ARCHIVED'}});
  if(!result.count)return NextResponse.json({error:'Inquiry not found.'},{status:404});
  return NextResponse.json({updated:true});
}
