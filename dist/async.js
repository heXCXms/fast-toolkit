export const sleep=(ms)=>
new Promise((resolve)=>setTimeout(resolve,Math.max(0,ms)));
export function timeout(promise,ms,message=`Timed out after ${ms}ms`){
let timer;
return Promise.race([
Promise.resolve(promise),
new Promise((_,reject)=>{
timer=setTimeout(()=>reject(new Error(message)),Math.max(0,ms));
}),
]).finally(()=>clearTimeout(timer));
}
export async function retry(
fn,
{attempts=3,delay=200,backoff=2,onRetry}={}
){
let lastError;
for(let attempt=1;attempt<=Math.max(1,attempts);attempt++){
try{
return await fn(attempt);
}catch(err){
lastError=err;
if(attempt>=attempts)break;
const waitMs=delay*backoff**(attempt-1);
if(onRetry)onRetry(err,attempt,waitMs);
if(waitMs>0)await sleep(waitMs);
}
}
throw lastError;
}
export async function pMap(
items,
mapper,
{concurrency=5}={}
){
const list=Array.from(items||[]);
const results=new Array(list.length);
const limit=Math.max(1,Math.min(Math.trunc(concurrency),list.length||1));
let index=0;
async function worker(){
while(index<list.length){
const current=index++;
results[current]=await mapper(list[current],current,list);
}
}
await Promise.all(Array.from({length:limit},worker));
return results;
}
export function debounceAsync(
fn,
wait=200
){
let timer=null;
let pending=[];
return function(...args){
return new Promise((resolve,reject)=>{
if(timer)clearTimeout(timer);
pending.push({resolve,reject});
timer=setTimeout(async()=>{
const waiters=pending;
pending=[];
try{
const val=await fn.apply(this,args);
waiters.forEach((w)=>w.resolve(val));
}catch(err){
waiters.forEach((w)=>w.reject(err));
}
},wait);
});
};
}
export function throttleAsync(
fn,
wait=200
){
let lastRun=0;
let inFlight=null;
return async function(...args){
const now=Date.now();
if(inFlight&&now-lastRun<wait)return inFlight;
lastRun=now;
inFlight=Promise.resolve().then(()=>fn.apply(this,args));
try{
return await inFlight;
}finally{
setTimeout(()=>{
inFlight=null;
},wait);
}
};
}
export async function tryCatch(
fnOrPromise,
...args
){
try{
const res=typeof fnOrPromise==='function'?await fnOrPromise(...args):await fnOrPromise;
return[null,res];
}catch(err){
return[err instanceof Error?err:new Error(String(err)),undefined];
}
}
