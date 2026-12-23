import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { dailyHash } from '@/lib/domain-repository';
import { redis } from '@/lib/redis';
export const runtime='nodejs';
const inputSchema=z.object({siteKey:z.string().min(32).max(128),event:z.enum(['pageview','inquiry']),visitorId:z.string().uuid(),path:z.string().startsWith('/').max(200),referrer:z.string().max(500).optional(),buyerName:z.string().max(120).optional(),email:z.string().email().max(254).optional(),message:z.string().max(3000).optional()});
function constantTimeMatch(expected:string,provided:string):boolean{const a=Buffer.from(expected),b=Buffer.from(provided);return a.length===b.length&&timingSafeEqual(a,b);}
function sourceFrom(referrer:string|undefined,ownHost:string):string{
  if(!referrer)return 'Direct';
  try{const url=new URL(referrer);if(url.hostname.toLowerCase()===ownHost)return 'Direct';if(/google\.|bing\.|yahoo\.|duckduckgo\.|baidu\./i.test(url.hostname))return 'Organic search';if(/facebook\.|instagram\.|linkedin\.|reddit\.|tiktok\.|x\.com|twitter\./i.test(url.hostname))return 'Social';return 'Referral';}catch{return 'Direct';}
}
function deviceFrom(ua:string):string{return /tablet|ipad/i.test(ua)?'Tablet':/mobile|iphone|android/i.test(ua)?'Mobile':ua?'Desktop':'Unknown';}
function countryFrom(value:string|null):string{return value&&/^[A-Z]{2}$/.test(value)?value:'Unknown';}
function corsHeaders(origin:string){return {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store'};}
const MAX_BODY_BYTES=16_384;
export async function POST(request:NextRequest){
  const origin=request.headers.get('origin');
  if(!origin)return NextResponse.json({error:'Origin is required.'},{status:403});
  let originHost:string;try{const url=new URL(origin);if(url.protocol!=='https:')throw new Error();originHost=url.hostname.toLowerCase();}catch{return NextResponse.json({error:'Invalid site origin.'},{status:403});}
  if(Number(request.headers.get('content-length')??0)>MAX_BODY_BYTES)return NextResponse.json({error:'Event is too large.'},{status:413,headers:corsHeaders(origin)});
  const raw=await request.text().catch(()=>'');
  if(raw.length>MAX_BODY_BYTES)return NextResponse.json({error:'Event is too large.'},{status:413,headers:corsHeaders(origin)});
  const parsed=inputSchema.safeParse((()=>{try{return JSON.parse(raw) as unknown}catch{return null}})());
  if(!parsed.success)return NextResponse.json({error:'Invalid tracking event.'},{status:400,headers:corsHeaders(origin)});
  const payload=parsed.data;
  try{
    if(!process.env.TRACKING_HASH_SECRET)return NextResponse.json({error:'Tracking is not configured.'},{status:503,headers:corsHeaders(origin)});
    const domain=await prisma.domain.findUnique({where:{siteKey:payload.siteKey},select:{id:true,hostname:true,siteKey:true,pagesUrl:true,publishedAt:true}});
    // A published site keeps collecting after its content is edited (status goes back to DRAFT until the
    // next publish), so buyers' inquiries aren't lost in between.
    if(!domain||!domain.publishedAt||!constantTimeMatch(domain.siteKey,payload.siteKey))return NextResponse.json({error:'Unknown site.'},{status:403,headers:corsHeaders(origin)});
    const allowedHosts=new Set([domain.hostname,...(domain.pagesUrl?[new URL(domain.pagesUrl).hostname]:[])]);
    if(!allowedHosts.has(originHost))return NextResponse.json({error:'Origin is not registered for this site.'},{status:403,headers:corsHeaders(origin)});
    if(!redis)return NextResponse.json({error:'Analytics rate limiting is unavailable.'},{status:503,headers:corsHeaders(origin)});
    const ip=request.headers.get('cf-connecting-ip')??request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown';
    const ipDigest=createHmac('sha256',process.env.TRACKING_HASH_SECRET??'').update(ip).digest('hex');
    if(redis.status==='wait')await redis.connect();
    const windowKey=`rate:site:${domain.id}:${ipDigest}`;const count=await redis.incr(windowKey);if(count===1)await redis.expire(windowKey,60);
    if(count>60)return NextResponse.json({error:'Rate limit exceeded.'},{status:429,headers:{...corsHeaders(origin),'Retry-After':'60'}});
    const today=new Date();today.setUTCHours(0,0,0,0);const day=today.toISOString().slice(0,10);
    if(payload.event==='inquiry'){
      if(!payload.email||!payload.message)return NextResponse.json({error:'Email and message are required.'},{status:400,headers:corsHeaders(origin)});
      const inquiryWindow=`rate:inquiry:${domain.id}:${ipDigest}`;const inquiryCount=await redis.incr(inquiryWindow);if(inquiryCount===1)await redis.expire(inquiryWindow,3600);
      if(inquiryCount>4)return NextResponse.json({error:'Please wait before sending another inquiry.'},{status:429,headers:{...corsHeaders(origin),'Retry-After':'3600'}});
      await prisma.inquiry.create({data:{domainId:domain.id,buyerName:payload.buyerName??'',email:payload.email,message:payload.message}});
      return NextResponse.json({ok:true},{headers:corsHeaders(origin)});
    }
    const visitorHash=dailyHash(payload.visitorId,domain.id,day);
    const ua=request.headers.get('user-agent')??'';
    if(/bot|crawler|spider|preview|headless/i.test(ua))return new NextResponse(null,{status:204,headers:corsHeaders(origin)});
    const country=countryFrom(request.headers.get('cf-ipcountry'));
    const source=sourceFrom(payload.referrer,domain.hostname);
    const device=deviceFrom(ua);
    await prisma.$transaction([
      prisma.dailyVisitor.upsert({where:{domainId_day_visitorHash:{domainId:domain.id,day:today,visitorHash}},create:{domainId:domain.id,day:today,visitorHash},update:{}}),
      prisma.dailyMetric.upsert({where:{domainId_day_country_source_device_pagePath:{domainId:domain.id,day:today,country,source,device,pagePath:payload.path}},create:{domainId:domain.id,day:today,country,source,device,pagePath:payload.path,pageViews:1},update:{pageViews:{increment:1}}}),
    ]);
    return NextResponse.json({ok:true},{headers:corsHeaders(origin)});
  }catch(error){console.error('tracking.collect.failed',error);return NextResponse.json({error:'Analytics service is unavailable.'},{status:503,headers:corsHeaders(origin)});}
}
