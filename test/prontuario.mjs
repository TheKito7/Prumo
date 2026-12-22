import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'prumo-prontuario-'));
const ids=new Map();
class E {
  constructor(tag='div'){this.tagName=tag;this.childNodes=[];this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.dataset={};this.classList={toggle(){},add(){}};}
  append(...n){this.childNodes.push(...n)} replaceChildren(...n){this.childNodes=n}
  get lastElementChild(){return this.childNodes.at(-1)}
  setAttribute(){} focus(){}
}
const html=await fs.readFile(path.join(root,'pages/estruturas.html'),'utf8');
for(const m of html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const n=new E(m[1]);const aba=m[0].match(/data-aba="([^"]+)"/);if(aba)n.dataset.aba=aba[1];ids.set(m[2],n);}
globalThis.document={querySelector:s=>ids.get(s.slice(1)),querySelectorAll:()=>[...ids.values()].filter(n=>n.dataset.aba),createElement:t=>new E(t)};
globalThis.location={href:'http://local/pages/estruturas.html',assign(u){this.assigned=u}};
globalThis.history={replaceState(_,__,url){location.href=String(url)}};
globalThis.window={prumogoReady:Promise.resolve({ambiente:{idAmbiente:'a'}})};
globalThis.fixture={perms:new Set(['estrutura.visualizar','estrutura.editar','inspecao.visualizar','inspecao.agendar','ocorrencia.visualizar']),bad:false};
for(const d of ['js/pages','js/services','js/core'])await fs.mkdir(path.join(tmp,d),{recursive:true});
await fs.writeFile(path.join(tmp,'package.json'),'{"type":"module"}');
await fs.copyFile(path.join(root,'js/pages/estruturas.js'),path.join(tmp,'js/pages/estruturas.js'));
const write=(n,s)=>fs.writeFile(path.join(tmp,n),s);
await write('js/core/session.js','export const possuiPermissao=p=>fixture.perms.has(p);');
await write('js/services/clientes-api.js','export const listarClientes=async()=>[];');
await write('js/services/estruturas-api.js',`
export const listarEstruturas=async()=>[{idEstrutura:'s1',nome:'Primeiro',status:'ATIVO',totalLocais:1,totalComponentes:0},{idEstrutura:'s2',nome:'Segundo',status:'ATIVO',totalLocais:0,totalComponentes:0}];
export const listarCatalogosEstruturas=async()=>({podeCadastrar:true});
export const listarLocais=async()=>[{idLocal:'l1',nome:'Local A',tipo:'Pavimento',ativo:true}];
export const listarComponentes=async()=>[];
export const salvarEstrutura=()=>{},salvarLocal=()=>{},salvarComponente=()=>{};`);
await write('js/services/inspecoes-api.js',`export const listarInspecoes=async()=>[{idEstrutura:'s1',idInspecao:'i1',titulo:'Inspeção correta'},{idEstrutura:'s2',idInspecao:'i2',titulo:'Inspeção alheia'}];`);
await write('js/services/ocorrencias-api.js',`export const listarOcorrencias=async()=>fixture.bad?[{idOcorrencia:'x'}]:[{idEstrutura:'s1',idOcorrencia:'o1',titulo:'Ocorrência correta'},{idEstrutura:'s2',idOcorrencia:'o2',titulo:'Ocorrência alheia'}];`);
const get=id=>ids.get(id);
const txt=n=>[n.textContent,...n.childNodes.flatMap(txt)].join(' ');
try {
await import(pathToFileURL(path.join(tmp,'js/pages/estruturas.js')).href);
await new Promise(r=>setTimeout(r,30));
assert.equal(get('total-estruturas').textContent,2);
await get('estruturas').childNodes[0].childNodes[1].childNodes.at(-1).childNodes[0].onclick();
assert.equal(get('biblioteca-estruturas').hidden,true);
assert.match(location.href,/idEstrutura=s1/);
await get('tab-inspecoes').onclick();
assert.match(txt(get('prontuario-registros')),/Inspeção correta/);
assert.doesNotMatch(txt(get('prontuario-registros')),/alheia/);
get('novo-item').onclick();
assert.match(location.assigned,/idEstrutura=s1&acao=nova/);
await get('tab-ocorrencias').onclick();
assert.match(txt(get('prontuario-registros')),/Ocorrência correta/);
assert.doesNotMatch(txt(get('prontuario-registros')),/alheia/);
fixture.bad=true;await get('atualizar-prontuario').onclick();
assert.match(txt(get('prontuario-registros')),/idEstrutura/);
await get('tab-locais').onclick();assert.match(txt(get('prontuario-registros')),/Local A/);
fixture.perms.delete('inspecao.visualizar');
await get('tab-inspecoes').onclick();assert.equal(get('tab-inspecoes').hidden,true);
assert.match(txt(get('prontuario-registros')),/Informado|Cliente|Finalidade/i);
get('fechar-prontuario').onclick();assert.equal(get('biblioteca-estruturas').hidden,false);
assert.doesNotMatch(location.href,/idEstrutura/);
console.log('OK: lista, prontuário, URLs, filtro por estrutura, formato inválido, permissões, locais e retorno.');
}finally{await fs.rm(tmp,{recursive:true,force:true});}
