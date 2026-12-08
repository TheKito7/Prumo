// Dados fictícios por ambiente; não é uma fronteira de segurança.
const KEY='prumogo.operacoes.v1';
export function read(){return JSON.parse(localStorage.getItem(KEY)||'{}')}
export function write(data){localStorage.setItem(KEY,JSON.stringify(data))}
export function init(schema,env){const all=read();if(!all[env]){all[env]={queue:[]};for(const [k,def] of Object.entries(schema)){all[env][k]=def[3].map((row,i)=>({id:k+'-'+i,...Object.fromEntries(def[2].map((f,j)=>[f[0],String(row[j]??'').replace(/^@([^:]+):(\d+)$/,'$1-$2')]))}))}if(env==='autonomo')for(const k of Object.keys(schema))all[env][k]=[];write(all)}return all}
export function uid(){return crypto.randomUUID()}
export function change(all,env,k,op,id){all[env].queue.push({id:uid(),modulo:k,operacao:op,registro:id,data:new Date().toISOString(),estado:'Pendente (demo)'});write(all)}
