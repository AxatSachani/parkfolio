import 'server-only';
import IORedis from 'ioredis';
import { Queue } from 'bullmq';
const globalQueue=globalThis as unknown as {domainDeploymentQueue?:Queue};
export function getDeploymentQueue():Queue{
  if(!process.env.REDIS_URL)throw new Error('REDIS_URL is not configured.');
  if(!globalQueue.domainDeploymentQueue){
    const connection=new IORedis(process.env.REDIS_URL,{maxRetriesPerRequest:null,enableReadyCheck:true});
    globalQueue.domainDeploymentQueue=new Queue('domain-deployments',{connection,defaultJobOptions:{attempts:3,backoff:{type:'exponential',delay:5000},removeOnComplete:{count:100},removeOnFail:{count:500}}});
  }
  return globalQueue.domainDeploymentQueue;
}
