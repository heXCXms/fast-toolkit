export function pipe(value,...fns){
let acc=value;
for(let i=0;i<fns.length;i++)acc=fns[i](acc);
return acc;
}
export function tap(value,interceptor){
interceptor(value);
return value;
}
export const thru=(value,interceptor)=>interceptor(value);
export function chain(value){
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
