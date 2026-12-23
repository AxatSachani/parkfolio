import { createHash, createHmac, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db';
import { DomainRecord, SiteContent } from '@/lib/model';
import { parseCustomSchema } from '@/lib/domain-validation';
import { Prisma } from '@/generated/prisma/client';

export function pagesProjectName(hostname:string):string {
  const prefix=(process.env.CLOUDFLARE_PAGES_PROJECT_PREFIX||'domain').toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'').slice(0,12)||'domain';
  const slug=hostname.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,38);
  const hash=createHash('sha256').update(hostname).digest('hex').slice(0,10);
  return `${prefix}-${slug}-${hash}`.slice(0,63).replace(/-$/,'');
}
export async function toDomainRecord(row:Prisma.DomainGetPayload<Record<string,never>>):Promise<DomainRecord>{
  const [metrics,visitors,inquiries,latestRevision]=await Promise.all([
    prisma.dailyMetric.aggregate({where:{domainId:row.id,day:{gte:new Date(Date.now()-30*86400000)}},_sum:{pageViews:true}}),
    prisma.dailyVisitor.count({where:{domainId:row.id,day:{gte:new Date(Date.now()-30*86400000)}}}),
    prisma.inquiry.count({where:{domainId:row.id,createdAt:{gte:new Date(Date.now()-30*86400000)}}}),
    prisma.domainRevision.aggregate({where:{domainId:row.id},_max:{version:true}}),
  ]);
  const content=row.content as unknown as SiteContent;
  const hero=content.sections.find(section=>section.kind==='hero');
  return {id:row.id,name:row.hostname,status:row.status==='LIVE'?'Live':row.status==='DRAFT'?'Draft':'Needs setup',theme:row.theme as DomainRecord['theme'],price:Number(row.askingPrice),visitors30d:visitors,inquiries,addedAt:row.createdAt.toISOString().slice(0,10),niche:row.category,headline:hero?.title??'',description:content.seoDescription,keywords:row.keywords,contactEmail:row.contactEmail,content,siteKey:row.siteKey,deploymentUrl:row.pagesUrl??undefined,publishedAt:row.publishedAt?.toISOString(),version:latestRevision._max.version??0};
}
export async function createDomain(input:{name:string;theme:string;price:number;niche:string;contactEmail:string;keywords:string[];content:SiteContent;customSchema?:string}){
  const schemaMarkup=parseCustomSchema(input.customSchema??input.content.customSchema);
  const {customSchema:_schema,...snapshot}=input;const snapshotJson=JSON.parse(JSON.stringify(snapshot)) as Prisma.InputJsonValue;
  const domain=await prisma.$transaction(async tx=>{
    const created=await tx.domain.create({data:{hostname:input.name,theme:input.theme,askingPrice:input.price,category:input.niche,contactEmail:input.contactEmail,keywords:input.keywords,content:input.content as unknown as Prisma.InputJsonValue,schemaMarkup:schemaMarkup?schemaMarkup as Prisma.InputJsonValue:Prisma.DbNull,siteKey:randomBytes(24).toString('base64url'),pagesProject:pagesProjectName(input.name)}});
    await tx.domainRevision.create({data:{domainId:created.id,version:1,snapshot:snapshotJson,note:'Initial site content'}});
    return created;
  });
  return toDomainRecord(domain);
}
export async function updateDomain(id:string,input:{theme:string;price:number;niche:string;contactEmail:string;keywords:string[];content:SiteContent;customSchema?:string},note='Content updated'){
  const schemaMarkup=parseCustomSchema(input.customSchema??input.content.customSchema);
  const {customSchema:_schema,...snapshot}=input;const snapshotJson=JSON.parse(JSON.stringify(snapshot)) as Prisma.InputJsonValue;
  const domain=await prisma.$transaction(async tx=>{
    const existing=await tx.domain.findUniqueOrThrow({where:{id}});
    const version=(await tx.domainRevision.aggregate({where:{domainId:id},_max:{version:true}}))._max.version??0;
    const updated=await tx.domain.update({where:{id},data:{theme:input.theme,askingPrice:input.price,category:input.niche,contactEmail:input.contactEmail,keywords:input.keywords,content:input.content as unknown as Prisma.InputJsonValue,schemaMarkup:schemaMarkup?schemaMarkup as Prisma.InputJsonValue:Prisma.DbNull,status:'DRAFT'}});
    await tx.domainRevision.create({data:{domainId:id,version:version+1,snapshot:snapshotJson,note}});
    return updated;
  });
  return toDomainRecord(domain);
}
export function dailyHash(value:string,domainId:string,day:string):string {
  const secret=process.env.TRACKING_HASH_SECRET;
  if(!secret)throw new Error('TRACKING_HASH_SECRET is not configured.');
  return createHmac('sha256', secret).update(`${domainId}:${day}:${value}`).digest('hex');
}
