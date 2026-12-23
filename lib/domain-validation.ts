import { z } from 'zod';

export const hostnameSchema = z.string().trim().toLowerCase().max(253).regex(/^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i);
const sectionSchema = z.object({id:z.string().min(1).max(80),kind:z.enum(['hero','text','features','faq','contact']),enabled:z.boolean(),eyebrow:z.string().max(100),title:z.string().max(180),body:z.string().max(3000),buttonLabel:z.string().max(50)});
const footerSchema = z.object({notice:z.string().max(500),copyright:z.string().max(200),showAskingPrice:z.boolean(),links:z.array(z.object({label:z.string().max(40),url:z.string().max(300).refine(value=>value===''||/^(https:\/\/|mailto:)/i.test(value),'Only https:// and mailto: footer links are allowed.')})).max(8)});
export const siteContentSchema = z.object({seoTitle:z.string().max(180),seoDescription:z.string().max(320),socialTitle:z.string().max(180),socialDescription:z.string().max(320),sections:z.array(sectionSchema).min(1).max(12),footer:footerSchema,customSchema:z.string().max(12000)});
export const domainCreateSchema = z.object({name:hostnameSchema,theme:z.enum(['luxe','launch','editorial','prism','mono','botanical']),price:z.number().nonnegative().max(100_000_000),niche:z.string().max(120),contactEmail:z.string().max(254).email().or(z.literal('')),keywords:z.array(z.string().trim().min(1).max(80)).max(30),content:siteContentSchema,customSchema:z.string().max(12000).optional()});
export const domainUpdateSchema = domainCreateSchema.omit({name:true});
export function parseCustomSchema(raw:string):Record<string,unknown>|null {
  if(!raw.trim())return null;
  const value:unknown=JSON.parse(raw);
  if(typeof value!=='object'||value===null||Array.isArray(value))throw new Error('Schema must be a JSON-LD object.');
  const record=value as Record<string,unknown>;
  if(typeof record['@type']!=='string'||!record['@type'].trim())throw new Error('Schema JSON-LD must include a string @type.');
  if(record['@context']!=='https://schema.org')throw new Error('Schema JSON-LD @context must be https://schema.org.');
  return record;
}
