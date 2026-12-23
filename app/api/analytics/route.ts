import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
export const runtime='nodejs';
export async function GET(request:NextRequest){
  const days=Math.min(90,Math.max(1,Number(request.nextUrl.searchParams.get('days')??30)||30));
  const since=new Date();since.setUTCHours(0,0,0,0);since.setUTCDate(since.getUTCDate()-days+1);
  try{
    const [domains,metrics,visitors,inquiries,countries,sources,devices,pages]=await Promise.all([
      prisma.domain.findMany({select:{id:true,hostname:true}}),
      prisma.dailyMetric.groupBy({by:['domainId','day'],where:{day:{gte:since}},_sum:{pageViews:true},orderBy:{day:'asc'}}),
      prisma.dailyVisitor.groupBy({by:['domainId','day'],where:{day:{gte:since}},_count:{_all:true}}),
      prisma.inquiry.groupBy({by:['domainId'],where:{createdAt:{gte:since}},_count:{_all:true}}),
      prisma.dailyMetric.groupBy({by:['country'],where:{day:{gte:since}},_sum:{pageViews:true},orderBy:{_sum:{pageViews:'desc'}},take:10}),
      prisma.dailyMetric.groupBy({by:['source'],where:{day:{gte:since}},_sum:{pageViews:true},orderBy:{_sum:{pageViews:'desc'}},take:10}),
      prisma.dailyMetric.groupBy({by:['device'],where:{day:{gte:since}},_sum:{pageViews:true},orderBy:{_sum:{pageViews:'desc'}},take:10}),
      prisma.dailyMetric.groupBy({by:['domainId','pagePath'],where:{day:{gte:since}},_sum:{pageViews:true},orderBy:{_sum:{pageViews:'desc'}},take:50}),
    ]);
    const domainNames=new Map(domains.map(domain=>[domain.id,domain.hostname]));
    return NextResponse.json({days,totalViews:metrics.reduce((n,row)=>n+(row._sum.pageViews??0),0),totalVisitors:visitors.reduce((n,row)=>n+row._count._all,0),totalInquiries:inquiries.reduce((n,row)=>n+row._count._all,0),domains:domains.map(domain=>({id:domain.id,name:domain.hostname,pageViews:metrics.filter(row=>row.domainId===domain.id).reduce((n,row)=>n+(row._sum.pageViews??0),0),uniqueVisitors:visitors.filter(row=>row.domainId===domain.id).reduce((n,row)=>n+row._count._all,0),inquiries:inquiries.find(row=>row.domainId===domain.id)?._count._all??0})),daily:metrics.map(row=>({day:row.day.toISOString().slice(0,10),domainId:row.domainId,domain:domainNames.get(row.domainId)??'Unknown',pageViews:row._sum.pageViews??0})),countries:countries.map(row=>({name:row.country,count:row._sum.pageViews??0})),sources:sources.map(row=>({name:row.source,count:row._sum.pageViews??0})),devices:devices.map(row=>({name:row.device,count:row._sum.pageViews??0})),pages:pages.map(row=>({domain:domainNames.get(row.domainId)??'Unknown',path:row.pagePath,count:row._sum.pageViews??0}))});
  }catch(error){console.error('analytics.query.failed',error);return NextResponse.json({error:'Analytics database is unavailable.'},{status:503});}
}
