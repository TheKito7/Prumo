import { requisicao, usuarioAtual } from '../services/api.js';
const $ = s => document.querySelector(s);
const msg = t => { $('#feedback').textContent = t; };
const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const opt = (select, value, text) => { const o = el('option', text); o.value = value; select.append(o); };
const data = f => Object.fromEntries(new FormData(f));
const bind = (form, fn) => form.addEventListener('submit', async e => {
    e.preventDefault(); const b = form.querySelector('button'); b.disabled = true;
    try { await fn(); } catch (err) { msg(err.message); } finally { b.disabled = false; }
});
const put = (url, body, method='PUT') => requisicao(url, {method, body});
let versao = 0;
async function perfil() {
    const f = $('#profile-form'), r = $('#registro-form');
    const [u, ps, es, cs, resposta] = await Promise.all([usuarioAtual(), requisicao('/profissoes'), requisicao('/especialidades'), requisicao('/conselhos'), requisicao('/profissionais/me')]);
    $('#conta').textContent = `${u.nome} · ${u.email}`;
    opt(f.elements.idProfissao, '', 'Selecione');
    ps.forEach(p => opt(f.elements.idProfissao, p.idProfissao, p.nome));
    es.forEach(e => {const l = el('label',''); const c = el('input',''); c.type='checkbox'; c.name='especialidade'; c.value=e.idEspecialidade; l.append(c, document.createTextNode(' '+e.nome)); $('#especialidades').append(l);});
    opt(r.elements.idConselho, '', 'Selecione'); cs.forEach(c=>opt(r.elements.idConselho,c.idConselho,c.sigla+' — '+c.nome));
    const p = resposta.perfil;
    if(p) { versao=p.versao; for(const k of ['idProfissao','instituicaoFormacao','anoFormacao','cidade','uf','apresentacao']) f.elements[k].value=p[k]??''; f.elements.atendeAutonomo.checked=p.atendeAutonomo; f.querySelectorAll('[name=especialidade]').forEach(c=>c.checked=p.especialidades.includes(Number(c.value))); }
    async function registros(){const rows=await requisicao('/profissionais/me/registros'); $('#registros').replaceChildren(...rows.map(x=>el('p',`${x.conselho} · ${x.numero} · ${x.regional} · ${x.verificacao}`)));}
    bind(f,async()=>{const d=data(f); const saved=await put('/profissionais/me',{idProfissao:Number(d.idProfissao),instituicaoFormacao:d.instituicaoFormacao||null,anoFormacao:d.anoFormacao?Number(d.anoFormacao):null,cidade:d.cidade||null,uf:d.uf||null,apresentacao:d.apresentacao||null,atendeAutonomo:f.elements.atendeAutonomo.checked,especialidades:new FormData(f).getAll('especialidade').map(Number),versao}); versao=saved.perfil.versao; msg('Perfil salvo.');});
    bind(r,async()=>{const d=data(r); await put('/profissionais/me/registros',{...d,idConselho:Number(d.idConselho)},'POST'); r.reset(); await registros(); msg('Registro cadastrado, ainda não verificado.');});
    await registros();
}
async function ambientes(){
    async function render(){const a=await requisicao('/ambientes'); $('#ambientes').replaceChildren(...a.map(x=>el('p',`${x.nome} · ${x.tipo} · ${x.perfil}`))); if(!a.length) $('#ambientes').textContent='Nenhum ambiente cadastrado.';}
    const f=$('#ambiente-form'); bind(f,async()=>{await put('/ambientes',data(f),'POST'); f.reset(); await render(); msg('Ambiente criado.');}); await render();
}
async function equipe(){const s=$('#equipe-ambiente'); const a=(await requisicao('/ambientes')).filter(x=>['PROPRIETARIO','ADMINISTRADOR'].includes(x.perfil)); opt(s,'','Selecione'); [...new Map(a.map(x=>[x.idAmbiente,x])).values()].forEach(x=>opt(s,x.idAmbiente,x.nome)); let seq=0; s.addEventListener('change',async()=>{const n=++seq; $('#membros').replaceChildren(); if(!s.value)return; try{const rows=await requisicao(`/ambientes/${s.value}/membros`); if(n!==seq)return; for(const x of rows){const tr=el('tr',''); for(const k of ['nome','perfil','status'])tr.append(el('td',x[k])); $('#membros').append(tr);} msg('Equipe carregada.');}catch(e){if(n===seq)msg(e.message);}}); if(!a.length)msg('Nenhum ambiente administrável.');}
// O seletor global antigo é exclusivo dos módulos de demonstração.
const demo=$('#environment'); if(demo) demo.closest('label').hidden=true;
try { await ({perfil,ambientes,equipe}[document.body.dataset.page])(); } catch(e){msg(e.message); document.querySelectorAll('main form button').forEach(b=>b.disabled=true);}
