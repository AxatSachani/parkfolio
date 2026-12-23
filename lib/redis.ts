import 'server-only';
import Redis from 'ioredis';
const globalForRedis=globalThis as unknown as {redis?:Redis};
const url=process.env.REDIS_URL;
export const redis=url?(globalForRedis.redis??new Redis(url,{lazyConnect:true,maxRetriesPerRequest:1,enableReadyCheck:true})):null;
if(redis&&process.env.NODE_ENV!=='production')globalForRedis.redis=redis;
