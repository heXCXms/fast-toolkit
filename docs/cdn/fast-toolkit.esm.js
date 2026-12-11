const UNSAFE_KEYS=new Set(['__proto__','constructor','prototype']);
const isSafeKey=(key)=>!UNSAFE_KEYS.has(String(key));
const getTag=(v)=>Object.prototype.toString.call(v);
const isObjectLike=(v)=>v!==null&&typeof v==='object';
const isLength=(v)=>
typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
const isArrayLike=(v)=>
v!=null&&typeof v!=='function'&&isLength((v).length);
const isPlainObject=(v)=>{
if(!isObjectLike(v)||getTag(v)!=='[object Object]')return false;
const proto=Object.getPrototypeOf(v);
return proto===null||proto===Object.prototype;
};
const PATH_RE=/[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
function toPath(path){
if(Array.isArray(path))return path.map((k)=>(typeof k==='symbol'?k:String(k)));
if(path==null)return[];
if(typeof path==='symbol')return[path];
const str=String(path);
if(!str)return[];
const res=[];
if(str.charCodeAt(0)===46)res.push('');
str.replace(PATH_RE,(match,num,quote,sub)=>{
res.push(quote?sub.replace(/\\(\\)?/g,'$1'):num!==undefined?num:match);
return match;
});
return res;
}
function baseGet(obj,path,defaultValue){
if(obj==null)return defaultValue;
if(typeof path==='string'&&!path.includes('.')&&!path.includes('[')){
if(!isSafeKey(path))return defaultValue;
const v=(obj)[path];
return v===undefined?defaultValue:v;
}
const keys=Array.isArray(path)?path:toPath(path);
let cur=obj;
for(let i=0;i<keys.length;i++){
if(cur==null)return defaultValue;
const key=keys[i];
if(!isSafeKey(key))return defaultValue;
cur=cur[key];
}
return cur===undefined?defaultValue:cur;
}
function baseSet(
obj,
path,
value,
customizer
){
if(!isObjectLike(obj)&&typeof obj!=='function')return obj;
const keys=toPath(path);
let cur=obj;
for(let i=0;i<keys.length;i++){
const key=keys[i];
if(!isSafeKey(key))return obj;
let nextVal=value;
if(i!==keys.length-1){
const existing=cur[key];
let nested=customizer?customizer(existing,key,cur):undefined;
if(nested===undefined){
if(isObjectLike(existing)||typeof existing==='function'){
nested=existing;
}else{
const nextKey=keys[i+1];
nested=/^(?:0|[1-9]\d*)$/.test(String(nextKey))?[]:{};
}
}
nextVal=nested;
}
cur[key]=nextVal;
cur=cur[key];
}
return obj;
}
function baseIsEqual(
a,
b,
customizer,
seen
){
if(customizer){
const res=customizer(a,b);
if(res!==undefined)return Boolean(res);
}
if(Object.is(a,b))return true;
if(!isObjectLike(a)||!isObjectLike(b))return false;
const tagA=getTag(a);
const tagB=getTag(b);
if(tagA!==tagB)return false;
if(tagA==='[object Date]')return Object.is((a).getTime(),(b).getTime());
if(tagA==='[object RegExp]'){
return(a).source===(b).source&&(a).flags===(b).flags;
}
seen=seen||new WeakMap();
if(seen.get(a)===b)return true;
seen.set(a,b);
if(Array.isArray(a)&&Array.isArray(b)){
if(a.length!==b.length)return false;
for(let i=0;i<a.length;i++){
if(!baseIsEqual(a[i],b[i],customizer,seen))return false;
}
return true;
}
if(a instanceof Map&&b instanceof Map){
if(a.size!==b.size)return false;
for(const[k,v]of a){
if(!b.has(k)||!baseIsEqual(v,b.get(k),customizer,seen))return false;
}
return true;
}
if(a instanceof Set&&b instanceof Set){
if(a.size!==b.size)return false;
for(const v of a){
if(b.has(v))continue;
let found=false;
for(const bv of b){
if(baseIsEqual(v,bv,customizer,seen)){
found=true;
break;
}
}
if(!found)return false;
}
return true;
}
if(ArrayBuffer.isView(a)&&ArrayBuffer.isView(b)){
if(a.byteLength!==b.byteLength)return false;
const va=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const vb=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
for(let i=0;i<va.length;i++)if(va[i]!==vb[i])return false;
return true;
}
const keysA=Object.keys(a);
const keysB=Object.keys(b);
if(keysA.length!==keysB.length)return false;
for(let i=0;i<keysA.length;i++){
const k=keysA[i];
if(!Object.prototype.hasOwnProperty.call(b,k))return false;
if(!baseIsEqual(a[k],b[k],customizer,seen))return false;
}
return true;
}
function baseIsMatch(
obj,
src,
customizer
){
if(obj===src)return true;
if(src==null||!isObjectLike(src))return baseIsEqual(obj,src,customizer);
if(obj==null)return false;
const keys=Object.keys(src);
for(let i=0;i<keys.length;i++){
const k=keys[i];
if(!isSafeKey(k))continue;
const sv=src[k];
const ov=(obj)[k];
if(customizer){
const custom=customizer(ov,sv,k,obj,src);
if(custom!==undefined){
if(!custom)return false;
continue;
}
}
if(isObjectLike(sv)){
if(!baseIsMatch(ov,sv,customizer))return false;
}else if(!Object.is(ov,sv)||!(k in Object(obj))){
return false;
}
}
return true;
}
function toIteratee(iter){
if(iter==null)return(v)=>v;
if(typeof iter==='function')return iter;
if(typeof iter==='string'||typeof iter==='number'||typeof iter==='symbol'){
const simple=typeof iter!=='string'||(!iter.includes('.')&&!iter.includes('['));
if(simple){
return isSafeKey(iter)?(obj)=>(obj==null?undefined:obj[iter]):()=>undefined;
}
const path=toPath(iter);
return(obj)=>baseGet(obj,path);
}
if(Array.isArray(iter)){
const[path,val]=iter;
return(obj)=>baseIsEqual(baseGet(obj,path),val);
}
if(isObjectLike(iter)){
return(obj)=>baseIsMatch(obj,iter);
}
return(v)=>v;
}
function baseCloneDeep(value,customizer,seen){
if(customizer){
const custom=customizer(value);
if(custom!==undefined)return custom;
}
if(!isObjectLike(value))return value;
const tag=getTag(value);
if(tag==='[object Date]')return new Date((value).getTime());
if(tag==='[object RegExp]'){
const re=value;
return new RegExp(re.source,re.flags);
}
if(tag==='[object ArrayBuffer]')return(value).slice(0);
if(ArrayBuffer.isView(value)){
if(tag==='[object DataView]'){
const dv=value;
return new DataView(dv.buffer.slice(dv.byteOffset,dv.byteOffset+dv.byteLength));
}
const Ctor=(value).constructor;
return new Ctor(value);
}
seen=seen||new WeakMap();
if(seen.has(value))return seen.get(value);
if(Array.isArray(value)){
const out=new Array(value.length);
seen.set(value,out);
for(let i=0;i<value.length;i++){
out[i]=baseCloneDeep(value[i],customizer,seen);
}
return out;
}
if(value instanceof Map){
const out=new Map();
seen.set(value,out);
for(const[k,v]of value)out.set(baseCloneDeep(k,customizer,seen),baseCloneDeep(v,customizer,seen));
return out;
}
if(value instanceof Set){
const out=new Set();
seen.set(value,out);
for(const v of value)out.add(baseCloneDeep(v,customizer,seen));
return out;
}
const proto=Object.getPrototypeOf(value);
const out=proto===null?Object.create(null):{};
seen.set(value,out);
const keys=Object.keys(value);
for(let i=0;i<keys.length;i++){
const k=keys[i];
if(!isSafeKey(k))continue;
out[k]=baseCloneDeep(value[k],customizer,seen);
}
return out;
}
const castArray=(...args)=>
args.length===0?[]:Array.isArray(args[0])?args[0]:[args[0]];
function clone(value){
if(!isObjectLike(value))return value;
if(Array.isArray(value))return value.slice();
if(value instanceof Date)return new Date(value.getTime());
if(value instanceof RegExp)return new RegExp(value.source,value.flags);
if(value instanceof Map)return new Map(value);
if(value instanceof Set)return new Set(value);
return{...value};
}
const cloneWith=(value,customizer)=>{
if(!customizer)return clone(value);
const res=customizer(value);
return res!==undefined?(res):clone(value);
};
const cloneDeep=(value)=>baseCloneDeep(value);
const cloneDeepWith=(value,customizer)=>baseCloneDeep(value,customizer);
const conformsTo=(obj,source)=>{
if(!isObjectLike(source))return true;
if(!isObjectLike(obj))return false;
return Object.keys(source).every((k)=>typeof source[k]==='function'&&Boolean(source[k](obj[k])));
};
const eq=(a,b)=>Object.is(a,b)||(a===0&&b===0);
const gt=(a,b)=>a>b;
const gte=(a,b)=>a>=b;
const lt=(a,b)=>a<b;
const lte=(a,b)=>a<=b;
const isArguments=(v)=>getTag(v)==='[object Arguments]';
const isArray=Array.isArray;
const isArrayBuffer=(v)=>v instanceof ArrayBuffer;
const isArrayLikeObject=(v)=>isObjectLike(v)&&isArrayLike(v);
const isBoolean=(v)=>typeof v==='boolean'||getTag(v)==='[object Boolean]';
const isDate=(v)=>v instanceof Date||getTag(v)==='[object Date]';
const isElement=(v)=>isObjectLike(v)&&(v).nodeType===1&&!isPlainObject(v);
function isEmpty(v){
if(v==null)return true;
if(Array.isArray(v)||typeof v==='string'||isArguments(v))return(v).length===0;
if(v instanceof Map||v instanceof Set)return v.size===0;
if(isArrayLike(v)&&typeof(v).splice==='function')return(v).length===0;
if(isObjectLike(v))return Object.keys(v).length===0;
return true;
}
const isEqual=(a,b)=>baseIsEqual(a,b);
const isEqualWith=(a,b,customizer)=>
baseIsEqual(a,b,customizer);
const isError=(v)=>v instanceof Error||getTag(v)==='[object Error]';
const isFinite=(v)=>Number.isFinite(v);
const isFunction=(v)=>typeof v==='function';
const isInteger=(v)=>Number.isInteger(v);
const isMap=(v)=>v instanceof Map||getTag(v)==='[object Map]';
const isMatch=(obj,src)=>baseIsMatch(obj,src);
const isMatchWith=(
obj,
src,
customizer
)=>baseIsMatch(obj,src,customizer);
const isNaN=(v)=>typeof v==='number'&&Number.isNaN(v);
const isNative=(v)=>
typeof v==='function'&&/\[native code\]/.test(Function.prototype.toString.call(v));
const isNil=(v)=>v==null;
const isNull=(v)=>v===null;
const isNumber=(v)=>typeof v==='number'||getTag(v)==='[object Number]';
const isObject=(v)=>v!==null&&(typeof v==='object'||typeof v==='function');
const isRegExp=(v)=>v instanceof RegExp||getTag(v)==='[object RegExp]';
const isSafeInteger=(v)=>Number.isSafeInteger(v);
const isSet=(v)=>v instanceof Set||getTag(v)==='[object Set]';
const isString=(v)=>typeof v==='string'||getTag(v)==='[object String]';
const isSymbol=(v)=>typeof v==='symbol';
const isTypedArray=(v)=>ArrayBuffer.isView(v)&&!(v instanceof DataView);
const isUndefined=(v)=>v===undefined;
const isWeakMap=(v)=>v instanceof WeakMap;
const isWeakSet=(v)=>v instanceof WeakSet;
function toArray(v){
if(v==null)return[];
if(Array.isArray(v))return v.slice();
if(typeof v==='string')return Array.from(v);
if(typeof(v)[Symbol.iterator]==='function')return Array.from(v);
if(isArrayLike(v))return Array.prototype.slice.call(v);
if(isObjectLike(v))return Object.values(v);
return[];
}
function toNumber(v){
if(typeof v==='number')return v;
if(typeof v==='symbol')return NaN;
if(isObjectLike(v)){
const val=typeof(v).valueOf==='function'?(v).valueOf():v;
v=isObjectLike(val)?String(val):val;
}
if(typeof v!=='string')return v===0?(v):+(v);
const trimmed=v.trim();
if(/^0b[01]+$/i.test(trimmed))return parseInt(trimmed.slice(2),2);
if(/^0o[0-7]+$/i.test(trimmed))return parseInt(trimmed.slice(2),8);
if(/^[-+]0x[0-9a-f]+$/i.test(trimmed))return NaN;
return+trimmed;
}
function toFinite(v){
if(!v)return v===0?(v):0;
const num=toNumber(v);
if(num===Infinity||num===-Infinity)return(num<0?-1:1)*Number.MAX_VALUE;
return num===num?num:0;
}
function toInteger(v){
const num=toFinite(v);
const rem=num%1;
return num===num?(rem?num-rem:num):0;
}
const toLength=(v)=>{
if(!v)return 0;
const len=toInteger(v);
return len<0?0:Math.min(len,4294967295);
};
const toSafeInteger=(v)=>{
const num=toInteger(v);
if(num>Number.MAX_SAFE_INTEGER)return Number.MAX_SAFE_INTEGER;
if(num<Number.MIN_SAFE_INTEGER)return Number.MIN_SAFE_INTEGER;
return num;
};
function toPlainObject(v){
if(!isObjectLike(v))return{};
const out={};
for(const key in v)if(isSafeKey(key))out[key]=v[key];
return out;
}
function toString(v){
if(v==null)return'';
if(typeof v==='string')return v;
if(Array.isArray(v))return v.map((item)=>(item==null?'':toString(item))).join(',');
const res=String(v);
return res==='0'&&Object.is(v,-0)?'-0':res;
}
const isDefined=(v)=>v!==null&&v!==undefined;
const isNonEmpty=(v)=>{
if(typeof v==='string')return v.trim().length>0;
return!isEmpty(v);
};
function safeJsonParse(str,fallback=null){
if(typeof str!=='string')return fallback;
try{
return JSON.parse(str);
}catch{
return fallback;
}
}
function chunk(arr,size=1){
const len=Array.isArray(arr)?arr.length:0;
const step=Math.trunc(size);
if(!len||step<1)return[];
const out=new Array(Math.ceil(len/step));
for(let i=0,idx=0;i<len;i+=step)out[idx++]=arr.slice(i,i+step);
return out;
}
function compact(arr){
if(!Array.isArray(arr))return[];
const out=[];
for(let i=0;i<arr.length;i++)if(arr[i])out.push(arr[i]);
return out;
}
const concat=(arr,...values)=>
(Array.isArray(arr)?arr:arr==null?[]:[arr]).concat(...(values));
function difference(arr,...values){
if(!Array.isArray(arr)||!arr.length)return[];
const exclude=new Set();
for(let i=0;i<values.length;i++){
const v=values[i];
if(Array.isArray(v))for(let j=0;j<v.length;j++)exclude.add(v[j]);
}
const out=[];
for(let i=0;i<arr.length;i++)if(!exclude.has(arr[i]))out.push(arr[i]);
return out;
}
function differenceBy(arr,values,iter=(x)=>x){
if(!Array.isArray(arr))return[];
const fn=toIteratee(iter);
const exclude=new Set((Array.isArray(values)?values:[]).map(fn));
return arr.filter((item)=>!exclude.has(fn(item)));
}
function differenceWith(arr,values,comparator=baseIsEqual){
if(!Array.isArray(arr))return[];
const list=Array.isArray(values)?values:[];
return arr.filter((a)=>!list.some((b)=>comparator(a,b)));
}
const drop=(arr,n=1)=>(Array.isArray(arr)?arr.slice(Math.max(Math.trunc(n),0)):[]);
function dropRight(arr,n=1){
if(!Array.isArray(arr))return[];
const count=Math.max(Math.trunc(n),0);
return count>=arr.length?[]:arr.slice(0,arr.length-count);
}
function dropWhile(arr,pred){
if(!Array.isArray(arr))return[];
const fn=toIteratee(pred);
let i=0;
while(i<arr.length&&fn(arr[i],i,arr))i++;
return arr.slice(i);
}
function dropRightWhile(arr,pred){
if(!Array.isArray(arr))return[];
const fn=toIteratee(pred);
let i=arr.length-1;
while(i>=0&&fn(arr[i],i,arr))i--;
return arr.slice(0,i+1);
}
const fill=(arr,value,start=0,end)=>
Array.isArray(arr)?arr.fill(value,start,end):[];
function findIndex(arr,pred,fromIndex=0){
if(!Array.isArray(arr))return-1;
const fn=toIteratee(pred);
const start=fromIndex<0?Math.max(arr.length+fromIndex,0):fromIndex;
for(let i=start;i<arr.length;i++)if(fn(arr[i],i,arr))return i;
return-1;
}
function findLastIndex(arr,pred,fromIndex){
if(!Array.isArray(arr))return-1;
const fn=toIteratee(pred);
const start=
fromIndex===undefined
?arr.length-1
:fromIndex<0
?Math.max(arr.length+fromIndex,0)
:Math.min(fromIndex,arr.length-1);
for(let i=start;i>=0;i--)if(fn(arr[i],i,arr))return i;
return-1;
}
const head=(arr)=>(Array.isArray(arr)&&arr.length?arr[0]:undefined);
const first=head;
const flatten=(arr)=>(Array.isArray(arr)?(arr.flat(1)):[]);
const flattenDeep=(arr)=>(Array.isArray(arr)?arr.flat(Infinity):[]);
const flattenDepth=(arr,depth=1)=>
Array.isArray(arr)?arr.flat(depth):[];
function fromPairs(pairs){
const out={};
if(!Array.isArray(pairs))return out;
for(const pair of pairs){
if(Array.isArray(pair)&&pair.length>=1){
const key=String(pair[0]);
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype')out[key]=pair[1];
}
}
return out;
}
const indexOf=(arr,value,fromIndex=0)=>
Array.isArray(arr)?arr.indexOf(value,fromIndex):-1;
const initial=(arr)=>(Array.isArray(arr)&&arr.length>1?arr.slice(0,-1):[]);
function intersection(...arrays){
if(!arrays.length||!Array.isArray(arrays[0]))return[];
const sets=arrays.slice(1).map((a)=>new Set(Array.isArray(a)?a:[]));
return uniq(arrays[0]).filter((item)=>sets.every((s)=>s.has(item)));
}
function intersectionBy(arr,values,iter=(x)=>x){
if(!Array.isArray(arr)||!Array.isArray(values))return[];
const fn=toIteratee(iter);
const set=new Set(values.map(fn));
return uniqBy(arr,fn).filter((item)=>set.has(fn(item)));
}
function intersectionWith(
arr,
values,
comparator=baseIsEqual
){
if(!Array.isArray(arr)||!Array.isArray(values))return[];
return uniqWith(arr,comparator).filter((a)=>values.some((b)=>comparator(a,b)));
}
const join=(arr,sep=',')=>(Array.isArray(arr)?arr.join(sep):'');
const last=(arr)=>
Array.isArray(arr)&&arr.length?arr[arr.length-1]:undefined;
const lastIndexOf=(arr,value,fromIndex)=>
Array.isArray(arr)?(fromIndex===undefined?arr.lastIndexOf(value):arr.lastIndexOf(value,fromIndex)):-1;
const nth=(arr,n=0)=>(Array.isArray(arr)?arr.at(Math.trunc(n)):undefined);
function pull(arr,...values){
if(!Array.isArray(arr))return arr;
const set=new Set(values);
let write=0;
for(let i=0;i<arr.length;i++)if(!set.has(arr[i]))arr[write++]=arr[i];
arr.length=write;
return arr;
}
const pullAll=(arr,values=[])=>
pull(arr,...(Array.isArray(values)?values:[]));
function pullAt(arr,...indexes){
if(!Array.isArray(arr))return[];
const flat=indexes.flat().map(Number);
const pulled=flat.map((idx)=>arr[idx]);
const removeSet=new Set(flat);
let write=0;
for(let i=0;i<arr.length;i++)if(!removeSet.has(i))arr[write++]=arr[i];
arr.length=write;
return pulled;
}
function remove(arr,pred){
const removed=[];
if(!Array.isArray(arr))return removed;
const fn=toIteratee(pred);
let write=0;
for(let i=0;i<arr.length;i++){
if(fn(arr[i],i,arr))removed.push(arr[i]);
else arr[write++]=arr[i];
}
arr.length=write;
return removed;
}
const reverse=(arr)=>(Array.isArray(arr)?arr.reverse():arr);
const slice=(arr,start=0,end)=>
Array.isArray(arr)?arr.slice(start,end):[];
function sortedIndex(arr,value){
if(!Array.isArray(arr))return 0;
let low=0;
let high=arr.length;
while(low<high){
const mid=(low+high)>>>1;
if(arr[mid]<value)low=mid+1;
else high=mid;
}
return low;
}
function sortedUniq(arr){
if(!Array.isArray(arr)||!arr.length)return[];
const out=[arr[0]];
for(let i=1;i<arr.length;i++)if(!Object.is(arr[i],arr[i-1]))out.push(arr[i]);
return out;
}
const tail=(arr)=>(Array.isArray(arr)&&arr.length>1?arr.slice(1):[]);
const take=(arr,n=1)=>
Array.isArray(arr)?arr.slice(0,Math.max(Math.trunc(n),0)):[];
function takeRight(arr,n=1){
if(!Array.isArray(arr))return[];
const count=Math.max(Math.trunc(n),0);
return count===0?[]:arr.slice(-count);
}
function takeWhile(arr,pred){
if(!Array.isArray(arr))return[];
const fn=toIteratee(pred);
let i=0;
while(i<arr.length&&fn(arr[i],i,arr))i++;
return arr.slice(0,i);
}
function takeRightWhile(arr,pred){
if(!Array.isArray(arr))return[];
const fn=toIteratee(pred);
let i=arr.length-1;
while(i>=0&&fn(arr[i],i,arr))i--;
return arr.slice(i+1);
}
const uniq=(arr)=>(Array.isArray(arr)?Array.from(new Set(arr)):[]);
function uniqBy(arr,iter=(x)=>x){
if(!Array.isArray(arr))return[];
const fn=toIteratee(iter);
const seen=new Set();
const out=[];
for(let i=0;i<arr.length;i++){
const k=fn(arr[i],i,arr);
if(!seen.has(k)){
seen.add(k);
out.push(arr[i]);
}
}
return out;
}
function uniqWith(arr,comparator=baseIsEqual){
if(!Array.isArray(arr))return[];
const out=[];
for(const item of arr){
if(!out.some((existing)=>comparator(item,existing)))out.push(item);
}
return out;
}
const union=(...arrays)=>uniq(arrays.flat());
function unionBy(...args){
const lastArg=args[args.length-1];
const iter=typeof lastArg==='function'||typeof lastArg==='string'?(args.pop()):(x)=>x;
return uniqBy((args).flat(),iter);
}
function without(arr,...values){
if(!Array.isArray(arr))return[];
const exclude=new Set(values);
return arr.filter((v)=>!exclude.has(v));
}
function xor(...arrays){
const counts=new Map();
for(const arr of arrays){
if(!Array.isArray(arr))continue;
for(const item of uniq(arr))counts.set(item,(counts.get(item)||0)+1);
}
const out=[];
for(const[k,c]of counts)if(c===1)out.push(k);
return out;
}
function xorBy(...args){
const iter=args.pop();
const fn=toIteratee(iter);
const counts=new Map();
const values=new Map();
for(const arr of args){
if(!Array.isArray(arr))continue;
for(const item of uniqBy(arr,fn)){
const k=fn(item);
counts.set(k,(counts.get(k)||0)+1);
if(!values.has(k))values.set(k,item);
}
}
const out=[];
for(const[k,c]of counts)if(c===1)out.push(values.get(k));
return out;
}
function zip(...arrays){
const cols=arrays.length;
if(!cols)return[];
let maxLen=0;
for(let c=0;c<cols;c++){
if(Array.isArray(arrays[c])&&arrays[c].length>maxLen)maxLen=arrays[c].length;
}
const out=new Array(maxLen);
for(let i=0;i<maxLen;i++){
const row=new Array(cols);
for(let c=0;c<cols;c++)row[c]=Array.isArray(arrays[c])?arrays[c][i]:undefined;
out[i]=row;
}
return out;
}
const unzip=(arr)=>(Array.isArray(arr)&&arr.length?zip(...arr):[]);
function zipObject(props=[],values=[]){
const out={};
for(let i=0;i<props.length;i++){
const k=String(props[i]);
if(k!=='__proto__'&&k!=='constructor'&&k!=='prototype')out[k]=values[i];
}
return out;
}
function toggle(arr,item,by){
const list=Array.isArray(arr)?arr:[];
const fn=by?toIteratee(by):null;
const target=fn?fn(item):item;
const idx=list.findIndex((x)=>(fn?Object.is(fn(x),target):Object.is(x,target)));
return idx===-1?[...list,item]:[...list.slice(0,idx),...list.slice(idx+1)];
}
function move(arr,fromIndex,toIndex){
if(!Array.isArray(arr)||!arr.length)return[];
const out=arr.slice();
const from=fromIndex<0?Math.max(out.length+fromIndex,0):Math.min(fromIndex,out.length-1);
const to=toIndex<0?Math.max(out.length+toIndex,0):Math.min(toIndex,out.length-1);
const[item]=out.splice(from,1);
out.splice(to,0,item);
return out;
}
function insertAt(arr,index,...items){
const list=Array.isArray(arr)?arr:[];
const i=index<0?Math.max(list.length+index,0):Math.min(index,list.length);
return[...list.slice(0,i),...items,...list.slice(i)];
}
function removeAt(arr,index){
if(!Array.isArray(arr)||!arr.length)return[];
const i=index<0?arr.length+index:index;
if(i<0||i>=arr.length)return arr.slice();
return[...arr.slice(0,i),...arr.slice(i+1)];
}
function paginate(arr,page=1,pageSize=10){
const list=Array.isArray(arr)?arr:[];
const size=Math.max(1,Math.trunc(pageSize));
const total=list.length;
const totalPages=Math.max(1,Math.ceil(total/size));
const current=Math.min(Math.max(1,Math.trunc(page)),totalPages);
const start=(current-1)*size;
return{
items:list.slice(start,start+size),
page:current,
pageSize:size,
total,
totalPages,
hasNext:current<totalPages,
hasPrev:current>1,
};
}
function windowed(arr,size=2,step=1){
if(!Array.isArray(arr)||size<1||step<1||arr.length<size)return[];
const w=Math.trunc(size);
const s=Math.trunc(step);
const out=[];
for(let i=0;i<=arr.length-w;i+=s){
out.push(arr.slice(i,i+w));
}
return out;
}
function binarySearch(
sortedArr,
target,
compare=(a,b)=>(a<b?-1:a>b?1:0)
){
if(!Array.isArray(sortedArr)||!sortedArr.length)return-1;
let low=0;
let high=sortedArr.length-1;
while(low<=high){
const mid=(low+high)>>>1;
const cmp=compare(sortedArr[mid],target);
if(cmp===0)return mid;
if(cmp<0)low=mid+1;
else high=mid-1;
}
return-1;
}
function setUnion(...iterables){
const result=new Set();
for(let i=0;i<iterables.length;i++){
const itemSet=iterables[i];
if(!itemSet)continue;
const nativeUnion=(result).union;
if(itemSet instanceof Set&&typeof nativeUnion==='function'){
const merged=nativeUnion.call(result,itemSet);
result.clear();
for(const v of merged)result.add(v);
}else{
for(const v of itemSet)result.add(v);
}
}
return result;
}
function entriesOf(collection){
if(collection==null)return[];
if(Array.isArray(collection)||typeof collection==='string'||isArrayLike(collection)){
return Array.from(collection,(v,i)=>[i,v]);
}
if(collection instanceof Map||collection instanceof Set){
return Array.from(collection.entries());
}
return Object.entries(collection);
}
function forEach(collection,iter){
const fn=toIteratee(iter);
for(const[k,v]of entriesOf(collection)){
if(fn(v,k,collection)===false)break;
}
return collection;
}
const each=forEach;
function forEachRight(collection,iter){
const fn=toIteratee(iter);
const items=entriesOf(collection);
for(let i=items.length-1;i>=0;i--){
if(fn(items[i][1],items[i][0],collection)===false)break;
}
return collection;
}
const eachRight=forEachRight;
function map(
collection,
iter=(x)=>x
){
const fn=toIteratee(iter);
if(Array.isArray(collection))return collection.map((v,i)=>fn(v,i,collection));
return entriesOf(collection).map(([k,v])=>fn(v,k,collection));
}
function filter(collection,pred){
const fn=toIteratee(pred);
if(Array.isArray(collection))return collection.filter((v,i)=>fn(v,i,collection));
return entriesOf(collection).filter(([k,v])=>fn(v,k,collection)).map(([,v])=>v);
}
function reject(collection,pred){
const fn=toIteratee(pred);
return filter(collection,(v,k,c)=>!fn(v,k,c));
}
function find(
collection,
pred,
fromIndex=0
){
const fn=toIteratee(pred);
const items=entriesOf(collection);
const start=fromIndex<0?Math.max(items.length+fromIndex,0):fromIndex;
for(let i=start;i<items.length;i++){
const[k,v]=items[i];
if(fn(v,k,collection))return v;
}
return undefined;
}
function findLast(
collection,
pred,
fromIndex
){
const fn=toIteratee(pred);
const items=entriesOf(collection);
const start=
fromIndex===undefined
?items.length-1
:fromIndex<0
?Math.max(items.length+fromIndex,0)
:Math.min(fromIndex,items.length-1);
for(let i=start;i>=0;i--){
const[k,v]=items[i];
if(fn(v,k,collection))return v;
}
return undefined;
}
function every(collection,pred=Boolean){
const fn=toIteratee(pred);
for(const[k,v]of entriesOf(collection))if(!fn(v,k,collection))return false;
return true;
}
function some(collection,pred=Boolean){
const fn=toIteratee(pred);
for(const[k,v]of entriesOf(collection))if(fn(v,k,collection))return true;
return false;
}
function reduce(
collection,
iter,
accumulator
){
const items=entriesOf(collection);
const fn=toIteratee(iter);
let i=0;
let acc=accumulator;
if(arguments.length<3){
if(!items.length)return undefined;
acc=items[0][1];
i=1;
}
for(;i<items.length;i++)acc=fn(acc,items[i][1],items[i][0],collection);
return acc;
}
function reduceRight(
collection,
iter,
accumulator
){
const items=entriesOf(collection);
const fn=toIteratee(iter);
let i=items.length-1;
let acc=accumulator;
if(arguments.length<3){
if(!items.length)return undefined;
acc=items[i][1];
i--;
}
for(;i>=0;i--)acc=fn(acc,items[i][1],items[i][0],collection);
return acc;
}
function countBy(
collection,
iter=(x)=>x
){
const fn=toIteratee(iter);
const out={};
for(const[k,v]of entriesOf(collection)){
const key=String(fn(v,k,collection));
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype'){
out[key]=(out[key]||0)+1;
}
}
return out;
}
function groupBy(
collection,
iter=(x)=>x
){
const fn=toIteratee(iter);
const out={};
if(Array.isArray(collection)){
for(let i=0;i<collection.length;i++){
const v=collection[i];
const key=String(fn(v,i,collection));
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype'){
(out[key]||(out[key]=[])).push(v);
}
}
return out;
}
for(const[k,v]of entriesOf(collection)){
const key=String(fn(v,k,collection));
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype'){
(out[key]||(out[key]=[])).push(v);
}
}
return out;
}
function keyBy(
collection,
iter=(x)=>x
){
const fn=toIteratee(iter);
const out={};
if(Array.isArray(collection)){
for(let i=0;i<collection.length;i++){
const v=collection[i];
const key=String(fn(v,i,collection));
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype')out[key]=v;
}
return out;
}
for(const[k,v]of entriesOf(collection)){
const key=String(fn(v,k,collection));
if(key!=='__proto__'&&key!=='constructor'&&key!=='prototype')out[key]=v;
}
return out;
}
const indexBy=keyBy;
function groupMap(
collection,
iter=(x)=>x
){
const fn=toIteratee(iter);
const out=new Map();
for(const[k,v]of entriesOf(collection)){
const key=fn(v,k,collection);
let bucket=out.get(key);
if(!bucket){
bucket=[];
out.set(key,bucket);
}
bucket.push(v);
}
return out;
}
const flatMap=(
collection,
iter=(x)=>x
)=>map(collection,iter).flat(1);
const flatMapDeep=(
collection,
iter=(x)=>x
)=>map(collection,iter).flat(Infinity);
const flatMapDepth=(
collection,
iter=(x)=>x,
depth=1
)=>map(collection,iter).flat(depth);
function includes(collection,value,fromIndex=0){
if(collection==null)return false;
if(typeof collection==='string')return collection.includes(String(value),fromIndex);
if(Array.isArray(collection))return collection.includes(value,fromIndex);
if(collection instanceof Set||collection instanceof Map)return collection.has(value);
return Object.values(collection).slice(fromIndex).includes(value);
}
function invokeMap(collection,path,...args){
return entriesOf(collection).map(([,v])=>{
const fn=typeof path==='function'?path:v?.[path];
return typeof fn==='function'?fn.apply(v,args):undefined;
});
}
function orderBy(
collection,
iteratees=[(x)=>x],
orders=[]
){
const list=entriesOf(collection).map(([,v])=>v);
const fns=(Array.isArray(iteratees)?iteratees:[iteratees]).map((it)=>toIteratee(it));
const dirs=Array.isArray(orders)?orders:[orders];
return list.sort((a,b)=>{
for(let i=0;i<fns.length;i++){
const va=fns[i](a);
const vb=fns[i](b);
if(va===vb)continue;
if(va===undefined)return 1;
if(vb===undefined)return-1;
const cmp=va>vb?1:-1;
return dirs[i]==='desc'||dirs[i]===false?-cmp:cmp;
}
return 0;
});
}
function sortBy(
collection,
...iteratees
){
const list=iteratees.flat();
return orderBy(collection,list.length?list:[(x)=>x],[]);
}
function partition(collection,pred){
const fn=toIteratee(pred);
const pass=[];
const fail=[];
if(Array.isArray(collection)){
for(let i=0;i<collection.length;i++){
const v=collection[i];
(fn(v,i,collection)?pass:fail).push(v);
}
return[pass,fail];
}
for(const[k,v]of entriesOf(collection)){
(fn(v,k,collection)?pass:fail).push(v);
}
return[pass,fail];
}
function sample(collection){
const list=entriesOf(collection).map(([,v])=>v);
return list.length?list[Math.floor(Math.random()*list.length)]:undefined;
}
function shuffle(collection){
const out=entriesOf(collection).map(([,v])=>v);
for(let i=out.length-1;i>0;i--){
const j=Math.floor(Math.random()*(i+1));
[out[i],out[j]]=[out[j],out[i]];
}
return out;
}
function sampleSize(collection,n=1){
return shuffle(collection).slice(0,Math.max(0,Math.trunc(n)));
}
function size(collection){
if(collection==null)return 0;
if(typeof collection==='string'||Array.isArray(collection)||isArrayLike(collection)){
return(collection).length;
}
if(collection instanceof Map||collection instanceof Set)return collection.size;
return Object.keys(collection).length;
}
function pivot(
rows,
rowKey,
colKey,
reducer=((g)=>g)
){
const getRow=toIteratee(rowKey);
const getCol=toIteratee(colKey);
const buckets={};
for(const item of rows||[]){
const rk=String(getRow(item));
const ck=String(getCol(item));
if(rk==='__proto__'||rk==='constructor'||rk==='prototype')continue;
if(ck==='__proto__'||ck==='constructor'||ck==='prototype')continue;
const rowBucket=buckets[rk]||(buckets[rk]={});
(rowBucket[ck]||(rowBucket[ck]=[])).push(item);
}
const out={};
for(const[rk,cols]of Object.entries(buckets)){
out[rk]={};
for(const[ck,items]of Object.entries(cols)){
out[rk][ck]=reducer(items);
}
}
return out;
}
function assign(target,...sources){
if(!isObjectLike(target))return target;
for(const src of sources){
if(!isObjectLike(src))continue;
for(const k of Object.keys(src))if(isSafeKey(k))(target)[k]=src[k];
}
return target;
}
function assignIn(target,...sources){
if(!isObjectLike(target))return target;
for(const src of sources){
if(!isObjectLike(src))continue;
for(const k in src)if(isSafeKey(k))(target)[k]=src[k];
}
return target;
}
const extend=assignIn;
const at=(obj,...paths)=>
(paths.flat()).map((p)=>baseGet(obj,p));
function defaults(target,...sources){
if(!isObjectLike(target))return target;
for(const src of sources){
if(!isObjectLike(src))continue;
for(const k in src){
if(isSafeKey(k)&&(target)[k]===undefined)(target)[k]=src[k];
}
}
return target;
}
function defaultsDeep(target,...sources){
if(!isObjectLike(target))return target;
for(const src of sources){
if(!isObjectLike(src))continue;
for(const k of Object.keys(src)){
if(!isSafeKey(k))continue;
if((target)[k]===undefined){
(target)[k]=isPlainObject(src[k])?defaultsDeep({},src[k]):src[k];
}else if(isPlainObject((target)[k])&&isPlainObject(src[k])){
defaultsDeep((target)[k],src[k]);
}
}
}
return target;
}
const toPairs=(obj)=>{
if(obj==null)return[];
if(obj instanceof Map||obj instanceof Set)return Array.from(obj.entries());
return Object.entries(obj);
};
const entries=toPairs;
function toPairsIn(obj){
if(obj==null)return[];
if(obj instanceof Map||obj instanceof Set)return Array.from((obj).entries());
const out=[];
for(const k in obj)out.push([k,obj[k]]);
return out;
}
const entriesIn=toPairsIn;
function findKey(obj,pred){
if(!isObjectLike(obj))return undefined;
const fn=toIteratee(pred);
for(const k of Object.keys(obj))if(fn(obj[k],k,obj))return k;
return undefined;
}
function findLastKey(obj,pred){
if(!isObjectLike(obj))return undefined;
const fn=toIteratee(pred);
const ks=Object.keys(obj);
for(let i=ks.length-1;i>=0;i--)if(fn(obj[ks[i]],ks[i],obj))return ks[i];
return undefined;
}
function forIn(obj,iter){
const fn=toIteratee(iter);
for(const k in obj)if(fn((obj)[k],k,obj)===false)break;
return obj;
}
function forOwn(obj,iter){
if(obj==null)return obj;
const fn=toIteratee(iter);
for(const k of Object.keys(obj))if(fn((obj)[k],k,obj)===false)break;
return obj;
}
const functions=(obj)=>
obj==null?[]:Object.keys(obj).filter((k)=>typeof(obj)[k]==='function');
function functionsIn(obj){
const out=[];
for(const k in obj)if(typeof(obj)[k]==='function')out.push(k);
return out;
}
const get=(obj,path,defaultValue)=>
baseGet(obj,path,defaultValue);
function has(obj,path){
if(obj==null)return false;
const ks=toPath(path);
if(!ks.length)return false;
let cur=obj;
for(let i=0;i<ks.length;i++){
if(cur==null||!isSafeKey(ks[i])||!Object.prototype.hasOwnProperty.call(cur,ks[i]))return false;
cur=cur[ks[i]];
}
return true;
}
function hasIn(obj,path){
if(obj==null)return false;
const ks=toPath(path);
if(!ks.length)return false;
let cur=obj;
for(let i=0;i<ks.length;i++){
if(cur==null||!isSafeKey(ks[i])||!(ks[i]in Object(cur)))return false;
cur=cur[ks[i]];
}
return true;
}
function invert(obj){
const out={};
if(obj==null)return out;
for(const[k,v]of Object.entries(obj)){
const sk=String(v);
if(isSafeKey(sk))out[sk]=k;
}
return out;
}
function invertBy(obj,iter=(x)=>String(x)){
const fn=toIteratee(iter);
const out={};
if(obj==null)return out;
for(const[k,v]of Object.entries(obj)){
const sk=String(fn(v));
if(isSafeKey(sk))(out[sk]||(out[sk]=[])).push(k);
}
return out;
}
const keys=(obj)=>(obj==null?[]:Object.keys(Object(obj)));
function keysIn(obj){
const out=[];
for(const k in Object(obj))out.push(k);
return out;
}
function mapKeys(
obj,
iter=((_,k)=>k)
){
const fn=toIteratee(iter);
const out={};
if(obj==null)return out;
for(const[k,v]of Object.entries(obj)){
const nk=String(fn(v,k,obj));
if(isSafeKey(nk))out[nk]=v;
}
return out;
}
function mapValues(
obj,
iter=((v)=>v)
){
const fn=toIteratee(iter);
const out={};
if(obj==null)return out;
for(const[k,v]of Object.entries(obj)){
if(isSafeKey(k))(out)[k]=fn(v,k,obj);
}
return out;
}
function mergeWith(target,...args){
const customizer=typeof args[args.length-1]==='function'?(args.pop()):undefined;
if(!isObjectLike(target))return target;
for(const src of args){
if(!isObjectLike(src))continue;
for(const k of Object.keys(src)){
if(!isSafeKey(k))continue;
const sv=src[k];
const tv=(target)[k];
if(customizer){
const res=customizer(tv,sv,k,target,src);
if(res!==undefined){
(target)[k]=res;
continue;
}
}
if(Array.isArray(sv)){
(target)[k]=mergeWith(Array.isArray(tv)?tv:[],sv,customizer);
}else if(isPlainObject(sv)){
(target)[k]=mergeWith(isPlainObject(tv)?tv:{},sv,customizer);
}else if(sv!==undefined){
(target)[k]=sv;
}
}
}
return target;
}
const merge=(target,...sources)=>mergeWith(target,...sources);
function pick(
obj,
...paths
){
const out={};
if(obj==null)return out;
const flat=paths.length===1&&Array.isArray(paths[0])?paths[0]:paths.flat();
for(let i=0;i<flat.length;i++){
const p=flat[i];
if(typeof p==='string'&&!p.includes('.')&&!p.includes('[')){
if(isSafeKey(p)&&p in Object(obj))(out)[p]=(obj)[p];
continue;
}
const ks=toPath(p);
if(ks.length&&hasIn(obj,ks))baseSet(out,ks,baseGet(obj,ks));
}
return out;
}
function pickBy(
obj,
pred=Boolean
){
const fn=toIteratee(pred);
const out={};
if(obj==null)return out;
for(const[k,v]of Object.entries(obj))if(isSafeKey(k)&&fn(v,k))(out)[k]=v;
return out;
}
function omit(
obj,
...paths
){
if(obj==null)return{};
const flat=paths.flat();
const simpleSet=new Set();
const deepPaths=[];
for(const p of flat){
const ks=toPath(p);
if(ks.length===1)simpleSet.add(String(ks[0]));
else if(ks.length>1)deepPaths.push(ks);
}
const out={};
for(const[k,v]of Object.entries(obj)){
if(isSafeKey(k)&&!simpleSet.has(k))(out)[k]=v;
}
for(const ks of deepPaths)unset(out,ks);
return out;
}
function omitBy(
obj,
pred=Boolean
){
const fn=toIteratee(pred);
return pickBy(obj,(v,k)=>!fn(v,k));
}
function result(obj,path,defaultValue){
const val=baseGet(obj,path);
const resolved=val===undefined?defaultValue:val;
if(typeof resolved==='function'){
const ks=toPath(path);
const parent=ks.length>1?baseGet(obj,ks.slice(0,-1)):obj;
return resolved.call(parent);
}
return resolved;
}
const set=(obj,path,value)=>baseSet(obj,path,value);
const setWith=(
obj,
path,
value,
customizer
)=>baseSet(obj,path,value,customizer);
function transform(
obj,
iter,
acc
){
const isArr=Array.isArray(obj);
const resultObj=(acc!==undefined?acc:isArr?[]:{});
if(obj==null)return resultObj;
const fn=toIteratee(iter);
for(const[k,v]of Object.entries(obj)){
if(fn(resultObj,v,isArr?Number(k):k,obj)===false)break;
}
return resultObj;
}
function unset(obj,path){
if(!isObjectLike(obj))return false;
const ks=toPath(path);
if(!ks.length)return false;
let cur=obj;
for(let i=0;i<ks.length-1;i++){
if(!isSafeKey(ks[i]))return false;
cur=cur?.[ks[i]];
if(!isObjectLike(cur))return false;
}
const lastKey=ks[ks.length-1];
if(!isSafeKey(lastKey))return false;
return delete cur[lastKey];
}
function update(obj,path,updater){
return baseSet(obj,path,typeof updater==='function'?updater(baseGet(obj,path)):updater);
}
function updateWith(
obj,
path,
updater,
customizer
){
return baseSet(obj,path,typeof updater==='function'?updater(baseGet(obj,path)):updater,customizer);
}
const values=(obj)=>(obj==null?[]:Object.values(Object(obj)));
const valuesIn=(obj)=>toPairsIn(obj).map(([,v])=>v);
function diff(a={},b={}){
const added={};
const removed={};
const changed={};
const keysA=isObjectLike(a)?Object.keys(a):[];
const keysB=isObjectLike(b)?Object.keys(b):[];
const setA=new Set(keysA);
for(const k of keysB){
if(!isSafeKey(k))continue;
if(!setA.has(k)){
added[k]=b[k];
}else if(!baseIsEqual(a[k],b[k])){
changed[k]=
isPlainObject(a[k])&&isPlainObject(b[k])
?diff(a[k],b[k])
:{from:a[k],to:b[k]};
}
}
for(const k of keysA){
if(isSafeKey(k)&&!Object.prototype.hasOwnProperty.call(b||{},k))removed[k]=a[k];
}
return{added,removed,changed};
}
function prune(value,{removeEmptyStrings=true,removeEmptyContainers=true}={}){
if(Array.isArray(value)){
const cleaned=value
.map((item)=>prune(item,{removeEmptyStrings,removeEmptyContainers}))
.filter((item)=>item!==undefined);
return(removeEmptyContainers&&cleaned.length===0?undefined:cleaned);
}
if(isPlainObject(value)){
const out={};
for(const[k,v]of Object.entries(value)){
if(!isSafeKey(k))continue;
const cleaned=prune(v,{removeEmptyStrings,removeEmptyContainers});
if(cleaned!==undefined)out[k]=cleaned;
}
return(removeEmptyContainers&&Object.keys(out).length===0?undefined:out);
}
if(value===null||value===undefined)return undefined;
if(removeEmptyStrings&&(value)==='')return undefined;
return value;
}
function flattenObject(obj,prefix='',sep='.'){
const out={};
if(!isObjectLike(obj))return out;
for(const[k,v]of Object.entries(obj)){
if(!isSafeKey(k))continue;
const nextKey=prefix?`${prefix}${sep}${k}`:k;
if(isPlainObject(v)&&Object.keys(v).length>0){
Object.assign(out,flattenObject(v,nextKey,sep));
}else{
out[nextKey]=v;
}
}
return out;
}
function unflattenObject(obj){
const out={};
if(!isObjectLike(obj))return out;
for(const[k,v]of Object.entries(obj))baseSet(out,k,v);
return out;
}
function freezeDeep(obj){
if(!isObjectLike(obj)||Object.isFrozen(obj))return obj;
Object.freeze(obj);
for(const k of Object.keys(obj))freezeDeep(obj[k]);
return obj;
}
function produce(base,recipe){
const draft=baseCloneDeep(base);
const res=recipe(draft);
return res===undefined?draft:(res);
}
const DEFAULT_SENSITIVE_RE=/^(password|pass|pwd|secret|token|apikey|api_key|authorization|auth|cookie|ssn|creditcard)$/i;
function redact(
value,
keys,
placeholder='[REDACTED]',
seen=new WeakSet()
){
if(!isObjectLike(value))return value;
if(seen.has(value))return value;
seen.add(value);
if(Array.isArray(value)){
return value.map((item)=>redact(item,keys,placeholder,seen));
}
if(!isPlainObject(value))return value;
const isSensitive=(k)=>{
if(!keys)return DEFAULT_SENSITIVE_RE.test(k);
if(typeof keys==='function')return keys(k);
return keys.some((pattern)=>(pattern instanceof RegExp?pattern.test(k):pattern.toLowerCase()===k.toLowerCase()));
};
const out={};
for(const[k,v]of Object.entries(value)){
if(!isSafeKey(k))continue;
out[k]=isSensitive(k)&&!isPlainObject(v)&&!Array.isArray(v)?placeholder:redact(v,keys,placeholder,seen);
}
return out;
}
function sortKeys(value){
if(Array.isArray(value))return value.map((item)=>sortKeys(item));
if(!isPlainObject(value))return value;
const out={};
for(const k of Object.keys(value).sort()){
if(isSafeKey(k))out[k]=sortKeys(value[k]);
}
return out;
}
function renameKeys(
obj,
keyMap
){
const out={};
if(!isObjectLike(obj))return out;
for(const[k,v]of Object.entries(obj)){
if(!isSafeKey(k))continue;
const nextKey=Object.prototype.hasOwnProperty.call(keyMap,k)?keyMap[k]:k;
if(isSafeKey(nextKey))out[nextKey]=v;
}
return out;
}
const HTML_ESCAPE={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const HTML_UNESCAPE={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&#x27;':"'"};
const WORD_RE=/[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]+|[0-9]+/g;
const DEBURR_RE=/[\u0300-\u036f]/g;
const HTML_ESC_RE=/[&<>"']/g;
const HTML_UNESC_RE=/&(amp|lt|gt|quot|#39|#x27);/g;
const REGEXP_ESC_RE=/[\\^$.*+?()[\]{}|]/g;
const SLUG_NON_ALNUM_RE=/[^a-z0-9]+/g;
const HTML_TAG_RE=/<[^>]*>/g;
const WHITESPACE_RE=/\s+/;
const INTERPOLATE_RE=/\{\{\s*([^}]+?)\s*\}\}|\{([a-zA-Z0-9_.$[\]]+)\}/g;
const ANSI_RE=/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;
const words=(str='',pattern)=>{
const s=str==null?'':String(str);
return s.match(pattern||WORD_RE)||[];
};
const lowerFirst=(str='')=>{
const s=str==null?'':String(str);
return s?s[0].toLowerCase()+s.slice(1):'';
};
const upperFirst=(str='')=>{
const s=str==null?'':String(str);
return s?s[0].toUpperCase()+s.slice(1):'';
};
const capitalize=(str='')=>{
const s=str==null?'':String(str);
return s?s[0].toUpperCase()+s.slice(1).toLowerCase():'';
};
const camelCase=(str='')=>
words(deburr(str))
.map((w,i)=>(i===0?w.toLowerCase():capitalize(w)))
.join('');
const kebabCase=(str='')=>words(deburr(str)).map((w)=>w.toLowerCase()).join('-');
const snakeCase=(str='')=>words(deburr(str)).map((w)=>w.toLowerCase()).join('_');
const lowerCase=(str='')=>words(deburr(str)).map((w)=>w.toLowerCase()).join(' ');
const upperCase=(str='')=>words(deburr(str)).map((w)=>w.toUpperCase()).join(' ');
const startCase=(str='')=>words(deburr(str)).map(upperFirst).join(' ');
const deburr=(str='')=>
(str==null?'':String(str)).normalize('NFD').replace(DEBURR_RE,'');
const endsWith=(str='',target='',pos)=>String(str).endsWith(target,pos);
const startsWith=(str='',target='',pos=0)=>String(str).startsWith(target,pos);
const escape=(str='')=>String(str??'').replace(HTML_ESC_RE,(c)=>HTML_ESCAPE[c]);
const unescape=(str='')=>String(str??'').replace(HTML_UNESC_RE,(m)=>HTML_UNESCAPE[m]);
const escapeRegExp=(str='')=>String(str??'').replace(REGEXP_ESC_RE,'\\$&');
function pad(str='',length=0,chars=' '){
const s=String(str??'');
if(s.length>=length||!chars)return s;
const total=length-s.length;
const left=Math.floor(total/2);
return padStart(padEnd(s,s.length+(total-left),chars),length,chars);
}
const padStart=(str='',length=0,chars=' ')=>String(str??'').padStart(length,chars);
const padEnd=(str='',length=0,chars=' ')=>String(str??'').padEnd(length,chars);
const repeat=(str='',n=1)=>(n>0?String(str??'').repeat(Math.trunc(n)):'');
const replace=(str,pattern,replacement)=>
String(str??'').replace(pattern,replacement);
const split=(str,sep,limit)=>
String(str??'').split(sep,limit);
const toLower=(str='')=>String(str??'').toLowerCase();
const toUpper=(str='')=>String(str??'').toUpperCase();
function trim(str='',chars){
const s=String(str??'');
if(chars===undefined)return s.trim();
const re=new RegExp(`^[${escapeRegExp(chars)}]+|[${escapeRegExp(chars)}]+$`,'g');
return s.replace(re,'');
}
function trimStart(str='',chars){
const s=String(str??'');
if(chars===undefined)return s.trimStart();
return s.replace(new RegExp(`^[${escapeRegExp(chars)}]+`,'g'),'');
}
function trimEnd(str='',chars){
const s=String(str??'');
if(chars===undefined)return s.trimEnd();
return s.replace(new RegExp(`[${escapeRegExp(chars)}]+$`,'g'),'');
}
function truncate(
str='',
{length=30,omission='...',separator}={}
){
const s=String(str??'');
if(s.length<=length)return s;
const end=Math.max(0,length-omission.length);
let slice=s.slice(0,end);
if(separator!==undefined){
const idx=typeof separator==='string'?slice.lastIndexOf(separator):slice.search(separator);
if(idx>-1)slice=slice.slice(0,idx);
}
return slice+omission;
}
function slugify(str='',separator='-'){
const s=deburr(str).toLowerCase().trim().replace(SLUG_NON_ALNUM_RE,separator);
if(separator==='-')return s.replace(/^-+|-+$/g,'');
const esc=escapeRegExp(separator);
return s.replace(new RegExp(`^${esc}+|${esc}+$`,'g'),'');
}
function mask(str='',{start=2,end=2,char='*'}={}){
const s=String(str??'');
if(!s)return'';
if(start+end>=s.length)return char.repeat(s.length);
return s.slice(0,start)+char.repeat(s.length-start-end)+(end>0?s.slice(-end):'');
}
function truncateWords(str='',maxWords=12,omission='...'){
const s=String(str??'').trim();
if(!s)return'';
const list=s.split(WHITESPACE_RE);
return list.length<=maxWords?s:list.slice(0,Math.max(0,maxWords)).join(' ')+omission;
}
const stripHtml=(str='')=>String(str??'').replace(HTML_TAG_RE,'').trim();
function formatBytes(bytes,decimals=2){
if(!Number.isFinite(bytes)||bytes===0)return'0 B';
const sign=bytes<0?'-':'';
const abs=Math.abs(bytes);
const k=1024;
const units=['B','KB','MB','GB','TB','PB'];
const i=Math.min(Math.floor(Math.log(abs)/Math.log(k)),units.length-1);
const val=parseFloat((abs/k**i).toFixed(Math.max(0,decimals)));
return`${sign}${val} ${units[i]}`;
}
function interpolate(template='',data={},fallback=''){
return String(template??'').replace(INTERPOLATE_RE,(_m,doubleKey,singleKey)=>{
const key=String(doubleKey??singleKey).trim();
const val=baseGet(data,key);
return val===undefined||val===null?fallback:String(val);
});
}
function fuzzyMatch(query='',target=''){
const q=String(query??'').toLowerCase();
const t=String(target??'').toLowerCase();
if(!q)return{matched:true,score:1};
if(!t||q.length>t.length)return{matched:false,score:0};
let qi=0;
let consecutive=0;
let bonus=0;
for(let ti=0;ti<t.length&&qi<q.length;ti++){
if(t[ti]===q[qi]){
consecutive++;
bonus+=consecutive+(ti===0||/[\s_-]/.test(t[ti-1])?2:0);
qi++;
}else{
consecutive=0;
}
}
if(qi!==q.length)return{matched:false,score:0};
const raw=bonus/(q.length*3+(t.length-q.length)*0.25);
return{matched:true,score:Math.min(1,Number(raw.toFixed(2)))};
}
const stripAnsi=(str='')=>String(str??'').replace(ANSI_RE,'');
function toCsv(rows,{delimiter=',',headers}={}){
if(!Array.isArray(rows)||!rows.length)return'';
const cols=headers?.length?headers:Object.keys(rows[0]||{});
const esc=(val)=>{
const s=val==null?'':String(val);
return s.includes(delimiter)||s.includes('"')||s.includes('\n')||s.includes('\r')
?`"${s.replace(/"/g, '""')}"`
:s;
};
const lines=[cols.map(esc).join(delimiter)];
for(let i=0;i<rows.length;i++){
const row=rows[i]||{};
lines.push(cols.map((c)=>esc(row[c])).join(delimiter));
}
return lines.join('\n');
}
function parseCsv(
csv='',
{delimiter=',',headers}={}
){
const input=String(csv??'').trim();
if(!input)return[];
const rows=[];
let row=[];
let cell='';
let inQuotes=false;
for(let i=0;i<input.length;i++){
const ch=input[i];
const next=input[i+1];
if(inQuotes){
if(ch==='"'&&next==='"'){
cell+='"';
i++;
}else if(ch==='"'){
inQuotes=false;
}else{
cell+=ch;
}
}else if(ch==='"'){
inQuotes=true;
}else if(ch===delimiter){
row.push(cell);
cell='';
}else if(ch==='\r'&&next==='\n'){
row.push(cell);
rows.push(row);
row=[];
cell='';
i++;
}else if(ch==='\n'||ch==='\r'){
row.push(cell);
rows.push(row);
row=[];
cell='';
}else{
cell+=ch;
}
}
row.push(cell);
rows.push(row);
if(!rows.length)return[];
const cols=headers?.length?headers:rows.shift();
return rows.map((vals)=>{
const obj={};
for(let i=0;i<cols.length;i++){
const k=cols[i];
if(isSafeKey(k))obj[k]=vals[i]??'';
}
return obj;
});
}
function graphemes(str='',locale='en'){
const s=str==null?'':String(str);
if(!s)return[];
const Seg=(Intl).Segmenter;
if(typeof Seg==='function'){
return Array.from(new Seg(locale,{granularity:'grapheme'}).segment(s),(item)=>item.segment);
}
return Array.from(s);
}
function segmentWords(str='',locale='en'){
const s=str==null?'':String(str);
if(!s)return[];
const Seg=(Intl).Segmenter;
if(typeof Seg==='function'){
const out=[];
for(const part of new Seg(locale,{granularity:'word'}).segment(s)){
if(part.isWordLike)out.push(part.segment);
}
return out;
}
return words(s);
}
function formatList(
items,
{
locale='en-US',
style='long',
type='conjunction',
}={}
){
const list=Array.from(items||[],(v)=>String(v??'')).filter(Boolean);
if(!list.length)return'';
const LF=(Intl).ListFormat;
if(typeof LF==='function'){
return new LF(locale,{style,type}).format(list);
}
return list.join(', ');
}
function pluralize(
count,
singular,
plural,
{includeCount=true,locale='en-US'}={}
){
const n=Number(count);
const category=typeof Intl.PluralRules==='function'?new Intl.PluralRules(locale).select(n):n===1?'one':'other';
const word=category==='one'?singular:plural??(singular.endsWith('s')?`${singular}es`:`${singular}s`);
return includeCount?`${n} ${word}`:word;
}
function maskEmail(email='',visibleChars=2){
const s=String(email??'').trim();
const atIdx=s.indexOf('@');
if(atIdx<=0||atIdx===s.length-1)return s;
const local=s.slice(0,atIdx);
const domain=s.slice(atIdx+1);
const keep=Math.max(1,Math.min(Math.trunc(visibleChars),Math.max(1,local.length-1)));
if(local.length<=2)return`${local[0]}*@${domain}`;
const tailChar=local.length>keep+1?local[local.length-1]:'';
const stars='*'.repeat(Math.max(2,local.length-keep-tailChar.length));
return`${local.slice(0, keep)}${stars}${tailChar}@${domain}`;
}
function after(n,fn){
let count=Math.trunc(n);
return function(...args){
if(--count<1)return fn.apply(this,args);
};
}
function before(n,fn){
let count=Math.trunc(n);
let result;
return function(...args){
if(--count>0)result=fn.apply(this,args);
return result;
};
}
const ary=(fn,n=fn.length)=>
function(...args){
return fn.apply(this,args.slice(0,Math.max(0,Math.trunc(n))));
};
const unary=(fn)=>ary(fn,1);
const bind=(fn,thisArg,...partials)=>
fn.bind(thisArg,...partials);
function curry(fn,arity=fn.length){
return function curried(...args){
if(args.length>=arity)return fn.apply(this,args);
return(...more)=>curried.apply(this,[...args,...more]);
};
}
function curryRight(fn,arity=fn.length){
return function curried(...args){
if(args.length>=arity)return fn.apply(this,args.slice(-arity));
return(...more)=>curried.apply(this,[...more,...args]);
};
}
function debounce(
fn,
wait=0,
{leading=false,trailing=true,maxWait}={}
){
let timer=null;
let lastArgs=null;
let lastThis=null;
let lastCallTime=0;
let lastInvokeTime=0;
let result;
const invoke=(time)=>{
const args=lastArgs;
const ctx=lastThis;
lastArgs=lastThis=null;
lastInvokeTime=time;
result=fn.apply(ctx,args);
return result;
};
const startTimer=(delay)=>{
if(timer)clearTimeout(timer);
timer=setTimeout(onTimeout,delay);
};
const remainingWait=(time)=>{
const sinceCall=time-lastCallTime;
const sinceInvoke=time-lastInvokeTime;
const waitLeft=wait-sinceCall;
return maxWait!==undefined?Math.min(waitLeft,maxWait-sinceInvoke):waitLeft;
};
const shouldInvoke=(time)=>{
const sinceCall=time-lastCallTime;
const sinceInvoke=time-lastInvokeTime;
return lastCallTime===0||sinceCall>=wait||sinceCall<0||(maxWait!==undefined&&sinceInvoke>=maxWait);
};
const onTimeout=()=>{
const time=Date.now();
if(shouldInvoke(time)){
timer=null;
if(trailing&&lastArgs)return invoke(time);
lastArgs=lastThis=null;
return result;
}
startTimer(remainingWait(time));
return result;
};
function debounced(...args){
const time=Date.now();
const isInvoking=shouldInvoke(time);
lastArgs=args;
lastThis=this;
lastCallTime=time;
if(isInvoking&&timer===null){
lastInvokeTime=time;
startTimer(wait);
return leading?invoke(time):result;
}
if(maxWait!==undefined&&timer!==null&&time-lastInvokeTime>=maxWait){
startTimer(wait);
return invoke(time);
}
if(timer===null)startTimer(wait);
return result;
}
debounced.cancel=()=>{
if(timer)clearTimeout(timer);
timer=null;
lastArgs=lastThis=null;
lastCallTime=lastInvokeTime=0;
};
debounced.flush=()=>
timer===null
?result
:(clearTimeout(timer),(timer=null),trailing&&lastArgs?invoke(Date.now()):result);
return debounced;
}
const throttle=(
fn,
wait=0,
{leading=true,trailing=true}={}
)=>debounce(fn,wait,{leading,trailing,maxWait:wait});
const defer=(fn,...args)=>
setTimeout(()=>fn(...args),1);
const delay=(fn,wait,...args)=>
setTimeout(()=>fn(...args),wait);
const flip=(fn)=>
function(...args){
return fn.apply(this,args.reverse());
};
function memoize(
fn,
options
){
const opts=typeof options==='function'?{resolver:options}:options||{};
const{resolver,ttl,maxSize}=opts;
const cache=new Map();
function memoized(...args){
const key=resolver?resolver.apply(this,args):args[0];
if(cache.has(key)){
const entry=cache.get(key);
if(ttl==null||Date.now()-entry.ts<ttl){
if(maxSize){
cache.delete(key);
cache.set(key,entry);
}
return entry.val;
}
cache.delete(key);
}
const val=fn.apply(this,args);
if(maxSize&&cache.size>=maxSize){
const oldestKey=cache.keys().next().value;
cache.delete(oldestKey);
}
cache.set(key,{val,ts:Date.now()});
return val;
}
memoized.cache=cache;
return memoized;
}
const negate=(pred)=>
function(...args){
return!pred.apply(this,args);
};
const once=(fn)=>before(2,fn);
const overArgs=(
fn,
...transforms
)=>{
const fns=transforms.flat();
return function(...args){
return fn.apply(this,args.map((a,i)=>(fns[i]?fns[i](a):a)));
};
};
const partial=(fn,...partials)=>
function(...args){
return fn.apply(this,[...partials,...args]);
};
const partialRight=(fn,...partials)=>
function(...args){
return fn.apply(this,[...args,...partials]);
};
const rearg=(fn,...indexes)=>{
const order=indexes.flat();
return function(...args){
const next=order.map((idx)=>args[idx]);
return fn.apply(this,next);
};
};
const rest=(fn,start=fn.length-1)=>
function(...args){
const head=args.slice(0,start);
const tail=args.slice(start);
return fn.apply(this,[...head,tail]);
};
const spread=(fn)=>
function(args){
return fn.apply(this,Array.isArray(args)?args:[]);
};
const wrap=(value,wrapper)=>partial(wrapper,value);
function rateLimit(
fn,
{limit=5,interval=1000}={}
){
const max=Math.max(1,Math.trunc(limit));
const timestamps=[];
const queue=[];
let timer=null;
const drain=()=>{
timer=null;
const now=Date.now();
while(timestamps.length&&now-timestamps[0]>=interval)timestamps.shift();
while(queue.length&&timestamps.length<max){
timestamps.push(Date.now());
queue.shift()();
}
if(queue.length&&!timer){
const wait=Math.max(1,interval-(Date.now()-timestamps[0]));
timer=setTimeout(drain,wait);
}
};
return function(...args){
return new Promise((resolve,reject)=>{
queue.push(()=>{
Promise.resolve()
.then(()=>fn.apply(this,args))
.then(resolve,reject);
});
drain();
});
};
}
const sleep=(ms)=>
new Promise((resolve)=>setTimeout(resolve,Math.max(0,ms)));
function timeout(promise,ms,message=`Timed out after ${ms}ms`){
let timer;
return Promise.race([
Promise.resolve(promise),
new Promise((_,reject)=>{
timer=setTimeout(()=>reject(new Error(message)),Math.max(0,ms));
}),
]).finally(()=>clearTimeout(timer));
}
async function retry(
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
async function pMap(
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
function debounceAsync(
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
function throttleAsync(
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
async function tryCatch(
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
async function poll(
fn,
until,
{interval=250,maxAttempts=20,timeoutMs,signal}={}
){
const started=Date.now();
for(let attempt=1;attempt<=Math.max(1,maxAttempts);attempt++){
if(signal?.aborted)throw new Error('Polling aborted');
if(timeoutMs!==undefined&&Date.now()-started>=timeoutMs){
throw new Error(`Polling timed out after ${timeoutMs}ms`);
}
const res=await fn(attempt);
if(until(res))return res;
if(attempt<maxAttempts&&interval>0)await sleep(interval);
}
throw new Error(`Polling exceeded ${maxAttempts} attempts`);
}
async function pFilter(
items,
predicate,
options={}
){
const list=Array.from(items||[]);
const flags=await pMap(list,async(item,i,arr)=>Boolean(await predicate(item,i,arr)),options);
const out=[];
for(let i=0;i<list.length;i++)if(flags[i])out.push(list[i]);
return out;
}
function createQueue({concurrency=2}={}){
const limit=Math.max(1,Math.trunc(concurrency));
const queue=[];
let active=0;
let paused=false;
const next=()=>{
while(!paused&&active<limit&&queue.length>0){
const run=queue.shift();
run();
}
};
return{
add(task){
return new Promise((resolve,reject)=>{
queue.push(()=>{
active++;
Promise.resolve()
.then(task)
.then(resolve,reject)
.finally(()=>{
active--;
next();
});
});
next();
});
},
pause(){
paused=true;
},
resume(){
paused=false;
next();
},
get size(){
return queue.length;
},
get activeCount(){
return active;
},
};
}
function circuitBreaker(
fn,
{failureThreshold=3,cooldownMs=5000}={}
)
{
let failures=0;
let state='CLOSED';
let openedAt=0;
const wrapped=async function(...args){
if(state==='OPEN'){
if(Date.now()-openedAt>=cooldownMs){
state='HALF_OPEN';
}else{
const err=new Error(`Circuit is OPEN (cooldown ${cooldownMs}ms)`);
err.name='CircuitOpenError';
throw err;
}
}
try{
const result=await fn.apply(this,args);
failures=0;
state='CLOSED';
return result;
}catch(err){
failures++;
if(failures>=failureThreshold||state==='HALF_OPEN'){
state='OPEN';
openedAt=Date.now();
}
throw err;
}
};
wrapped.getState=()=>(state==='OPEN'&&Date.now()-openedAt>=cooldownMs?'HALF_OPEN':state);
wrapped.reset=()=>{
failures=0;
state='CLOSED';
openedAt=0;
};
return wrapped;
}
function batchAsync(
batchFn,
{wait=10,maxBatchSize=50}={}
){
let timer=null;
let pending=[];
const flush=async()=>{
timer=null;
const batch=pending;
pending=[];
if(!batch.length)return;
try{
const res=await batchFn(batch.map((b)=>b.key));
if(res instanceof Map){
batch.forEach((b)=>b.resolve(res.get(b.key)));
}else{
batch.forEach((b,idx)=>b.resolve(res[idx]));
}
}catch(err){
batch.forEach((b)=>b.reject(err));
}
};
return(key)=>
new Promise((resolve,reject)=>{
pending.push({key,resolve,reject});
if(pending.length>=maxBatchSize){
if(timer)clearTimeout(timer);
void flush();
}else if(!timer){
timer=setTimeout(()=>{
void flush();
},wait);
}
});
}
function singleFlight(fn){
const inFlight=new Map();
return(key)=>{
const existing=inFlight.get(key);
if(existing)return existing;
const promise=Promise.resolve()
.then(()=>fn(key))
.finally(()=>{
inFlight.delete(key);
});
inFlight.set(key,promise);
return promise;
};
}
function withTimeoutSignal(timeoutMs,externalSignal){
const timeoutSignal=
typeof AbortSignal.timeout==='function'
?AbortSignal.timeout(Math.max(0,timeoutMs))
:(()=>{
const ac=new AbortController();
setTimeout(()=>ac.abort(new Error(`Timed out after ${timeoutMs}ms`)),Math.max(0,timeoutMs));
return ac.signal;
})();
if(!externalSignal)return timeoutSignal;
if(typeof(AbortSignal).any==='function'){
return(AbortSignal).any([externalSignal,timeoutSignal]);
}
const combined=new AbortController();
const forward=(src)=>{
if(!combined.signal.aborted)combined.abort(src.reason);
};
if(externalSignal.aborted){
forward(externalSignal);
}else{
externalSignal.addEventListener('abort',()=>forward(externalSignal),{once:true});
timeoutSignal.addEventListener('abort',()=>forward(timeoutSignal),{once:true});
}
return combined.signal;
}
function withResolvers(){
const P=Promise;
if(typeof P.withResolvers==='function')return P.withResolvers();
let resolve;
let reject;
const promise=new Promise((res,rej)=>{
resolve=res;
reject=rej;
});
return{promise,resolve,reject};
}
async function pSettled(
items,
mapper,
{concurrency=5}={}
){
const list=Array.from(items||[]);
const results=new Array(list.length);
const fulfilled=[];
const rejected=[];
const limit=Math.max(1,Math.min(Math.trunc(concurrency),list.length||1));
let index=0;
async function worker(){
while(index<list.length){
const current=index++;
try{
const value=await mapper(list[current],current,list);
results[current]={status:'fulfilled',value};
}catch(reason){
results[current]={status:'rejected',reason};
}
}
}
await Promise.all(Array.from({length:limit},worker));
for(let i=0;i<results.length;i++){
const r=results[i];
if(r.status==='fulfilled')fulfilled.push(r.value);
else rejected.push(r.reason);
}
return{fulfilled,rejected,results};
}
async function measureAsync(fn){
const start=performance.now();
const result=await fn();
return{result,durationMs:Number((performance.now()-start).toFixed(3))};
}
const roundBy=(fn,n,precision=0)=>{
const factor=10**Math.trunc(precision);
return fn(n*factor)/factor;
};
const add=(a,b)=>a+b;
const subtract=(a,b)=>a-b;
const multiply=(a,b)=>a*b;
const divide=(a,b)=>a/b;
const ceil=(n,precision=0)=>roundBy(Math.ceil,n,precision);
const floor=(n,precision=0)=>roundBy(Math.floor,n,precision);
const round=(n,precision=0)=>roundBy(Math.round,n,precision);
function sum(arr){
if(!Array.isArray(arr))return 0;
let total=0;
for(let i=0;i<arr.length;i++)if(arr[i]!==undefined)total+=Number(arr[i]);
return total;
}
function sumBy(arr,iter=(x)=>x){
if(!Array.isArray(arr))return 0;
const fn=toIteratee(iter);
let total=0;
for(let i=0;i<arr.length;i++){
const val=fn(arr[i],i,arr);
if(val!==undefined)total+=Number(val);
}
return total;
}
const mean=(arr)=>(Array.isArray(arr)&&arr.length?sum(arr)/arr.length:NaN);
const meanBy=(arr,iter)=>
Array.isArray(arr)&&arr.length?sumBy(arr,iter)/arr.length:NaN;
function max(arr){
if(!Array.isArray(arr)||!arr.length)return undefined;
let best=arr[0];
for(let i=1;i<arr.length;i++)if(arr[i]>best)best=arr[i];
return best;
}
function maxBy(arr,iter=(x)=>x){
if(!Array.isArray(arr)||!arr.length)return undefined;
const fn=toIteratee(iter);
let bestItem=arr[0];
let bestVal=fn(arr[0]);
for(let i=1;i<arr.length;i++){
const val=fn(arr[i]);
if(val>bestVal){
bestVal=val;
bestItem=arr[i];
}
}
return bestItem;
}
function min(arr){
if(!Array.isArray(arr)||!arr.length)return undefined;
let best=arr[0];
for(let i=1;i<arr.length;i++)if(arr[i]<best)best=arr[i];
return best;
}
function minBy(arr,iter=(x)=>x){
if(!Array.isArray(arr)||!arr.length)return undefined;
const fn=toIteratee(iter);
let bestItem=arr[0];
let bestVal=fn(arr[0]);
for(let i=1;i<arr.length;i++){
const val=fn(arr[i]);
if(val<bestVal){
bestVal=val;
bestItem=arr[i];
}
}
return bestItem;
}
function median(arr){
if(!Array.isArray(arr)||!arr.length)return NaN;
const sorted=arr.map(Number).sort((a,b)=>a-b);
const mid=Math.floor(sorted.length/2);
return sorted.length%2!==0?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
}
function percent(part,total,decimals=2){
if(!total)return 0;
return round((part/total)*100,decimals);
}
function clamp(number,lower,upper){
if(upper===undefined)return Math.min(number,lower);
const lo=Math.min(lower,upper);
const hi=Math.max(lower,upper);
return Math.min(Math.max(number,lo),hi);
}
function inRange(number,start,end){
if(end===undefined){
end=start;
start=0;
}
const lo=Math.min(start,end);
const hi=Math.max(start,end);
return number>=lo&&number<hi;
}
function random(lower=0,upper=1,floating){
if(arguments.length===1){
if(typeof lower==='boolean'){
floating=lower;
lower=0;
upper=1;
}else{
upper=lower;
lower=0;
}
}
const lo=Math.min(lower,upper);
const hi=Math.max(lower,upper);
const isFloat=floating||!Number.isInteger(lo)||!Number.isInteger(hi);
if(isFloat)return lo+Math.random()*(hi-lo);
return Math.floor(Math.random()*(hi-lo+1))+lo;
}
const randomInt=(min,max)=>random(Math.ceil(min),Math.floor(max),false);
function formatCurrency(
amount,
currency='USD',
locale='en-US',
options={}
){
return new Intl.NumberFormat(locale,{style:'currency',currency,...options}).format(amount);
}
function formatNumber(
value,
locale='en-US',
options={}
){
return new Intl.NumberFormat(locale,options).format(value);
}
const now=()=>Date.now();
function formatDuration(ms){
if(!Number.isFinite(ms)||ms<0)return'0ms';
if(ms<1000)return`${Math.round(ms)}ms`;
const s=Math.floor(ms/1000)%60;
const m=Math.floor(ms/60000)%60;
const h=Math.floor(ms/3600000)%24;
const d=Math.floor(ms/86400000);
const parts=[];
if(d)parts.push(`${d}d`);
if(h)parts.push(`${h}h`);
if(m)parts.push(`${m}m`);
if(s||!parts.length)parts.push(`${s}s`);
return parts.join(' ');
}
function relativeTime(
date,
baseDate=Date.now(),
locale='en'
){
const targetMs=date instanceof Date?date.getTime():new Date(date).getTime();
const baseMs=baseDate instanceof Date?baseDate.getTime():new Date(baseDate).getTime();
if(!Number.isFinite(targetMs)||!Number.isFinite(baseMs))return'';
const diffSec=Math.round((targetMs-baseMs)/1000);
const absSec=Math.abs(diffSec);
const rtf=new Intl.RelativeTimeFormat(locale,{numeric:'auto'});
if(absSec<60)return rtf.format(diffSec,'second');
const diffMin=Math.round(diffSec/60);
if(Math.abs(diffMin)<60)return rtf.format(diffMin,'minute');
const diffHour=Math.round(diffSec/3600);
if(Math.abs(diffHour)<24)return rtf.format(diffHour,'hour');
const diffDay=Math.round(diffSec/86400);
if(Math.abs(diffDay)<30)return rtf.format(diffDay,'day');
const diffMonth=Math.round(diffSec/2592000);
if(Math.abs(diffMonth)<12)return rtf.format(diffMonth,'month');
return rtf.format(Math.round(diffSec/31536000),'year');
}
function attempt(fn,...args){
try{
return fn(...args);
}catch(err){
return err instanceof Error?err:new Error(String(err));
}
}
function cond(pairs=[]){
const compiled=pairs.map(([pred,transform])=>[toIteratee(pred),transform]);
return function(...args){
for(const[pred,transform]of compiled){
if(pred.apply(this,args))return transform.apply(this,args);
}
};
}
const conforms=
(source)=>
(obj)=>{
if(obj==null)return false;
return Object.keys(source).every((k)=>typeof source[k]==='function'&&Boolean(source[k](obj[k])));
};
const constant=(value)=>()=>value;
const defaultTo=(value,defaultValue)=>
value==null||Number.isNaN(value)?defaultValue:value;
const flow=(...funcs)=>{
const fns=funcs.flat();
return function(...args){
if(!fns.length)return args[0];
let result=fns[0].apply(this,args);
for(let i=1;i<fns.length;i++)result=fns[i].call(this,result);
return result;
};
};
const flowRight=(...funcs)=>
flow(...funcs.flat().reverse());
const identity=(value)=>value;
const iteratee=(value)=>toIteratee(value);
const matches=(source)=>(obj)=>baseIsMatch(obj,source);
const matchesProperty=(path,srcValue)=>toIteratee([path,srcValue]);
const method=
(path,...args)=>
(obj)=>{
const fn=baseGet(obj,path);
return typeof fn==='function'?fn.apply(obj,args):undefined;
};
const methodOf=
(obj,...args)=>
(path)=>{
const fn=baseGet(obj,path);
return typeof fn==='function'?fn.apply(obj,args):undefined;
};
const noop=()=>{};
const nthArg=
(n=0)=>
(...args)=>
args.at(Math.trunc(n));
const over=(...iteratees)=>{
const fns=iteratees.flat().map((it)=>toIteratee(it));
return function(...args){
return fns.map((fn)=>fn.apply(this,args));
};
};
const overEvery=(...predicates)=>{
const fns=predicates.flat().map((it)=>toIteratee(it));
return function(...args){
return fns.every((fn)=>Boolean(fn.apply(this,args)));
};
};
const overSome=(...predicates)=>{
const fns=predicates.flat().map((it)=>toIteratee(it));
return function(...args){
return fns.some((fn)=>Boolean(fn.apply(this,args)));
};
};
const property=(path)=>(obj)=>baseGet(obj,path);
const propertyOf=(obj)=>(path)=>baseGet(obj,path);
function range(start,end,step){
if(end===undefined){
end=start;
start=0;
}
const s=step===undefined?(start<end?1:-1):step;
if(s===0)return Array(Math.max(0,Math.ceil(Math.abs(end-start)))).fill(start);
const len=Math.max(Math.ceil((end-start)/s),0);
const out=new Array(len);
for(let i=0;i<len;i++)out[i]=start+i*s;
return out;
}
const rangeRight=(start,end,step)=>range(start,end,step).reverse();
const stubArray=()=>[];
const stubFalse=()=>false;
const stubObject=()=>({});
const stubString=()=>'';
const stubTrue=()=>true;
function times(n,iter=identity){
const count=Math.max(0,Math.trunc(n));
const fn=toIteratee(iter);
const out=new Array(count);
for(let i=0;i<count;i++)out[i]=fn(i);
return out;
}
let idCounter=0;
const uniqueId=(prefix='')=>`${prefix}${++idCounter}`;
function invariant(condition,message='Invariant failed'){
if(!condition)throw new Error(typeof message==='function'?message():message);
}
function assertNever(value,message=`Unexpected value: ${String(value)}`){
throw new Error(message);
}
function parseQuery(input=''){
const str=String(input??'');
const query=str.includes('?')?str.slice(str.indexOf('?')+1):str;
const params=new URLSearchParams(query.startsWith('#')?query.slice(1):query);
const out={};
for(const[k,v]of params.entries()){
if(!isSafeKey(k))continue;
if(Object.prototype.hasOwnProperty.call(out,k)){
const existing=out[k];
out[k]=Array.isArray(existing)?[...existing,v]:[existing,v];
}else{
out[k]=v;
}
}
return out;
}
function buildQuery(params={}){
const sp=new URLSearchParams();
for(const[k,v]of Object.entries(params||{})){
if(v==null)continue;
if(Array.isArray(v))v.forEach((item)=>item!=null&&sp.append(k,String(item)));
else sp.append(k,String(v));
}
return sp.toString();
}
function createEmitter(){
const map=new Map();
const off=(event,listener)=>{
map.get(event)?.delete(listener);
};
const on=(event,listener)=>{
let set=map.get(event);
if(!set){
set=new Set();
map.set(event,set);
}
set.add(listener);
return()=>off(event,listener);
};
const once=(event,listener)=>{
const wrapper=(...args)=>{
off(event,wrapper);
listener(...args);
};
return on(event,wrapper);
};
const emit=(event,...args)=>{
const set=map.get(event);
if(!set)return;
for(const fn of Array.from(set))fn(...args);
};
const clear=(event)=>{
if(event===undefined)map.clear();
else map.delete(event);
};
return{on,once,off,emit,clear};
}
function uuid(){
const c=globalThis.crypto;
if(c&&typeof c.randomUUID==='function')return c.randomUUID();
const bytes=new Uint8Array(16);
if(c&&typeof c.getRandomValues==='function'){
c.getRandomValues(bytes);
}else{
for(let i=0;i<16;i++)bytes[i]=(Math.random()*256)|0;
}
bytes[6]=(bytes[6]&0x0f)|0x40;
bytes[8]=(bytes[8]&0x3f)|0x80;
const hex=Array.from(bytes,(b)=>b.toString(16).padStart(2,'0'));
return`${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}
function coalesce(...values){
for(let i=0;i<values.length;i++){
const raw=values[i];
const val=typeof raw==='function'?(raw)():raw;
if(val!==null&&val!==undefined&&(val)!=='')return val;
}
return undefined;
}
async function sha256(input){
const c=globalThis.crypto;
if(!c?.subtle)throw new Error('Web Crypto subtle.digest is unavailable in this environment');
const bytes=
typeof input==='string'
?new TextEncoder().encode(input)
:input instanceof ArrayBuffer
?new Uint8Array(input)
:input;
const ab=new ArrayBuffer(bytes.byteLength);
new Uint8Array(ab).set(bytes);
const hashBuffer=await c.subtle.digest('SHA-256',ab);
return Array.from(new Uint8Array(hashBuffer),(b)=>b.toString(16).padStart(2,'0')).join('');
}
function parseJwt(token){
const parts=String(token??'').split('.');
if(parts.length!==3||!parts[0]||!parts[1])return null;
try{
const decodeB64Url=(s)=>{
const norm=s.replace(/-/g,'+').replace(/_/g,'/');
const pad=norm+'='.repeat((4-(norm.length%4))%4);
const g=globalThis;
const bytes=g.Buffer
?g.Buffer.from(pad,'base64')
:Uint8Array.from(atob(pad),(ch)=>ch.charCodeAt(0));
return JSON.parse(new TextDecoder().decode(bytes));
};
const header=decodeB64Url(parts[0]);
const payload=decodeB64Url(parts[1]);
const isExpired=typeof payload?.exp==='number'?Date.now()>=payload.exp*1000:false;
return{header,payload,signature:parts[2],isExpired};
}catch{
return null;
}
}
function isValidUrl(input,protocols=['http:','https:']){
if(typeof input!=='string'||!input.trim())return false;
try{
const url=new URL(input);
return protocols.includes(url.protocol);
}catch{
return false;
}
}
function createCache({
ttl,
maxSize=500,
}={}){
const store=new Map();
const limit=Math.max(1,Math.trunc(maxSize));
const isExpired=(entry)=>entry.exp!==null&&Date.now()>=entry.exp;
return{
get(key){
const entry=store.get(key);
if(!entry)return undefined;
if(isExpired(entry)){
store.delete(key);
return undefined;
}
store.delete(key);
store.set(key,entry);
return entry.val;
},
set(key,val,customTtl=ttl){
if(store.has(key))store.delete(key);
else if(store.size>=limit){
const oldest=store.keys().next().value;
store.delete(oldest);
}
const exp=customTtl!=null?Date.now()+Math.max(0,customTtl):null;
store.set(key,{val,exp});
},
has(key){
const entry=store.get(key);
if(!entry)return false;
if(isExpired(entry)){
store.delete(key);
return false;
}
return true;
},
delete:(key)=>store.delete(key),
clear:()=>store.clear(),
get size(){
for(const[k,v]of store)if(isExpired(v))store.delete(k);
return store.size;
},
};
}
function stopwatch(){
let start=performance.now();
let lastLap=start;
return{
elapsedMs:()=>Number((performance.now()-start).toFixed(3)),
lap(){
const nowMs=performance.now();
const delta=Number((nowMs-lastLap).toFixed(3));
lastLap=nowMs;
return delta;
},
reset(){
start=performance.now();
lastLap=start;
},
};
}
function ensureError(value){
if(value instanceof Error)return value;
if(typeof value==='string')return new Error(value||'Unknown error');
try{
return new Error(JSON.stringify(value));
}catch{
return new Error(String(value));
}
}
function pipe(value,...fns){
let acc=value;
for(let i=0;i<fns.length;i++)acc=fns[i](acc);
return acc;
}
function tap(value,interceptor){
interceptor(value);
return value;
}
const thru=(value,interceptor)=>interceptor(value);
function chain(value){
return{
tap:(fn)=>chain(tap(value,fn)),
thru:(fn)=>chain(fn(value)),
map:(fn)=>chain(Array.isArray(value)?value.map(fn):value),
filter:(fn)=>chain(Array.isArray(value)?value.filter(fn):value),
value:()=>value,
valueOf:()=>value,
toJSON:()=>value,
};
}
function createSignal(initial){
let value=initial;
const listeners=new Set();
return{
get:()=>value,
set(next){
if(Object.is(value,next))return;
value=next;
for(const fn of listeners)fn(value);
},
update(updater){
this.set(updater(value));
},
subscribe(listener){
listeners.add(listener);
return()=>{
listeners.delete(listener);
};
},
};
}
const MIME_BY_FORMAT={
png:'image/png',
jpeg:'image/jpeg',
webp:'image/webp',
gif:'image/gif',
avif:'image/avif',
heic:'image/heic',
svg:'image/svg+xml',
bmp:'image/bmp',
ico:'image/x-icon',
};
const FORMAT_BY_MIME={
'image/png':'png',
'image/jpeg':'jpeg',
'image/jpg':'jpeg',
'image/webp':'webp',
'image/gif':'gif',
'image/avif':'avif',
'image/heic':'heic',
'image/heif':'heic',
'image/svg+xml':'svg',
'image/bmp':'bmp',
'image/x-icon':'ico',
'image/vnd.microsoft.icon':'ico',
};
const HEIC_BRANDS=new Set(['heic','heix','hevc','hevx','mif1','msf1']);
const AVIF_BRANDS=new Set(['avif','avis']);
const DATA_URL_RE=/^data:([^;,]+)?((?:;[^;,=]+=[^;,]+)*)(;base64)?,([\s\S]*)$/i;
const asciiAt=(bytes,offset,len)=>{
if(bytes.length<offset+len)return'';
let out='';
for(let i=0;i<len;i++)out+=String.fromCharCode(bytes[offset+i]);
return out;
};
const toBytes=(input)=>{
if(input instanceof Uint8Array)return input;
if(input instanceof ArrayBuffer)return new Uint8Array(input);
if(typeof input==='string'){
const trimmed=input.trim();
if(trimmed.startsWith('<'))return new TextEncoder().encode(trimmed);
return fromBase64(trimmed);
}
return new Uint8Array(0);
};
function toBase64(input){
const bytes=
typeof input==='string'
?new TextEncoder().encode(input)
:input instanceof ArrayBuffer
?new Uint8Array(input)
:input;
const g=globalThis;
if(g.Buffer)return g.Buffer.from(bytes).toString('base64');
let bin='';
const chunk=0x8000;
for(let i=0;i<bytes.length;i+=chunk){
bin+=String.fromCharCode(...bytes.subarray(i,i+chunk));
}
return btoa(bin);
}
function fromBase64(base64){
const raw=String(base64??'').trim();
const commaIdx=raw.startsWith('data:')?raw.indexOf(','):-1;
const clean=(commaIdx!==-1?raw.slice(commaIdx+1):raw).replace(/\s+/g,'');
if(!clean)return new Uint8Array(0);
const g=globalThis;
if(g.Buffer){
const buf=g.Buffer.from(clean,'base64');
return new Uint8Array(buf.buffer,buf.byteOffset,buf.byteLength);
}
const bin=atob(clean);
const out=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
return out;
}
function base64UrlEncode(input){
return toBase64(input).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function base64UrlDecode(str){
const norm=String(str??'').replace(/-/g,'+').replace(/_/g,'/');
const padded=norm+'='.repeat((4-(norm.length%4))%4);
return new TextDecoder().decode(fromBase64(padded));
}
function detectImageFormat(input){
if(typeof input==='string'&&input.startsWith('data:')){
const parsed=parseDataUrl(input);
if(parsed){
const fromBytes=detectImageFormat(parsed.bytes);
if(fromBytes)return fromBytes;
const mimeFmt=FORMAT_BY_MIME[parsed.mimeType.toLowerCase()];
if(mimeFmt)return mimeFmt;
}
}
let bytes;
try{
bytes=toBytes(input);
}catch{
return null;
}
if(bytes.length<2)return null;
if(
bytes.length>=8&&
bytes[0]===0x89&&
bytes[1]===0x50&&
bytes[2]===0x4e&&
bytes[3]===0x47&&
bytes[4]===0x0d&&
bytes[5]===0x0a&&
bytes[6]===0x1a&&
bytes[7]===0x0a
){
return'png';
}
if(bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return'jpeg';
const sig6=asciiAt(bytes,0,6);
if(sig6==='GIF87a'||sig6==='GIF89a')return'gif';
if(asciiAt(bytes,0,4)==='RIFF'&&asciiAt(bytes,8,4)==='WEBP')return'webp';
if(bytes[0]===0x42&&bytes[1]===0x4d)return'bmp';
if(bytes.length>=4&&bytes[0]===0x00&&bytes[1]===0x00&&bytes[2]===0x01&&bytes[3]===0x00){
return'ico';
}
if(bytes.length>=12&&asciiAt(bytes,4,4)==='ftyp'){
const brand=asciiAt(bytes,8,4).toLowerCase();
if(AVIF_BRANDS.has(brand))return'avif';
if(HEIC_BRANDS.has(brand))return'heic';
for(let off=16;off+4<=Math.min(bytes.length,64);off+=4){
const compat=asciiAt(bytes,off,4).toLowerCase();
if(AVIF_BRANDS.has(compat))return'avif';
if(HEIC_BRANDS.has(compat))return'heic';
}
}
const head=new TextDecoder().decode(bytes.subarray(0,256)).trimStart().toLowerCase();
if(head.startsWith('<svg')||(head.startsWith('<?xml')&&head.includes('<svg')))return'svg';
return null;
}
function isImage(input,allowedFormats){
const fmt=detectImageFormat(input);
if(!fmt)return false;
return allowedFormats?.length?allowedFormats.includes(fmt):true;
}
const isHeic=(input)=>detectImageFormat(input)==='heic';
function getImageDimensions(input){
let bytes;
try{
bytes=toBytes(input);
}catch{
return null;
}
const format=detectImageFormat(bytes);
if(!format)return null;
const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
if(format==='png'&&bytes.length>=24){
return{format,width:view.getUint32(16,false),height:view.getUint32(20,false)};
}
if(format==='gif'&&bytes.length>=10){
return{format,width:view.getUint16(6,true),height:view.getUint16(8,true)};
}
if(format==='bmp'&&bytes.length>=26){
return{format,width:view.getUint32(18,true),height:Math.abs(view.getInt32(22,true))};
}
if(format==='webp'&&bytes.length>=30){
const chunk=asciiAt(bytes,12,4);
if(chunk==='VP8X'&&bytes.length>=30){
const w=1+(bytes[24]|(bytes[25]<<8)|(bytes[26]<<16));
const h=1+(bytes[27]|(bytes[28]<<8)|(bytes[29]<<16));
return{format,width:w,height:h};
}
if(chunk==='VP8L'&&bytes.length>=25){
const b0=bytes[21],b1=bytes[22],b2=bytes[23],b3=bytes[24];
const w=1+(((b1&0x3f)<<8)|b0);
const h=1+(((b3&0x0f)<<10)|(b2<<2)|((b1&0xc0)>>6));
return{format,width:w,height:h};
}
if(chunk==='VP8 '&&bytes.length>=30){
return{format,width:view.getUint16(26,true)&0x3fff,height:view.getUint16(28,true)&0x3fff};
}
}
if(format==='jpeg'){
let i=2;
while(i+8<bytes.length){
if(bytes[i]!==0xff)break;
const marker=bytes[i+1];
if(marker===0xd9||marker===0xda)break;
if(marker===0x01||(marker>=0xd0&&marker<=0xd8)){
i+=2;
continue;
}
const segLen=view.getUint16(i+2,false);
if(marker>=0xc0&&marker<=0xcf&&marker!==0xc4&&marker!==0xc8&&marker!==0xcc){
return{format,height:view.getUint16(i+5,false),width:view.getUint16(i+7,false)};
}
if(segLen<2)break;
i+=2+segLen;
}
}
return null;
}
function toDataUrl(input,mimeType){
if(typeof input==='string'&&input.startsWith('data:'))return input;
const bytes=
typeof input==='string'
?input.trim().startsWith('<')
?new TextEncoder().encode(input.trim())
:fromBase64(input)
:input instanceof ArrayBuffer
?new Uint8Array(input)
:input;
const detected=detectImageFormat(bytes);
const mime=mimeType||(detected?MIME_BY_FORMAT[detected]:'application/octet-stream');
return`data:${mime};base64,${toBase64(bytes)}`;
}
function parseDataUrl(dataUrl){
const match=String(dataUrl??'').match(DATA_URL_RE);
if(!match)return null;
const mimeType=match[1]||'text/plain';
const isBase64=Boolean(match[3]);
const payload=match[4]||'';
const bytes=isBase64?fromBase64(payload):new TextEncoder().encode(decodeURIComponent(payload));
const text=new TextDecoder().decode(bytes);
return{mimeType,isBase64,bytes,text};
}
async function imageToBase64(fileOrBlob,includePrefix=true){
const buf=await fileOrBlob.arrayBuffer();
const bytes=new Uint8Array(buf);
if(!includePrefix)return toBase64(bytes);
const detected=detectImageFormat(bytes);
const mime=fileOrBlob.type||(detected?MIME_BY_FORMAT[detected]:'application/octet-stream');
return`data:${mime};base64,${toBase64(bytes)}`;
}
function base64ToBlob(base64OrDataUrl,mimeType){
let mime=mimeType;
let bytes;
if(String(base64OrDataUrl).startsWith('data:')){
const parsed=parseDataUrl(base64OrDataUrl);
if(!parsed)throw new Error('Invalid DataURL');
bytes=parsed.bytes;
mime=mime||parsed.mimeType;
}else{
bytes=fromBase64(base64OrDataUrl);
}
if(!mime){
const fmt=detectImageFormat(bytes);
mime=fmt?MIME_BY_FORMAT[fmt]:'application/octet-stream';
}
const ab=new ArrayBuffer(bytes.byteLength);
new Uint8Array(ab).set(bytes);
return new Blob([ab],{type:mime});
}
const normalizeMime=(fmt='image/jpeg')=>{
if(fmt==='png'||fmt==='image/png')return'image/png';
if(fmt==='webp'||fmt==='image/webp')return'image/webp';
return'image/jpeg';
};
async function encodeBitmapToFormat(
bitmap,
{format='image/jpeg',quality=0.9,maxWidth,maxHeight,output='blob'}
){
let w=bitmap.width;
let h=bitmap.height;
if(maxWidth&&w>maxWidth){
h=Math.round((h*maxWidth)/w);
w=maxWidth;
}
if(maxHeight&&h>maxHeight){
w=Math.round((w*maxHeight)/h);
h=maxHeight;
}
const mime=normalizeMime(format);
let outBlob;
if(typeof OffscreenCanvas!=='undefined'){
const canvas=new OffscreenCanvas(w,h);
const ctx=canvas.getContext('2d');
ctx.drawImage(bitmap,0,0,w,h);
outBlob=await canvas.convertToBlob({type:mime,quality});
}else if(typeof document!=='undefined'){
const canvas=document.createElement('canvas');
canvas.width=w;
canvas.height=h;
const ctx=canvas.getContext('2d');
ctx.drawImage(bitmap,0,0,w,h);
outBlob=await new Promise((resolve,reject)=>{
canvas.toBlob((b)=>(b?resolve(b):reject(new Error('Canvas export failed'))),mime,quality);
});
}else{
throw new Error('convertImage requires a browser Canvas or OffscreenCanvas environment');
}
if(output==='base64')return imageToBase64(outBlob,false);
if(output==='dataUrl')return imageToBase64(outBlob,true);
return outBlob;
}
async function convertImage(
input,
options={}
){
if(typeof createImageBitmap!=='function'){
throw new Error('convertImage requires createImageBitmap in a browser runtime');
}
const blob=
input instanceof Blob
?input
:typeof input==='string'
?base64ToBlob(input)
:base64ToBlob(toDataUrl(input));
const bitmap=await createImageBitmap(blob);
try{
return await encodeBitmapToFormat(bitmap,options);
}finally{
bitmap.close?.();
}
}
async function heicToJpg(
input,
options={}
){
const{decoder,quality=0.92,maxWidth,maxHeight,output='blob'}=options;
const sourceBlob=
input instanceof Blob
?input
:typeof input==='string'
?base64ToBlob(input)
:base64ToBlob(toDataUrl(input));
if(decoder){
const bytes=new Uint8Array(await sourceBlob.arrayBuffer());
const decoded=await decoder(bytes);
return convertImage(decoded,{format:'image/jpeg',quality,maxWidth,maxHeight,output});
}
try{
return await convertImage(sourceBlob,{format:'image/jpeg',quality,maxWidth,maxHeight,output});
}catch{
const err=new Error(
'HEIC decoding is not natively supported in this runtime. Pass an external `decoder` (e.g. libheif/heic2any) or run in Safari/iOS.'
);
err.name='UnsupportedCodecError';
throw err;
}
}
const CRYPTO_URL_ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
const cryptoEncodeBytes=(input)=>{
const raw=
typeof input==='string'
?new TextEncoder().encode(input)
:input instanceof ArrayBuffer
?new Uint8Array(input)
:input;
const ab=new ArrayBuffer(raw.byteLength);
const view=new Uint8Array(ab);
view.set(raw);
return view;
};
const cryptoToHex=(bytes)=>
Array.from(bytes,(b)=>b.toString(16).padStart(2,'0')).join('');
const cryptoFromHex=(hex)=>{
const clean=hex.trim();
if(clean.length%2!==0||/[^0-9a-fA-F]/.test(clean))return null;
const ab=new ArrayBuffer(clean.length/2);
const out=new Uint8Array(ab);
for(let i=0;i<out.length;i++){
out[i]=parseInt(clean.slice(i*2,i*2+2),16);
}
return out;
};
const cryptoToB64=(bytes)=>{
const g=globalThis;
if(g.Buffer)return g.Buffer.from(bytes).toString('base64');
let bin='';
for(let i=0;i<bytes.length;i+=0x8000){
bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
}
return btoa(bin);
};
const cryptoFromB64=(b64)=>{
const norm=b64.replace(/-/g,'+').replace(/_/g,'/');
const pad=norm+'='.repeat((4-(norm.length%4))%4);
const g=globalThis;
const raw=g.Buffer
?g.Buffer.from(pad,'base64')
:Uint8Array.from(atob(pad),(ch)=>ch.charCodeAt(0));
const ab=new ArrayBuffer(raw.byteLength);
const view=new Uint8Array(ab);
view.set(raw);
return view;
};
const cryptoToB64Url=(bytes)=>
cryptoToB64(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const formatSigBytes=(bytes,encoding)=>{
if(encoding==='base64')return cryptoToB64(bytes);
if(encoding==='base64url')return cryptoToB64Url(bytes);
return cryptoToHex(bytes);
};
const decodeSigBytes=(sig,encoding)=>{
try{
if(encoding==='hex')return cryptoFromHex(sig);
return cryptoFromB64(sig);
}catch{
return null;
}
};
function requireSubtle(){
const c=globalThis.crypto;
if(!c?.subtle)throw new Error('Web Crypto subtle API is unavailable in this environment');
return c.subtle;
}
async function importHmacKey(secret,usage){
return requireSubtle().importKey(
'raw',
cryptoEncodeBytes(secret),
{name:'HMAC',hash:'SHA-256'},
false,
[usage]
);
}
async function hmacSha256(
data,
secret,
encoding='hex'
){
const key=await importHmacKey(secret,'sign');
const sig=await requireSubtle().sign('HMAC',key,cryptoEncodeBytes(data));
return formatSigBytes(new Uint8Array(sig),encoding);
}
async function verifyHmac(
data,
signature,
secret,
encoding='hex'
){
const sigBytes=decodeSigBytes(String(signature??''),encoding);
if(!sigBytes)return false;
const key=await importHmacKey(secret,'verify');
return requireSubtle().verify('HMAC',key,sigBytes,cryptoEncodeBytes(data));
}
async function deriveAesGcmKey(password,salt,usage){
const subtle=requireSubtle();
const baseKey=await subtle.importKey('raw',cryptoEncodeBytes(password),'PBKDF2',false,['deriveKey']);
return subtle.deriveKey(
{name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},
baseKey,
{name:'AES-GCM',length:256},
false,
[usage]
);
}
async function encryptText(plaintext,password){
const c=globalThis.crypto;
if(!c?.subtle||!c.getRandomValues)throw new Error('Web Crypto API is unavailable');
const salt=new Uint8Array(new ArrayBuffer(16));
const iv=new Uint8Array(new ArrayBuffer(12));
c.getRandomValues(salt);
c.getRandomValues(iv);
const key=await deriveAesGcmKey(password,salt,'encrypt');
const cipher=await c.subtle.encrypt({name:'AES-GCM',iv},key,cryptoEncodeBytes(plaintext));
return`v1.${cryptoToB64Url(salt)}.${cryptoToB64Url(iv)}.${cryptoToB64Url(new Uint8Array(cipher))}`;
}
async function decryptText(token,password){
const parts=String(token??'').split('.');
if(parts.length!==4||parts[0]!=='v1'){
throw new Error('Invalid encrypted token format');
}
const salt=cryptoFromB64(parts[1]);
const iv=cryptoFromB64(parts[2]);
const cipher=cryptoFromB64(parts[3]);
const key=await deriveAesGcmKey(password,salt,'decrypt');
const plain=await requireSubtle().decrypt({name:'AES-GCM',iv},key,cipher);
return new TextDecoder().decode(plain);
}
function canonicalSerialize(value,seen=new WeakSet()){
if(value===null)return'null';
const t=typeof value;
if(t==='string')return JSON.stringify(value);
if(t==='number'||t==='boolean')return Object.is(value,-0)?'0':String(value);
if(t==='undefined')return'"__undefined__"';
if(t==='bigint')return`"${String(value)}n"`;
if(value instanceof Date)return`"Date:${value.toISOString()}"`;
if(value instanceof RegExp)return`"RegExp:${String(value)}"`;
if(t==='object'){
if(seen.has(value))return'"__circular__"';
seen.add(value);
if(Array.isArray(value)){
return`[${value.map((item) => canonicalSerialize(item, seen)).join(',')}]`;
}
if(value instanceof Set){
const items=Array.from(value,(v)=>canonicalSerialize(v,seen)).sort();
return`Set[${items.join(',')}]`;
}
if(value instanceof Map){
const entries=Array.from(value.entries())
.map(([k,v])=>`${canonicalSerialize(k, seen)}:${canonicalSerialize(v, seen)}`)
.sort();
return`Map{${entries.join(',')}}`;
}
const keys=Object.keys(value).sort();
const pairs=keys.map((k)=>`${JSON.stringify(k)}:${canonicalSerialize((value                           )[k], seen)}`);
return`{${pairs.join(',')}}`;
}
return JSON.stringify(String(value));
}
async function hashObject(value){
const canonical=canonicalSerialize(value);
const hashBuffer=await requireSubtle().digest('SHA-256',cryptoEncodeBytes(canonical));
return cryptoToHex(new Uint8Array(hashBuffer));
}
function randomToken(length=21,alphabet=CRYPTO_URL_ALPHABET){
const len=Math.max(1,Math.trunc(length));
const chars=alphabet||CRYPTO_URL_ALPHABET;
const c=globalThis.crypto;
if(!c?.getRandomValues){
throw new Error('crypto.getRandomValues is unavailable in this environment');
}
const maxValid=256-(256%chars.length);
const buf=new Uint8Array(len*2);
let out='';
while(out.length<len){
c.getRandomValues(buf);
for(let i=0;i<buf.length&&out.length<len;i++){
if(buf[i]<maxValid)out+=chars[buf[i]%chars.length];
}
}
return out;
}
async function verifyJwt(
token,
secret,
{checkExpiry=true,clockToleranceSec=0}={}
){
const parts=String(token??'').split('.');
if(parts.length!==3||!parts[0]||!parts[1]||!parts[2]){
return{valid:false,expired:false,reason:'MALFORMED_TOKEN'};
}
try{
const header=JSON.parse(new TextDecoder().decode(cryptoFromB64(parts[0])));
const payload=JSON.parse(new TextDecoder().decode(cryptoFromB64(parts[1])))
;
if(header.alg!=='HS256'){
return{valid:false,expired:false,reason:'UNSUPPORTED_ALG',header,payload};
}
const sigOk=await verifyHmac(`${parts[0]}.${parts[1]}`,parts[2],secret,'base64url');
if(!sigOk){
return{valid:false,expired:false,reason:'INVALID_SIGNATURE',header,payload};
}
const nowSec=Math.floor(Date.now()/1000);
const tol=Math.max(0,clockToleranceSec);
if(checkExpiry&&typeof payload.exp==='number'&&nowSec-tol>=payload.exp){
return{valid:false,expired:true,reason:'TOKEN_EXPIRED',header,payload};
}
if(checkExpiry&&typeof payload.nbf==='number'&&nowSec+tol<payload.nbf){
return{valid:false,expired:false,reason:'TOKEN_NOT_ACTIVE',header,payload};
}
return{valid:true,expired:false,header,payload};
}catch{
return{valid:false,expired:false,reason:'INVALID_JSON'};
}
}
const streamEncodeBytes=(input)=>{
const raw=
typeof input==='string'
?new TextEncoder().encode(input)
:input instanceof ArrayBuffer
?new Uint8Array(input)
:input;
const ab=new ArrayBuffer(raw.byteLength);
const view=new Uint8Array(ab);
view.set(raw);
return view;
};
const streamToB64=(bytes)=>{
const g=globalThis;
if(g.Buffer)return g.Buffer.from(bytes).toString('base64');
let bin='';
for(let i=0;i<bytes.length;i+=0x8000){
bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
}
return btoa(bin);
};
const streamFromB64=(b64)=>{
const g=globalThis;
const raw=g.Buffer
?g.Buffer.from(b64,'base64')
:Uint8Array.from(atob(b64),(ch)=>ch.charCodeAt(0));
const ab=new ArrayBuffer(raw.byteLength);
const view=new Uint8Array(ab);
view.set(raw);
return view;
};
async function streamToBytes(stream){
const reader=stream.getReader();
const chunks=[];
let total=0;
try{
while(true){
const{done,value}=await reader.read();
if(done)break;
if(value&&value.byteLength>0){
chunks.push(value);
total+=value.byteLength;
}
}
}finally{
reader.releaseLock();
}
const merged=new Uint8Array(total);
let offset=0;
for(let i=0;i<chunks.length;i++){
merged.set(chunks[i],offset);
offset+=chunks[i].byteLength;
}
return merged;
}
async function streamToText(stream){
const reader=stream.getReader();
const decoder=new TextDecoder();
let out='';
try{
while(true){
const{done,value}=await reader.read();
if(done)break;
if(typeof value==='string')out+=value;
else if(value)out+=decoder.decode(value,{stream:true});
}
out+=decoder.decode();
}finally{
reader.releaseLock();
}
return out;
}
async function compressText(
input,
{format='gzip',output='base64'}={}
){
const CS=(globalThis).CompressionStream;
if(typeof CS!=='function'){
throw new Error('CompressionStream is unavailable in this runtime');
}
const bytes=streamEncodeBytes(input);
const src=new ReadableStream({
start(controller){
controller.enqueue(bytes);
controller.close();
},
});
const compressed=await streamToBytes(src.pipeThrough(new CS(format)));
return output==='bytes'?compressed:streamToB64(compressed);
}
async function decompressText(
input,
{format='gzip'}={}
){
const DS=(globalThis).DecompressionStream;
if(typeof DS!=='function'){
throw new Error('DecompressionStream is unavailable in this runtime');
}
const bytes=typeof input==='string'?streamFromB64(input):streamEncodeBytes(input);
const src=new ReadableStream({
start(controller){
controller.enqueue(bytes);
controller.close();
},
});
return streamToText(src.pipeThrough(new DS(format)));
}
async function*streamLines(
stream
){
const reader=stream.getReader();
const decoder=new TextDecoder();
let buffer='';
try{
while(true){
const{done,value}=await reader.read();
if(done)break;
const chunk=typeof value==='string'?value:value?decoder.decode(value,{stream:true}):'';
buffer+=chunk;
const lines=buffer.split(/\r?\n/);
buffer=lines.pop()??'';
for(let i=0;i<lines.length;i++){
yield lines[i];
}
}
buffer+=decoder.decode();
if(buffer.length>0)yield buffer;
}finally{
reader.releaseLock();
}
}
class ApiError extends Error{
status;
statusText;
url;
method;
code;
data;
durationMs;
causeError;
constructor(
message,
info
={}
){
super(message);
this.name='ApiError';
this.status=info.status??0;
this.statusText=info.statusText??'';
this.url=info.url??'';
this.method=info.method??'GET';
this.code=info.code??(info.status?`HTTP_${info.status}`:'NETWORK_ERROR');
this.data=info.data;
this.durationMs=info.durationMs??0;
this.causeError=info.causeError;
}
}
const WEB_HTML_ESC_MAP={
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;',
};
const WEB_RAW_TPL_RE=/\{\{\{\s*([^}]+?)\s*\}\}\}/g;
const WEB_ESC_TPL_RE=/\{\{\s*([^}]+?)\s*\}\}/g;
const WEB_SCRIPT_TAG_RE=/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const WEB_DEFAULT_RETRY_STATUSES=new Set([408,425,429,500,502,503,504]);
let WEB_TOAST_SEQ=0;
const WEB_ACTIVE_TOASTS=new Map();
const WEB_HTML_CACHE=new Map();
const WEB_GLOBAL_INFLIGHT=new Map();
const webEscapeHtml=(val)=>
val.replace(/[&<>"']/g,(ch)=>WEB_HTML_ESC_MAP[ch]??ch);
const webFormatTemplateVal=(val)=>{
if(val==null)return'';
if(typeof val==='object'){
try{
return JSON.stringify(val);
}catch{
return String(val);
}
}
return String(val);
};
function renderHtmlTemplate(
template,
data={},
{escapeValues=true,fallback=''}={}
){
const safeTpl=String(template??'').replace(WEB_SCRIPT_TAG_RE,'');
const resolveVal=(path,raw)=>{
const val=baseGet(data,path.trim(),undefined);
if(val===undefined||val===null)return fallback;
const str=webFormatTemplateVal(val);
return!raw&&escapeValues?webEscapeHtml(str):str;
};
return safeTpl
.replace(WEB_RAW_TPL_RE,(_,path)=>resolveVal(path,true))
.replace(WEB_ESC_TPL_RE,(_,path)=>resolveVal(path,false));
}
function getToastPositionStyles(pos){
if(typeof pos!=='string'){
const css=[
'position:fixed',
'display:flex',
'flex-direction:column',
'gap:10px',
'pointer-events:none',
pos.top?`top:${pos.top}`:'',
pos.right?`right:${pos.right}`:'',
pos.bottom?`bottom:${pos.bottom}`:'',
pos.left?`left:${pos.left}`:'',
pos.transform?`transform:${pos.transform}`:'',
]
.filter(Boolean)
.join(';');
return{key:`custom:${css}`,cssText:css};
}
const map={
'top-right':'position:fixed;top:16px;right:16px;display:flex;flex-direction:column;gap:10px;align-items:flex-end;pointer-events:none;',
'top-left':'position:fixed;top:16px;left:16px;display:flex;flex-direction:column;gap:10px;align-items:flex-start;pointer-events:none;',
'top-center':'position:fixed;top:16px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:10px;align-items:center;pointer-events:none;',
'bottom-right':'position:fixed;bottom:16px;right:16px;display:flex;flex-direction:column-reverse;gap:10px;align-items:flex-end;pointer-events:none;',
'bottom-left':'position:fixed;bottom:16px;left:16px;display:flex;flex-direction:column-reverse;gap:10px;align-items:flex-start;pointer-events:none;',
'bottom-center':'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column-reverse;gap:10px;align-items:center;pointer-events:none;',
};
return{key:pos,cssText:map[pos]||map['top-right']};
}
function buildDefaultToastHtml(options,data){
const type=options.type??'info';
const accents={
error:{border:'#ef4444',badge:'#991b1b',label:'ERROR'},
success:{border:'#22c55e',badge:'#166534',label:'OK'},
warning:{border:'#f59e0b',badge:'#92400e',label:'WARN'},
info:{border:'#3b82f6',badge:'#1e40af',label:'INFO'},
};
const a=accents[type]||accents.info;
const title=webEscapeHtml(String(options.title??data.title??a.label));
const msg=webEscapeHtml(String(options.message??data.message??''));
const statusTag=data.status?`<span style="font-size:11px;opacity:.85;margin-left:6px;">#${webEscapeHtml(String(data.status))}</span>`:'';
const closeBtn=
options.closable!==false
?`<button type="button" data-ft-toast-close aria-label="Close" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:16px;line-height:1;padding:0 0 0 10px;">&times;</button>`
:'';
return`<div style="min-width:260px;max-width:420px;background:#0f172a;color:#f8fafc;border:1px solid ${a.border};border-left:4px solid ${a.border};border-radius:8px;padding:12px 14px;box-shadow:0 10px 25px rgba(0,0,0,.35);font-family:system-ui,-apple-system,sans-serif;font-size:13px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:auto;"><div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;font-weight:700;margin-bottom:4px;"><span style="background:${a.badge};color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;margin-right:8px;">${a.label}</span><span>${title}</span>${statusTag}</div>${msg ? `<div style="color:#cbd5e1;word-break:break-word;line-height:1.4;">${msg}</div>` : ''}</div>${closeBtn}</div>`;
}
function dismissToast(id){
const entry=WEB_ACTIVE_TOASTS.get(id);
if(!entry)return false;
WEB_ACTIVE_TOASTS.delete(id);
if(entry.timer)clearTimeout(entry.timer);
if(entry.el&&typeof entry.el.remove==='function'){
const container=entry.el.parentNode;
entry.el.remove();
if(container&&container.childNodes&&container.childNodes.length===0&&typeof container.remove==='function'){
container.remove();
}
}
if(entry.onClose)entry.onClose(id);
return true;
}
function clearToasts(position){
let cleared=0;
for(const[id,entry]of Array.from(WEB_ACTIVE_TOASTS.entries())){
if(position&&entry.el?.parentNode?.getAttribute?.('data-ft-toast-pos')!==position)continue;
if(dismissToast(id))cleared++;
}
return cleared;
}
async function showToast(options={}){
const id=`ft-toast-${++WEB_TOAST_SEQ}`;
const data=options.data??{};
const position=options.position??'top-right';
const posMeta=getToastPositionStyles(position);
const duration=options.duration??4500;
const doFetch=options.fetchImpl??globalThis.fetch;
let templateHtml=options.html;
if(!templateHtml&&options.htmlUrl){
const cached=WEB_HTML_CACHE.get(options.htmlUrl);
if(cached!==undefined){
templateHtml=cached;
}else if(typeof doFetch==='function'){
const res=await doFetch(options.htmlUrl);
if(!res.ok)throw new Error(`Failed to load toast HTML template from ${options.htmlUrl} (${res.status})`);
templateHtml=await res.text();
WEB_HTML_CACHE.set(options.htmlUrl,templateHtml);
}
}
const renderedHtml=templateHtml
?renderHtmlTemplate(templateHtml,data,{escapeValues:options.escapeValues??true})
:buildDefaultToastHtml(options,data);
const gDoc=(globalThis).document;
if(gDoc&&gDoc.body){
let container=gDoc.querySelector?.(`[data-ft-toast-pos="${posMeta.key}"]`);
if(!container){
container=gDoc.createElement('div');
container.setAttribute('data-ft-toast-pos',posMeta.key);
container.style.cssText=`${posMeta.cssText}z-index:${options.zIndex ?? 99999};`;
gDoc.body.appendChild(container);
}
const maxVis=Math.max(1,options.maxVisible??5);
while(container.childNodes.length>=maxVis&&container.firstChild){
const oldestId=container.firstChild.getAttribute?.('data-ft-toast-id');
if(oldestId)dismissToast(oldestId);
else container.firstChild.remove();
}
const wrapper=gDoc.createElement('div');
wrapper.setAttribute('data-ft-toast-id',id);
if(options.className)wrapper.className=options.className;
wrapper.style.pointerEvents='auto';
wrapper.innerHTML=renderedHtml;
const closeNodes=wrapper.querySelectorAll?.('[data-ft-toast-close]')??[];
for(let i=0;i<closeNodes.length;i++){
closeNodes[i].addEventListener?.('click',()=>dismissToast(id));
}
container.appendChild(wrapper);
const timer=duration>0?setTimeout(()=>dismissToast(id),duration):undefined;
WEB_ACTIVE_TOASTS.set(id,{el:wrapper,timer,onClose:options.onClose});
}else{
WEB_ACTIVE_TOASTS.set(id,{onClose:options.onClose});
}
if(options.onRender){
options.onRender({id,html:renderedHtml,position:posMeta.key,data});
}
return{
id,
html:renderedHtml,
position:posMeta.key,
close:()=>{
dismissToast(id);
},
};
}
function buildRequestUrl(rawUrl,baseUrl,params){
const combined=
baseUrl&&!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(rawUrl)
?`${baseUrl.replace(/\/+$/, '')}/${rawUrl.replace(/^\/+/, '')}`
:rawUrl;
if(!params||!Object.keys(params).length)return combined;
const sp=new URLSearchParams();
for(const[k,v]of Object.entries(params)){
if(v===undefined||v===null)continue;
if(Array.isArray(v)){
for(const item of v)if(item!=null)sp.append(k,String(item));
}else{
sp.append(k,String(v));
}
}
const qs=sp.toString();
if(!qs)return combined;
return`${combined}${combined.includes('?') ? '&' : '?'}${qs}`;
}
function headersToObject(headers){
const out={};
headers.forEach((v,k)=>{
out[k.toLowerCase()]=v;
});
return out;
}
async function parseApiResponseBody(res,responseType){
if(responseType==='raw')return res;
if(res.status===204||res.status===205)return undefined;
if(responseType==='bytes')return new Uint8Array(await res.arrayBuffer());
if(responseType==='blob')return res.blob();
if(responseType==='text')return res.text();
const text=await res.text();
if(!text)return undefined;
const ct=res.headers.get('content-type')||'';
if(responseType==='json'||ct.includes('application/json')||ct.includes('+json')){
try{
return JSON.parse(text);
}catch(err){
if(responseType==='json')throw err;
}
}
try{
return JSON.parse(text);
}catch{
return text;
}
}
async function triggerErrorToast(err,cfg){
const opt=typeof cfg==='object'?cfg:{};
if(opt.when&&!opt.when(err))return;
const mapped=opt.mapError?opt.mapError(err):{};
const data={
status:err.status,
statusText:err.statusText,
message:err.message,
code:err.code,
url:err.url,
method:err.method,
durationMs:err.durationMs,
timestamp:new Date().toISOString(),
response:err.data,
...(opt.data??{}),
...mapped,
};
const html=typeof opt.html==='function'?opt.html(err):opt.html;
await showToast({
...opt,
type:opt.type??'error',
title:opt.title??(err.status?`API Error (${err.status})`:'Request Failed'),
message:opt.message??err.message,
html,
data,
});
}
function normalizeRetryPolicy(retryOpt){
if(retryOpt===undefined||retryOpt===0||retryOpt===1)return null;
if(typeof retryOpt==='number')return{attempts:retryOpt};
if((retryOpt.attempts??1)<=1&&!retryOpt.retryWhen)return null;
return retryOpt;
}
function resolveCacheConfig(
cacheOpt,
method,
url
){
if(!cacheOpt)return null;
const upperMethod=method.toUpperCase();
if(typeof cacheOpt==='boolean'){
if(upperMethod!=='GET'&&upperMethod!=='HEAD')return null;
return{store:createCache({maxSize:200}),key:`${upperMethod}:${url}`};
}
if('get'in cacheOpt&&typeof cacheOpt.get==='function'&&'set'in cacheOpt){
if(upperMethod!=='GET'&&upperMethod!=='HEAD')return null;
return{store:cacheOpt,key:`${upperMethod}:${url}`};
}
const cfg=cacheOpt;
if(cfg.enabled===false)return null;
const allowed=(cfg.methods??['GET','HEAD']).map((m)=>m.toUpperCase());
if(!allowed.includes(upperMethod))return null;
const store=cfg.store??createCache({ttl:cfg.ttl,maxSize:cfg.maxSize??200});
return{store,key:cfg.key??`${upperMethod}:${url}`,ttl:cfg.ttl};
}
function executeApiRequest(
url,
options={},
inflightMap=WEB_GLOBAL_INFLIGHT
){
const method=(options.method??'GET').toUpperCase();
const fullUrl=buildRequestUrl(url,options.baseUrl,options.params);
const startedAt=performance.now();
const doFetch=options.fetchImpl??globalThis.fetch;
if(typeof doFetch!=='function'){
return Promise.reject(
new ApiError('Fetch API is unavailable in this environment',{url:fullUrl,method,code:'NO_FETCH'})
);
}
const cacheCfg=resolveCacheConfig(options.cache,method,fullUrl);
if(cacheCfg){
const cached=cacheCfg.store.get(cacheCfg.key);
if(cached){
const hit={...cached,fromCache:true,durationMs:0};
if(options.onResponse){
options.onResponse({
url:fullUrl,
response:new Response(null,{status:hit.status,statusText:hit.statusText}),
data:hit.data,
fromCache:true,
durationMs:0,
});
}
return Promise.resolve(hit);
}
}
const useDedupe=options.dedupe??(method==='GET'||method==='HEAD');
const dedupeKey=`${method}:${fullUrl}`;
if(useDedupe&&inflightMap.has(dedupeKey)){
return inflightMap.get(dedupeKey);
}
const runPromise=(async()=>{
try{
const resolvedHeaders=
typeof options.headers==='function'?await options.headers():{...(options.headers??{})};
let bodyPayload;
if(options.body!==undefined&&options.body!==null){
if(isPlainObject(options.body)||Array.isArray(options.body)){
bodyPayload=JSON.stringify(options.body);
const hasContentType=Object.keys(resolvedHeaders).some((k)=>k.toLowerCase()==='content-type');
if(!hasContentType)resolvedHeaders['Content-Type']='application/json';
}else{
bodyPayload=options.body;
}
}
const init={
method,
headers:resolvedHeaders,
body:method==='GET'||method==='HEAD'?undefined:bodyPayload,
credentials:options.credentials,
mode:options.mode,
};
if(options.onRequest)await options.onRequest({url:fullUrl,init});
const runOnce=async()=>{
const timeoutMs=options.timeoutMs??15000;
const signal=timeoutMs>0?withTimeoutSignal(timeoutMs,options.signal):options.signal;
let res;
try{
res=await doFetch(fullUrl,{...init,signal});
}catch(err){
const isTimeout=
(err instanceof Error&&(err.name==='TimeoutError'||err.name==='AbortError'))||
Boolean(options.signal?.aborted);
throw new ApiError(err instanceof Error?err.message:String(err),{
url:fullUrl,
method,
code:isTimeout?'TIMEOUT_OR_ABORT':'NETWORK_ERROR',
durationMs:Number((performance.now()-startedAt).toFixed(2)),
causeError:err,
});
}
const parsedData=await parseApiResponseBody(res,options.responseType);
const durationMs=Number((performance.now()-startedAt).toFixed(2));
if(!res.ok){
const msgFromBody=
isPlainObject(parsedData)&&typeof parsedData.message==='string'
?parsedData.message
:typeof parsedData==='string'&&parsedData
?parsedData
:`Request failed with status ${res.status}${res.statusText ? `${res.statusText}` : ''}`;
throw new ApiError(msgFromBody,{
status:res.status,
statusText:res.statusText,
url:fullUrl,
method,
data:parsedData,
durationMs,
});
}
const wrapped={
data:parsedData,
status:res.status,
statusText:res.statusText,
headers:headersToObject(res.headers),
url:res.url||fullUrl,
fromCache:false,
durationMs,
};
if(options.onResponse){
options.onResponse({url:fullUrl,response:res,data:parsedData,fromCache:false,durationMs});
}
return wrapped;
};
const retryPolicy=normalizeRetryPolicy(options.retry);
const shouldRetryAttempt=(err,attempt)=>{
if(!retryPolicy)return false;
if(retryPolicy.retryWhen)return retryPolicy.retryWhen(err,attempt);
if(err instanceof ApiError){
if(err.code==='NETWORK_ERROR')return true;
const retryStatuses=new Set(retryPolicy.retryOnStatuses??Array.from(WEB_DEFAULT_RETRY_STATUSES));
return retryStatuses.has(err.status);
}
return true;
};
let response;
if(!retryPolicy){
response=await runOnce();
}else{
const maxAttempts=Math.max(1,retryPolicy.attempts??3);
const baseDelay=retryPolicy.delay??250;
const backoff=retryPolicy.backoff??2;
let lastErr;
let resolvedResp;
for(let attempt=1;attempt<=maxAttempts;attempt++){
try{
resolvedResp=await runOnce();
break;
}catch(err){
lastErr=err;
if(attempt>=maxAttempts||!shouldRetryAttempt(err,attempt))throw err;
const waitMs=baseDelay*backoff**(attempt-1);
if(retryPolicy.onRetry)retryPolicy.onRetry(err,attempt,waitMs);
if(waitMs>0)await new Promise((r)=>setTimeout(r,waitMs));
}
}
if(resolvedResp===undefined)throw lastErr;
response=resolvedResp;
}
if(cacheCfg){
cacheCfg.store.set(cacheCfg.key,response,cacheCfg.ttl);
}
return response;
}catch(err){
const apiErr=
err instanceof ApiError
?err
:new ApiError(err instanceof Error?err.message:String(err),{url:fullUrl,method,causeError:err});
if(options.onError)await options.onError(apiErr);
if(options.errorToast)await triggerErrorToast(apiErr,options.errorToast);
throw apiErr;
}finally{
if(useDedupe)inflightMap.delete(dedupeKey);
}
})();
if(useDedupe)inflightMap.set(dedupeKey,runPromise);
return runPromise;
}
async function apiRequest(url,options={}){
const res=await executeApiRequest(url,options);
return res.data;
}
async function fetchJson(url,options={}){
const res=await executeApiRequest(url,{responseType:'json',...options});
return res.data;
}
function createApiClient(
defaults={}
){
const store=
typeof defaults.cache==='object'&&defaults.cache!==null&&'get'in defaults.cache
?(defaults.cache)
:createCache({ttl:defaults.cacheTtl??30000,maxSize:defaults.cacheMaxSize??250});
const cacheIndexKeys=new Set();
const inflightMap=new Map();
const trackedStore={
get:(k)=>store.get(k),
set:(k,v,ttl)=>{
cacheIndexKeys.add(k);
store.set(k,v,ttl);
},
has:(k)=>store.has(k),
delete:(k)=>{
cacheIndexKeys.delete(k);
return store.delete(k);
},
clear:()=>{
cacheIndexKeys.clear();
store.clear();
},
get size(){
return store.size;
},
};
const mergeOptions=(perCall={})=>{
const defH=defaults.headers;
const callH=perCall.headers;
const mergedHeaders=
typeof defH==='function'||typeof callH==='function'
?async()=>({
...(typeof defH==='function'?await defH():defH??{}),
...(typeof callH==='function'?await callH():callH??{}),
})
:{...(defH??{}),...(callH??{})};
const cacheOpt=
perCall.cache===false
?false
:perCall.cache&&typeof perCall.cache==='object'&&!('get'in perCall.cache)
?{store:trackedStore,...(perCall.cache)}
:perCall.cache===true
?{store:trackedStore,ttl:defaults.cacheTtl}
:defaults.cache===false
?false
:{store:trackedStore,ttl:defaults.cacheTtl};
const mergedToast=
perCall.errorToast===false
?false
:typeof perCall.errorToast==='object'&&typeof defaults.errorToast==='object'
?{...defaults.errorToast,...perCall.errorToast}
:perCall.errorToast??defaults.errorToast;
return{
...defaults,
...perCall,
headers:mergedHeaders,
cache:cacheOpt,
errorToast:mergedToast,
};
};
const requestWithMeta=(url,options={})=>
executeApiRequest(url,mergeOptions(options),inflightMap);
const request=async(url,options={})=>{
const res=await requestWithMeta(url,options);
return res.data;
};
return{
request,
requestWithMeta,
get:(url,options={})=>
request(url,{...options,method:'GET'}),
post:(url,body,options={})=>
request(url,{...options,method:'POST',body}),
put:(url,body,options={})=>
request(url,{...options,method:'PUT',body}),
patch:(url,body,options={})=>
request(url,{...options,method:'PATCH',body}),
delete:(url,options={})=>
request(url,{...options,method:'DELETE'}),
clearCache:()=>trackedStore.clear(),
invalidateCache:(matcher)=>{
let count=0;
const matchFn=
typeof matcher==='function'
?matcher
:matcher instanceof RegExp
?(k)=>matcher.test(k)
:(k)=>k.includes(matcher);
for(const k of Array.from(cacheIndexKeys)){
if(matchFn(k)&&trackedStore.delete(k))count++;
}
return count;
},
get cache(){
return trackedStore;
},
};
}
function matchUrlPattern(pattern,url){
const cleanUrl=String(url??'');
const UP=(globalThis).URLPattern;
if(typeof UP==='function'){
try{
const isFull=/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(pattern);
const matcher=new UP(isFull?pattern:{pathname:pattern});
const res=matcher.exec(cleanUrl,'http://localhost');
if(!res)return{matched:false,params:{},url:cleanUrl};
return{matched:true,params:{...(res.pathname?.groups??{})},url:cleanUrl};
}catch{
}
}
let pathname=cleanUrl;
try{
if(/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(cleanUrl))pathname=new URL(cleanUrl).pathname;
else pathname=cleanUrl.split(/[?#]/)[0];
}catch{
pathname=cleanUrl.split(/[?#]/)[0];
}
const paramNames=[];
const regexSrc=pattern
.replace(/([.+?^=!:${}()|[\]/\\])/g,(m)=>(m===':'||m==='*'?m:`\\${m}`))
.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g,(_,name)=>{
paramNames.push(name);
return'([^/]+)';
})
.replace(/\*/g,()=>{
paramNames.push('wildcard');
return'(.*)';
});
const match=new RegExp(`^${regexSrc}$`).exec(pathname);
if(!match)return{matched:false,params:{},url:cleanUrl};
const params={};
for(let i=0;i<paramNames.length;i++)params[paramNames[i]]=match[i+1];
return{matched:true,params,url:cleanUrl};
}
async function copyText(text){
const val=String(text??'');
const nav=(globalThis).navigator;
if(nav?.clipboard?.writeText){
try{
await nav.clipboard.writeText(val);
return true;
}catch{
}
}
const doc=(globalThis).document;
if(doc?.body&&typeof doc.execCommand==='function'){
const ta=doc.createElement('textarea');
ta.value=val;
ta.style.cssText='position:fixed;left:-9999px;top:-9999px;opacity:0;';
doc.body.appendChild(ta);
ta.select();
try{
return Boolean(doc.execCommand('copy'));
}catch{
return false;
}finally{
ta.remove();
}
}
return false;
}
async function readClipboard(){
const nav=(globalThis).navigator;
if(!nav?.clipboard?.readText)return null;
try{
return await nav.clipboard.readText();
}catch{
return null;
}
}
function createBroadcast(channelName){
const BC=(globalThis).BroadcastChannel;
const channel=typeof BC==='function'?new BC(channelName):null;
return{
post(message){
channel?.postMessage(message);
},
onMessage(handler){
if(!channel)return()=>{};
const listener=(ev)=>handler(ev.data,ev);
channel.addEventListener('message',listener);
return()=>channel.removeEventListener('message',listener);
},
close(){
channel?.close();
},
};
}
function createStorage(
namespace='ft',
{storage='local',defaultTtlMs}={}
){
const mem=new Map();
const memBackend={
getItem:(k)=>(mem.has(k)?mem.get(k):null),
setItem:(k,v)=>{
mem.set(k,v);
},
removeItem:(k)=>{
mem.delete(k);
},
clear:()=>mem.clear(),
get length(){
return mem.size;
},
key:(idx)=>Array.from(mem.keys())[idx]??null,
};
let backend=memBackend;
if(typeof storage==='object'&&storage!==null){
backend=storage;
}else{
try{
const g=globalThis;
const picked=storage==='session'?g.sessionStorage:g.localStorage;
if(picked){
const probe='__ft_probe__';
picked.setItem(probe,'1');
picked.removeItem(probe);
backend=picked;
}
}catch{
backend=memBackend;
}
}
const prefix=namespace?`${namespace}:`:'';
const fullKey=(k)=>`${prefix}${k}`;
const readRecord=(key)=>{
try{
const raw=backend.getItem(fullKey(key));
if(raw===null)return{hit:false};
const parsed=JSON.parse(raw);
if(parsed&&typeof parsed==='object'&&'v'in parsed){
if(parsed.exp!=null&&Date.now()>=parsed.exp){
backend.removeItem(fullKey(key));
return{hit:false};
}
return{hit:true,value:parsed.v};
}
return{hit:true,value:parsed};
}catch{
return{hit:false};
}
};
return{
get(key,fallback){
const rec=readRecord(key);
return rec.hit?rec.value:fallback;
},
set(key,value,ttlMs=defaultTtlMs){
const exp=ttlMs!=null?Date.now()+Math.max(0,ttlMs):null;
const payload=JSON.stringify({v:value,exp});
try{
backend.setItem(fullKey(key),payload);
}catch{
memBackend.setItem(fullKey(key),payload);
}
},
has:(key)=>readRecord(key).hit,
remove(key){
backend.removeItem(fullKey(key));
},
keys(){
const out=[];
for(let i=0;i<backend.length;i++){
const k=backend.key(i);
if(k&&(!prefix||k.startsWith(prefix))){
const shortKey=prefix?k.slice(prefix.length):k;
if(readRecord(shortKey).hit)out.push(shortKey);
}
}
return out;
},
clear(){
const owned=this.keys();
for(let i=0;i<owned.length;i++)backend.removeItem(fullKey(owned[i]));
},
};
}
function downloadFile(
data,
filename,
mimeType
){
const doc=(globalThis).document;
if(!doc?.body||typeof URL==='undefined'||typeof URL.createObjectURL!=='function'||typeof Blob==='undefined'){
return false;
}
const lower=String(filename??'').toLowerCase();
const inferredMime=
mimeType??
(lower.endsWith('.json')
?'application/json;charset=utf-8'
:lower.endsWith('.csv')
?'text/csv;charset=utf-8'
:lower.endsWith('.svg')
?'image/svg+xml'
:typeof data==='string'
?'text/plain;charset=utf-8'
:'application/octet-stream');
let blob;
if(data instanceof Blob){
blob=data;
}else if(data instanceof Uint8Array){
const ab=new ArrayBuffer(data.byteLength);
new Uint8Array(ab).set(data);
blob=new Blob([ab],{type:inferredMime});
}else{
blob=new Blob([data],{type:inferredMime});
}
const url=URL.createObjectURL(blob);
const link=doc.createElement('a');
link.href=url;
link.download=filename||'download';
link.style.display='none';
doc.body.appendChild(link);
link.click();
link.remove();
setTimeout(()=>URL.revokeObjectURL(url),1000);
return true;
}
function coerceFormScalar(val){
if(typeof val!=='string')return val;
if(val==='true')return true;
if(val==='false')return false;
if(val==='null')return null;
if(val!==''&&!Number.isNaN(Number(val))&&/^-?\d+(?:\.\d+)?$/.test(val.trim())){
return Number(val);
}
return val;
}
function formToObject(
source,
{coerce=false}={}
){
const entries=
typeof FormData!=='undefined'&&source instanceof FormData
?(source)
:typeof(source)?.nodeName==='string'&&typeof FormData!=='undefined'
?(new FormData(source))
:(source);
const out={};
for(const[rawKey,rawVal]of entries||[]){
const isExplicitArray=rawKey.endsWith('[]');
const cleanKey=isExplicitArray?rawKey.slice(0,-2):rawKey;
const parts=cleanKey.split('.').filter(Boolean);
if(!parts.length||parts.some((p)=>!isSafeKey(p)))continue;
const val=coerce?coerceFormScalar(rawVal):rawVal;
let cur=out;
for(let i=0;i<parts.length-1;i++){
const k=parts[i];
if(!isPlainObject(cur[k]))cur[k]={};
cur=cur[k];
}
const leaf=parts[parts.length-1];
if(isExplicitArray){
if(!Array.isArray(cur[leaf]))cur[leaf]=[];
(cur[leaf]).push(val);
}else if(leaf in cur){
if(Array.isArray(cur[leaf]))(cur[leaf]).push(val);
else cur[leaf]=[cur[leaf],val];
}else{
cur[leaf]=val;
}
}
return out;
}
function objectToFormData(obj,form,prefix=''){
const fd=form??new FormData();
if(!obj||typeof obj!=='object')return fd;
for(const[key,val]of Object.entries(obj)){
if(!isSafeKey(key)||val===undefined)continue;
const fieldKey=prefix?`${prefix}.${key}`:key;
if(val===null){
fd.append(fieldKey,'');
}else if(typeof Blob!=='undefined'&&val instanceof Blob){
fd.append(fieldKey,val);
}else if(Array.isArray(val)){
for(let i=0;i<val.length;i++){
const item=val[i];
if(item===undefined)continue;
if(typeof Blob!=='undefined'&&item instanceof Blob)fd.append(`${fieldKey}[]`,item);
else if(isPlainObject(item))objectToFormData(item,fd,`${fieldKey}[${i}]`);
else fd.append(`${fieldKey}[]`,item===null?'':String(item));
}
}else if(val instanceof Date){
fd.append(fieldKey,val.toISOString());
}else if(isPlainObject(val)){
objectToFormData(val,fd,fieldKey);
}else{
fd.append(fieldKey,String(val));
}
}
return fd;
}
function parseCookies(cookieHeader=''){
const out={};
const raw=String(cookieHeader??'');
if(!raw.trim())return out;
const parts=raw.split(';');
for(let i=0;i<parts.length;i++){
const part=parts[i].trim();
if(!part)continue;
const eq=part.indexOf('=');
if(eq<=0)continue;
const key=part.slice(0,eq).trim();
if(!isSafeKey(key))continue;
let val=part.slice(eq+1).trim();
if(val.startsWith('"')&&val.endsWith('"')&&val.length>=2)val=val.slice(1,-1);
try{
out[key]=decodeURIComponent(val);
}catch{
out[key]=val;
}
}
return out;
}
function serializeCookie(name,value,options={}){
const parts=[`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
if(options.maxAge!==undefined)parts.push(`Max-Age=${Math.trunc(options.maxAge)}`);
if(options.domain)parts.push(`Domain=${options.domain}`);
if(options.path)parts.push(`Path=${options.path}`);
if(options.expires instanceof Date)parts.push(`Expires=${options.expires.toUTCString()}`);
if(options.httpOnly)parts.push('HttpOnly');
if(options.secure)parts.push('Secure');
if(options.sameSite){
const norm=options.sameSite.charAt(0).toUpperCase()+options.sameSite.slice(1).toLowerCase();
parts.push(`SameSite=${norm}`);
}
return parts.join('; ');
}
const VERSION='1.2.0';
const ft={VERSION,clone,isEmpty,toArray,toNumber,toFinite,toInteger,toPlainObject,toString,safeJsonParse,castArray,cloneWith,cloneDeep,cloneDeepWith,conformsTo,eq,gt,gte,lt,lte,isArguments,isArray,isArrayBuffer,isArrayLikeObject,isBoolean,isDate,isElement,isEqual,isEqualWith,isError,isFinite,isFunction,isInteger,isMap,isMatch,isMatchWith,isNaN,isNative,isNil,isNull,isNumber,isObject,isRegExp,isSafeInteger,isSet,isString,isSymbol,isTypedArray,isUndefined,isWeakMap,isWeakSet,toLength,toSafeInteger,isDefined,isNonEmpty,isArrayLike,isLength,isPlainObject,isObjectLike,chunk,compact,difference,differenceBy,differenceWith,dropRight,dropWhile,dropRightWhile,findIndex,findLastIndex,fromPairs,intersection,intersectionBy,intersectionWith,pull,pullAt,remove,sortedIndex,sortedUniq,takeRight,takeWhile,takeRightWhile,uniqBy,uniqWith,unionBy,without,xor,xorBy,zip,zipObject,toggle,move,insertAt,removeAt,paginate,windowed,binarySearch,setUnion,concat,drop,fill,head,first,flatten,flattenDeep,flattenDepth,indexOf,initial,join,last,lastIndexOf,nth,pullAll,reverse,slice,tail,take,uniq,union,unzip,forEach,forEachRight,map,filter,reject,find,findLast,every,some,reduce,reduceRight,countBy,groupBy,keyBy,groupMap,includes,invokeMap,orderBy,sortBy,partition,sample,shuffle,sampleSize,size,pivot,each,eachRight,indexBy,flatMap,flatMapDeep,flatMapDepth,assign,assignIn,defaults,defaultsDeep,toPairsIn,findKey,findLastKey,forIn,forOwn,functionsIn,has,hasIn,invert,invertBy,keysIn,mapKeys,mapValues,mergeWith,pick,pickBy,omit,omitBy,result,transform,unset,update,updateWith,diff,prune,flattenObject,unflattenObject,freezeDeep,produce,redact,sortKeys,renameKeys,extend,at,toPairs,entries,entriesIn,functions,get,keys,merge,set,setWith,values,valuesIn,pad,trim,trimStart,trimEnd,truncate,slugify,mask,truncateWords,formatBytes,interpolate,fuzzyMatch,toCsv,parseCsv,graphemes,segmentWords,formatList,pluralize,maskEmail,words,lowerFirst,upperFirst,capitalize,camelCase,kebabCase,snakeCase,lowerCase,upperCase,startCase,deburr,endsWith,startsWith,escape,unescape,escapeRegExp,padStart,padEnd,repeat,replace,split,toLower,toUpper,stripHtml,stripAnsi,after,before,curry,curryRight,debounce,memoize,rateLimit,ary,unary,bind,throttle,defer,delay,flip,negate,once,overArgs,partial,partialRight,rearg,rest,spread,wrap,timeout,retry,pMap,debounceAsync,throttleAsync,tryCatch,poll,pFilter,createQueue,circuitBreaker,batchAsync,singleFlight,withTimeoutSignal,withResolvers,pSettled,measureAsync,sleep,sum,sumBy,max,maxBy,min,minBy,median,percent,add,subtract,multiply,divide,ceil,floor,round,mean,meanBy,clamp,inRange,random,formatCurrency,formatNumber,randomInt,formatDuration,relativeTime,now,attempt,cond,range,times,invariant,assertNever,parseQuery,buildQuery,createEmitter,uuid,coalesce,sha256,parseJwt,isValidUrl,createCache,stopwatch,ensureError,conforms,constant,defaultTo,flow,flowRight,identity,iteratee,matches,matchesProperty,method,methodOf,noop,nthArg,over,overEvery,overSome,property,propertyOf,rangeRight,stubArray,stubFalse,stubObject,stubString,stubTrue,uniqueId,toPath,pipe,tap,chain,createSignal,thru,toBase64,fromBase64,base64UrlEncode,base64UrlDecode,detectImageFormat,isImage,getImageDimensions,toDataUrl,parseDataUrl,imageToBase64,base64ToBlob,convertImage,heicToJpg,isHeic,hmacSha256,verifyHmac,encryptText,decryptText,hashObject,randomToken,verifyJwt,streamToBytes,streamToText,compressText,decompressText,streamLines,renderHtmlTemplate,dismissToast,clearToasts,showToast,apiRequest,fetchJson,createApiClient,matchUrlPattern,copyText,readClipboard,createBroadcast,createStorage,downloadFile,formToObject,objectToFormData,parseCookies,serializeCookie,ApiError};
export { VERSION, clone, isEmpty, toArray, toNumber, toFinite, toInteger, toPlainObject, toString, safeJsonParse, castArray, cloneWith, cloneDeep, cloneDeepWith, conformsTo, eq, gt, gte, lt, lte, isArguments, isArray, isArrayBuffer, isArrayLikeObject, isBoolean, isDate, isElement, isEqual, isEqualWith, isError, isFinite, isFunction, isInteger, isMap, isMatch, isMatchWith, isNaN, isNative, isNil, isNull, isNumber, isObject, isRegExp, isSafeInteger, isSet, isString, isSymbol, isTypedArray, isUndefined, isWeakMap, isWeakSet, toLength, toSafeInteger, isDefined, isNonEmpty, isArrayLike, isLength, isPlainObject, isObjectLike, chunk, compact, difference, differenceBy, differenceWith, dropRight, dropWhile, dropRightWhile, findIndex, findLastIndex, fromPairs, intersection, intersectionBy, intersectionWith, pull, pullAt, remove, sortedIndex, sortedUniq, takeRight, takeWhile, takeRightWhile, uniqBy, uniqWith, unionBy, without, xor, xorBy, zip, zipObject, toggle, move, insertAt, removeAt, paginate, windowed, binarySearch, setUnion, concat, drop, fill, head, first, flatten, flattenDeep, flattenDepth, indexOf, initial, join, last, lastIndexOf, nth, pullAll, reverse, slice, tail, take, uniq, union, unzip, forEach, forEachRight, map, filter, reject, find, findLast, every, some, reduce, reduceRight, countBy, groupBy, keyBy, groupMap, includes, invokeMap, orderBy, sortBy, partition, sample, shuffle, sampleSize, size, pivot, each, eachRight, indexBy, flatMap, flatMapDeep, flatMapDepth, assign, assignIn, defaults, defaultsDeep, toPairsIn, findKey, findLastKey, forIn, forOwn, functionsIn, has, hasIn, invert, invertBy, keysIn, mapKeys, mapValues, mergeWith, pick, pickBy, omit, omitBy, result, transform, unset, update, updateWith, diff, prune, flattenObject, unflattenObject, freezeDeep, produce, redact, sortKeys, renameKeys, extend, at, toPairs, entries, entriesIn, functions, get, keys, merge, set, setWith, values, valuesIn, pad, trim, trimStart, trimEnd, truncate, slugify, mask, truncateWords, formatBytes, interpolate, fuzzyMatch, toCsv, parseCsv, graphemes, segmentWords, formatList, pluralize, maskEmail, words, lowerFirst, upperFirst, capitalize, camelCase, kebabCase, snakeCase, lowerCase, upperCase, startCase, deburr, endsWith, startsWith, escape, unescape, escapeRegExp, padStart, padEnd, repeat, replace, split, toLower, toUpper, stripHtml, stripAnsi, after, before, curry, curryRight, debounce, memoize, rateLimit, ary, unary, bind, throttle, defer, delay, flip, negate, once, overArgs, partial, partialRight, rearg, rest, spread, wrap, timeout, retry, pMap, debounceAsync, throttleAsync, tryCatch, poll, pFilter, createQueue, circuitBreaker, batchAsync, singleFlight, withTimeoutSignal, withResolvers, pSettled, measureAsync, sleep, sum, sumBy, max, maxBy, min, minBy, median, percent, add, subtract, multiply, divide, ceil, floor, round, mean, meanBy, clamp, inRange, random, formatCurrency, formatNumber, randomInt, formatDuration, relativeTime, now, attempt, cond, range, times, invariant, assertNever, parseQuery, buildQuery, createEmitter, uuid, coalesce, sha256, parseJwt, isValidUrl, createCache, stopwatch, ensureError, conforms, constant, defaultTo, flow, flowRight, identity, iteratee, matches, matchesProperty, method, methodOf, noop, nthArg, over, overEvery, overSome, property, propertyOf, rangeRight, stubArray, stubFalse, stubObject, stubString, stubTrue, uniqueId, toPath, pipe, tap, chain, createSignal, thru, toBase64, fromBase64, base64UrlEncode, base64UrlDecode, detectImageFormat, isImage, getImageDimensions, toDataUrl, parseDataUrl, imageToBase64, base64ToBlob, convertImage, heicToJpg, isHeic, hmacSha256, verifyHmac, encryptText, decryptText, hashObject, randomToken, verifyJwt, streamToBytes, streamToText, compressText, decompressText, streamLines, renderHtmlTemplate, dismissToast, clearToasts, showToast, apiRequest, fetchJson, createApiClient, matchUrlPattern, copyText, readClipboard, createBroadcast, createStorage, downloadFile, formToObject, objectToFormData, parseCookies, serializeCookie, ApiError };
export default ft;
