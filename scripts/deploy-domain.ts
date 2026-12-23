import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prisma } from '../lib/db';
import { toDomainRecord } from '../lib/domain-repository';
import { domainUpdateSchema, parseCustomSchema } from '../lib/domain-validation';
import { renderListingSite } from '../lib/site-html';
const run=promisify(execFile);
const cfBase='https://api.cloudflare.com/client/v4';
async function cloudflare(pathname:string,token:string,init?:RequestInit){return fetch(`${cfBase}${pathname}`,{...init,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...init?.headers}})}
export async function deployDomain(domainId:string,deploymentId:string,revision:number):Promise<void>{
  const [domain,token,accountId,trackingUrl]=[await prisma.domain.findUnique({where:{id:domainId}}),process.env.CLOUDFLARE_API_TOKEN,process.env.CLOUDFLARE_ACCOUNT_ID,process.env.TRACKING_API_URL];
  if(!domain)throw new Error('Domain no longer exists.');
  if(!token||!accountId||!trackingUrl||!process.env.TRACKING_HASH_SECRET)throw new Error('Cloudflare or analytics environment is incomplete.');
  const savedRevision=await prisma.domainRevision.findUnique({where:{domainId_version:{domainId,version:revision}}});
  if(!savedRevision)throw new Error(`Saved revision ${revision} no longer exists.`);
  await prisma.deployment.update({where:{id:deploymentId},data:{status:'BUILDING'}});
  const dir=await mkdtemp(path.join(tmpdir(),'parkfolio-'));
  try{
    const current=await toDomainRecord(domain);
    const parsedSnapshot=domainUpdateSchema.safeParse(savedRevision.snapshot);
    if(!parsedSnapshot.success)throw new Error(`Saved revision ${revision} has invalid content.`);
    const snapshot=parsedSnapshot.data;
    const hero=snapshot.content.sections.find(section=>section.kind==='hero');
    const record={...current,theme:snapshot.theme as typeof current.theme,price:snapshot.price,niche:snapshot.niche,contactEmail:snapshot.contactEmail,keywords:snapshot.keywords,content:snapshot.content,headline:hero?.title??'',description:snapshot.content.seoDescription,version:revision};
    const schemaMarkup=parseCustomSchema(snapshot.content.customSchema);const projectPath=`/accounts/${accountId}/pages/projects/${domain.pagesProject}`;
    const project=await cloudflare(projectPath,token);
    if(project.status===404){const created=await cloudflare(`/accounts/${accountId}/pages/projects`,token,{method:'POST',body:JSON.stringify({name:domain.pagesProject,production_branch:'main'})});if(!created.ok)throw new Error(`Cloudflare could not create the Pages project (${created.status}).`)}
    else if(!project.ok)throw new Error(`Cloudflare could not verify the Pages project (${project.status}).`);
    const siteDir=path.join(dir,'site');await mkdir(siteDir,{recursive:true});const origin=`https://${domain.hostname}`;
    await writeFile(path.join(siteDir,'index.html'),renderListingSite(record,{endpoint:trackingUrl,siteKey:domain.siteKey},schemaMarkup));
    await writeFile(path.join(siteDir,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
    await writeFile(path.join(siteDir,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>`);
    const wrangler=path.resolve(process.cwd(),'node_modules/.bin/wrangler');
    const result=await run(wrangler,['pages','deploy',siteDir,'--project-name',domain.pagesProject,'--branch','main','--commit-dirty=true','--commit-message',`Publish ${domain.hostname} v${record.version??1}`],{env:{...process.env,CLOUDFLARE_ACCOUNT_ID:accountId,CLOUDFLARE_API_TOKEN:token},timeout:180_000,maxBuffer:1024*1024});
    const pagesUrl=result.stdout.match(/https:\/\/[a-z0-9-]+\.pages\.dev/i)?.[0]??`https://${domain.pagesProject}.pages.dev`;
    const attached=await cloudflare(`${projectPath}/domains`,token,{method:'POST',body:JSON.stringify({name:domain.hostname})});
    const attachResult=await attached.json().catch(()=>null) as {errors?:{message:string}[]}|null;
    if(!attached.ok&&!JSON.stringify(attachResult).toLowerCase().includes('already'))throw new Error(attachResult?.errors?.[0]?.message??`Cloudflare deployed the assets but rejected custom-domain attachment (${attached.status}).`);
    await prisma.$transaction([
      prisma.domain.update({where:{id:domainId},data:{status:'LIVE',pagesUrl,publishedAt:new Date()}}),
      prisma.deployment.update({where:{id:deploymentId},data:{status:'LIVE',pagesUrl,finishedAt:new Date(),errorMessage:null}}),
    ]);
  }catch(error){
    const message=error instanceof Error?error.message:'Unknown Cloudflare deployment error.';
    await prisma.deployment.update({where:{id:deploymentId},data:{status:'FAILED',errorMessage:message.slice(0,1000),finishedAt:new Date()}}).catch(dbError=>console.error('deployment.failure.persist.failed',dbError));
    console.error('domain.deploy.failed',{domainId,deploymentId,message});throw error;
  }finally{await rm(dir,{recursive:true,force:true});}
}
