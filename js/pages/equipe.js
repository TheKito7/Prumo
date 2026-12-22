// =============================================
// PRUMOGO! - FOURBYTE
// Equipe, permissões e criação de colaboradores
// =============================================
import * as api from '../services/api.js';
import { obterAmbienteAtual, obterUsuario, possuiPermissao } from '../core/session.js';

const $ = id => document.getElementById(id);
const perfisOperacionais = new Set(['GESTOR_TECNICO', 'INSPETOR', 'AUXILIAR', 'PRESTADOR']);
const nomes = {
  PROPRIETARIO: 'Proprietário', ADMINISTRADOR: 'Administrador',
  GESTOR_TECNICO: 'Gestor técnico', RESPONSAVEL_TECNICO: 'Responsável técnico',
  INSPETOR: 'Inspetor', AUXILIAR: 'Auxiliar', PRESTADOR: 'Prestador',
  CLIENTE: 'Cliente', ATIVO: 'Ativo', INATIVO: 'Inativo',
  SEM_ACESSO: 'Sem acesso ativo', SUSPENSO: 'Suspenso',
  PENDENTE: 'Pendente', ACEITO: 'Aceito', RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado', EXPIRADO: 'Expirado', BLOQUEADO: 'Bloqueado'
};

let ambiente, usuario, colaboradores = [], convites = [], perfis = [];
let selecionado = null, vinculoSelecionado = null, carregando = false, operando = false;
let colaboradoresOk = false, convitesOk = false, perfisOk = false;

const texto = v => String(v ?? '');
const normal = v => texto(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const nomePerfil = p => typeof p === 'string' ? p : p?.perfil ?? p?.nomePerfil ?? p?.nome ?? p?.codigo ?? '';
const rotulo = p => nomes[nomePerfil(p)] ?? texto(nomePerfil(p)).replaceAll('_', ' ');
const vinculos = c => Array.isArray(c?.vinculos) ? c.vinculos : [];
const temAcesso = c => typeof c.possuiAcessoAtivo === 'boolean' ? c.possuiAcessoAtivo :
  (c.status ? c.status === 'ATIVO' : vinculos(c).some(v => v.status === 'ATIVO'));
const ativos = c => {
  const v = vinculos(c);
  return v.length ? v.filter(p => p.status === 'ATIVO').map(nomePerfil) :
    (Array.isArray(c.perfisAtivos) ? c.perfisAtivos : Array.isArray(c.perfis) ? c.perfis : []).map(nomePerfil);
};
const idPerfil = p => p?.idPerfilAcesso ?? p?.idPerfil;
const ehDono = () => ambiente?.perfis?.includes('PROPRIETARIO') === true;
const ehAdmin = () => ehDono() || ambiente?.perfis?.includes('ADMINISTRADOR') === true;
const podeCriar = () => ambiente?.tipo === 'EMPRESA' && ehAdmin() && possuiPermissao('usuario.convidar');
const permiteEditar = c => c && c.idUsuario !== usuario?.idUsuario &&
  !c.proprietario && !vinculos(c).some(v => nomePerfil(v) === 'PROPRIETARIO') &&
  !ativos(c).includes('PROPRIETARIO') &&
  (ehDono() || (!vinculos(c).some(v => nomePerfil(v) === 'ADMINISTRADOR') && !ativos(c).includes('ADMINISTRADOR')));
const perfilAtivo = p => p.ativo === true || p.ativo === 1;
const atribuiveis = () => perfis.filter(p => perfilAtivo(p) &&
  !['PROPRIETARIO', 'RESPONSAVEL_TECNICO'].includes(nomePerfil(p)) &&
  (nomePerfil(p) !== 'ADMINISTRADOR' || ehDono()));
const operacionais = () => perfis.filter(p => perfilAtivo(p) && perfisOperacionais.has(nomePerfil(p)));

function el(tag, value, classe) {
  const n = document.createElement(tag);
  if (value != null) n.textContent = String(value);
  if (classe) n.className = classe;
  return n;
}
function botao(label, acao, classe = 'eq-secondary') {
  const b = el('button', label, 'eq-btn eq-small ' + classe);
  b.type = 'button';
  b.addEventListener('click', async () => {
    if (b.disabled || operando) return;
    b.disabled = true;
    try { await acao(); }
    catch (e) {
      if ($('modal-colaborador')?.open) $('erro-colaborador').textContent = e.message;
      else feedback(e.message || 'Não foi possível concluir a operação.', true);
    } finally { b.disabled = false; }
  });
  return b;
}
function feedback(mensagem = '', erro = false) {
  const n = $('feedback');
  n.textContent = mensagem;
  n.hidden = !mensagem;
  n.classList.toggle('error', erro);
}
function tabelaVazia(id, mensagem, colunas) {
  const tr = el('tr'), td = el('td', mensagem);
  td.colSpan = colunas;
  tr.append(td);
  $(id).replaceChildren(tr);
}
function comPrazo(promessa, ms = 15000) {
  let timer;
  const limite = new Promise((_, rejeitar) => { timer = setTimeout(() => rejeitar(new Error('Tempo limite da consulta. Verifique a API.')), ms); });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}
function arrayResposta(dados, chaves) {
  if (Array.isArray(dados)) return dados;
  for (const chave of chaves) if (Array.isArray(dados?.[chave])) return dados[chave];
  throw new Error('Formato de resposta inesperado da API.');
}
function preencherSelect(select, lista, placeholder, conservar = false) {
  const anterior = select.value;
  select.replaceChildren(new Option(placeholder, ''));
  for (const p of lista) {
    if (idPerfil(p) != null) select.add(new Option(rotulo(p), String(idPerfil(p))));
  }
  if (conservar && [...select.options].some(o => o.value === anterior)) select.value = anterior;
}
function situacao(s) {
  return el('span', nomes[s] ?? s ?? 'Não informada', 'eq-status ' + texto(s).toLowerCase());
}
function data(v) {
  const d = new Date(v);
  return v && !Number.isNaN(d.getTime()) ? d.toLocaleString('pt-BR') : '—';
}
function linhaCelula(tr, value) {
  const td = el('td');
  if (value instanceof Node) td.append(value); else td.textContent = value ?? '—';
  tr.append(td);
}
function renderColaboradores() {
  if (!colaboradoresOk) return;
  const busca = normal($('busca-colaborador').value), status = $('filtro-status').value;
  const perfil = $('filtro-perfil').value;
  const filtro = perfis.find(p => String(idPerfil(p)) === perfil);
  const lista = colaboradores.filter(c => {
    const a = ativos(c), acesso = temAcesso(c);
    return (!busca || normal([c.nome, c.email, ...a].join(' ')).includes(busca)) &&
      (!status || (status === 'ATIVO' ? acesso : !acesso)) &&
      (!perfil || a.includes(nomePerfil(filtro)) || vinculos(c).some(v => v.status === 'ATIVO' && String(idPerfil(v)) === perfil));
  });
  $('lista-colaboradores').replaceChildren();
  if (!lista.length) tabelaVazia('lista-colaboradores', 'Nenhum colaborador encontrado.', 5);
  for (const c of lista) {
    const tr = el('tr'), wrap = el('div', null, 'colaborador-identidade');
    const ini = texto(c.nome).trim().split(/\s+/).slice(0,2).map(n => n[0]).join('').toUpperCase();
    wrap.append(el('span', ini || '—', 'colaborador-avatar'));
    const ident = el('div'); ident.append(el('strong', c.nome || 'Sem nome'), el('small', c.email));
    wrap.append(ident); linhaCelula(tr, wrap);
    const tags = el('div'); ativos(c).forEach(p => tags.append(el('span', rotulo(p), 'perfil-tag')));
    linhaCelula(tr, tags.childNodes.length ? tags : '—');
    const cs = [...new Set(vinculos(c).filter(v => v.status === 'ATIVO').map(v => [v.cargo,v.setor].filter(Boolean).join(' / ')).filter(Boolean))];
    linhaCelula(tr, cs.join('; ') || [c.cargo,c.setor].filter(Boolean).join(' / ') || '—');
    linhaCelula(tr, situacao(temAcesso(c) ? 'ATIVO' : 'SEM_ACESSO'));
    linhaCelula(tr, botao('Ver detalhes', () => abrirColaborador(c.idUsuario)));
    $('lista-colaboradores').append(tr);
  }
  $('resultado-colaboradores').textContent = lista.length + ' colaborador(es) encontrado(s)';
}
function renderConvites() {
  if (!convitesOk) return;
  const busca = normal($('busca-convite').value), status = $('filtro-convite').value;
  const lista = convites.filter(c => (!status || c.status === status) &&
    (!busca || normal([c.email, nomePerfil(c)].join(' ')).includes(busca)));
  $('lista-convites').replaceChildren();
  if (!lista.length) tabelaVazia('lista-convites','Nenhum convite encontrado.',6);
  for (const c of lista) {
    const tr = el('tr');
    linhaCelula(tr, c.email); linhaCelula(tr, rotulo(c)); linhaCelula(tr, data(c.dataEnvio));
    linhaCelula(tr, data(c.dataExpiracao)); linhaCelula(tr, situacao(c.status));
    linhaCelula(tr, c.podeCancelar === true && possuiPermissao('usuario.convidar') ?
      botao('Cancelar', async () => {
        if (!confirm('Cancelar este convite?')) return;
        await executar(async () => api.cancelarConvite(ambiente.idAmbiente,c.idConvite),'Convite cancelado.');
      },'eq-danger') : '—');
    $('lista-convites').append(tr);
  }
  $('resultado-convites').textContent = lista.length + ' convite(s) encontrado(s)';
}
function indicadores() {
  $('total-colaboradores').textContent = colaboradoresOk ? colaboradores.length : '—';
  const n = colaboradores.filter(temAcesso).length;
  $('total-ativos').textContent = colaboradoresOk ? n : '—';
  $('total-inativos').textContent = colaboradoresOk ? colaboradores.length-n : '—';
  $('total-convites').textContent = convitesOk ? convites.filter(c => c.status==='PENDENTE').length : '—';
}
async function carregar() {
  if (carregando) return;
  carregando = true;
  $('btn-atualizar').disabled = true;
  $('btn-cadastrar').hidden = true; $('btn-convidar').hidden = true;
  colaboradoresOk = convitesOk = perfisOk = false;
  colaboradores = []; convites = []; perfis = [];
  indicadores();
  tabelaVazia('lista-colaboradores','Carregando colaboradores...',5);
  tabelaVazia('lista-convites','Carregando convites...',6);
  $('resultado-colaboradores').textContent = ''; $('resultado-convites').textContent = '';
  const id = ambiente.idAmbiente;
  const chamadas = [
    ['Colaboradores', api.listarColaboradores(id), ['colaboradores','itens']],
    ['Convites', api.listarConvites(id), ['convites','itens']],
    ['Perfis', api.listarPerfisAcesso(id), ['perfis','perfisAcesso','itens']]
  ];
  const falhas = [];
  try {
    const rs = await Promise.allSettled(chamadas.map(async ([n,p,k]) => arrayResposta(await comPrazo(p),k)));
    for (let i=0;i<rs.length;i++) {
      const r = rs[i];
      if (r.status === 'rejected') {
        falhas.push(chamadas[i][0] + ': ' + (r.reason?.message || 'falha na API'));
        continue;
      }
      if (i===0) { colaboradores = r.value; colaboradoresOk = true; }
      if (i===1) { convites = r.value; convitesOk = true; }
      if (i===2) { perfis = r.value; perfisOk = true; }
    }
    preencherSelect($('filtro-perfil'), perfis,'Todos os perfis',true);
    $('btn-cadastrar').hidden = !podeCriar() || !perfisOk || !operacionais().length;
    $('btn-convidar').hidden = !possuiPermissao('usuario.convidar') || !perfisOk || !atribuiveis().length;
    indicadores(); renderColaboradores(); renderConvites();
    if (!colaboradoresOk) tabelaVazia('lista-colaboradores','Não foi possível carregar os colaboradores. Clique em Atualizar.',5);
    if (!convitesOk) tabelaVazia('lista-convites','Não foi possível carregar os convites.',6);
    if (falhas.length) feedback(falhas.join(' | '),true);
    return falhas.length === 0;
  } finally { carregando = false; $('btn-atualizar').disabled = false; }
}
async function executar(acao, mensagem) {
  if (operando) return;
  operando = true;
  try {
    await acao();
    feedback(mensagem);
    await carregar();
  } finally { operando = false; }
}
async function abrirColaborador(id) {
  if (!id) throw new Error('Identificador de colaborador indisponível.');
  const dados = await api.obterColaborador(ambiente.idAmbiente,id);
  selecionado = dados?.colaborador ?? dados;
  if (!selecionado || !selecionado.idUsuario) throw new Error('Resposta de colaborador inválida.');
  $('colaborador-nome').textContent = selecionado.nome || 'Colaborador';
  $('colaborador-email').textContent = selecionado.email || '';
  $('erro-colaborador').textContent = '';
  const resumo = $('colaborador-resumo');
  resumo.replaceChildren(situacao(temAcesso(selecionado) ? 'ATIVO' : 'SEM_ACESSO'));
  const container = $('colaborador-vinculos'); container.replaceChildren();
  const vs = vinculos(selecionado);
  const editar = permiteEditar(selecionado) && possuiPermissao('usuario.editar');
  const alterar = permiteEditar(selecionado) && possuiPermissao('usuario.desativar');
  if (!vs.length) container.append(el('p','Nenhum vínculo disponível.'));
  for (const v of vs) {
    const box = el('article',null,'eq-vinculo'), header = el('div',null,'eq-vinculo-header');
    header.append(el('strong',rotulo(v)),situacao(v.status)); box.append(header);
    box.append(el('p',[v.cargo,v.setor].filter(Boolean).join(' / ') || 'Cargo e setor não informados'));
    const ac = el('div',null,'eq-vinculo-actions');
    const pode = editar && v.status === 'ATIVO' && v.idMembro && v.versao != null;
    if (pode) {
      ac.append(botao('Editar cargo / setor',()=>abrirVinculo(v)));
      if (vs.filter(x=>x.status==='ATIVO').length>1 && idPerfil(v) && nomePerfil(v)!=='PROPRIETARIO')
        ac.append(botao('Remover perfil',async()=>{
          if (!confirm('Remover este perfil do colaborador?')) return;
          await executar(()=>api.removerPerfilColaborador(ambiente.idAmbiente,id,idPerfil(v),v.versao),'Perfil removido.');
          await abrirColaborador(id);
        },'eq-danger'));
    }
    box.append(ac); container.append(box);
  }
  preencherSelect($('novo-perfil'),atribuiveis().filter(p=>!vs.some(v=>String(idPerfil(v))===String(idPerfil(p))&&v.status!=='INATIVO')),'Selecione o perfil');
  $('form-atribuir-perfil').hidden = !editar || !temAcesso(selecionado) || $('novo-perfil').options.length<2;
  const ac = $('colaborador-acoes'); ac.replaceChildren();
  if (alterar) {
    const ativos = vs.filter(v=>v.status==='ATIVO'&&v.idMembro&&v.versao!=null);
    const inativos = vs.filter(v=>v.status==='INATIVO'&&v.idMembro&&v.versao!=null);
    if (ativos.length) ac.append(botao('Desativar acesso',async()=>{
      if (!confirm('Desativar os vínculos ativos deste colaborador neste ambiente?')) return;
      await executar(()=>api.desativarColaborador(ambiente.idAmbiente,id,ativos),'Acesso desativado.');
      await abrirColaborador(id);
    },'eq-danger'));
    if (inativos.length) ac.append(botao('Reativar perfis',()=>abrirReativacao(inativos)));
  }
  if (!$('modal-colaborador').open) $('modal-colaborador').showModal();
}
function abrirVinculo(v) {
  vinculoSelecionado = v;
  $('vinculo-perfil').textContent = rotulo(v);
  $('vinculo-cargo').value = v.cargo || '';
  $('vinculo-setor').value = v.setor || '';
  $('erro-vinculo').textContent = '';
  $('modal-vinculo').showModal();
}
function abrirReativacao(lista) {
  const box = $('perfis-reativacao'); box.replaceChildren();
  for (const v of lista) {
    const l = el('label',null,'eq-check-row'), inp = el('input');
    inp.type='checkbox'; inp.name='vinculo'; inp.value=v.idMembro;
    l.append(inp,el('span',rotulo(v))); box.append(l);
  }
  $('erro-reativacao').textContent = ''; $('modal-reativacao').showModal();
}
function inserirCadastro() {
  // Apenas marcação fixa. Dados da API são inseridos com textContent.
  const b = el('button','+ Cadastrar colaborador','eq-btn eq-primary');
  b.id='btn-cadastrar'; b.type='button'; b.hidden=true;
  $('btn-convidar').before(b);
  const d=el('dialog',null,'eq-modal eq-modal-large'); d.id='modal-cadastro';
  d.innerHTML=`
    <div class="eq-modal-header"><div><h2>Novo colaborador</h2><p>Crie uma conta de acesso vinculada a esta empresa.</p></div>
      <button type="button" class="eq-close" data-fechar="modal-cadastro" aria-label="Fechar">×</button></div>
    <form id="form-cadastro-colaborador">
      <label for="cad-nome">Nome completo *</label><input id="cad-nome" maxlength="150" autocomplete="off" required>
      <label for="cad-email">E-mail de acesso *</label><input id="cad-email" type="email" maxlength="254" autocomplete="off" required>
      <label for="cad-cpf">CPF (opcional)</label><input id="cad-cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00">
      <label for="cad-telefone">Telefone (opcional)</label><input id="cad-telefone" type="tel" maxlength="20">
      <label for="cad-perfil">Perfil de acesso *</label><select id="cad-perfil" required></select>
      <label for="cad-cargo">Cargo</label><input id="cad-cargo" maxlength="120" placeholder="Ex.: Técnico de manutenção">
      <label for="cad-setor">Setor</label><input id="cad-setor" maxlength="120" placeholder="Ex.: Operações">
      <label for="cad-senha">Senha inicial *</label><input id="cad-senha" type="password" minlength="15" maxlength="64" autocomplete="new-password" required>
      <label for="cad-confirmar">Confirmar senha *</label><input id="cad-confirmar" type="password" minlength="15" maxlength="64" autocomplete="new-password" required>
      <p class="eq-help">Use uma senha exclusiva de pelo menos 15 caracteres. Entregue-a ao colaborador por um canal reservado e oriente a alteração no primeiro acesso.</p>
      <p id="erro-cadastro" role="alert" class="eq-error"></p>
      <div class="eq-modal-actions"><button type="button" class="eq-btn eq-secondary" data-fechar="modal-cadastro">Cancelar</button>
      <button type="submit" class="eq-btn eq-primary">Criar conta</button></div>
    </form>`;
  document.body.append(d);
  b.addEventListener('click',()=>{
    if (!podeCriar() || !perfisOk) return;
    $('form-cadastro-colaborador').reset();
    $('erro-cadastro').textContent='';
    preencherSelect($('cad-perfil'),operacionais(),'Selecione o perfil');
    d.showModal();
  });
  d.addEventListener('close',()=> $('form-cadastro-colaborador').reset());
  $('form-cadastro-colaborador').addEventListener('submit',async e=>{
    e.preventDefault();
    if (operando || !podeCriar()) return;
    const senha=$('cad-senha').value;
    if (senha.length<15 || senha!==$('cad-confirmar').value) {
      $('erro-cadastro').textContent='Informe senhas iguais com pelo menos 15 caracteres.';return;
    }
    if (!operacionais().some(p=>String(idPerfil(p))===$('cad-perfil').value)) {
      $('erro-cadastro').textContent='Selecione um perfil operacional válido.';return;
    }
    const body={
      nome:$('cad-nome').value.trim(), email:$('cad-email').value.trim().toLowerCase(),
      cpf:$('cad-cpf').value.trim()||null, telefone:$('cad-telefone').value.trim()||null,
      idPerfilAcesso:Number($('cad-perfil').value), cargo:$('cad-cargo').value.trim()||null,
      setor:$('cad-setor').value.trim()||null, senha, confirmarSenha:$('cad-confirmar').value
    };
    await enviarFormulario(e.currentTarget,'erro-cadastro',async()=>{
      // Não persistir ou exibir credenciais retornadas.
      await api.requisicao(`/ambientes/${encodeURIComponent(ambiente.idAmbiente)}/colaboradores`,{method:'POST',body});
      d.close(); feedback('Conta criada e vinculada ao ambiente. Oriente o colaborador a trocar a senha.');
      await carregar();
    });
  });
}
async function enviarFormulario(form,erro,acao) {
  if (operando) return;
  operando=true;
  const submit=form.querySelector('[type=submit]'); submit.disabled=true; $(erro).textContent='';
  try { await acao(); }
  catch(e){ $(erro).textContent=e.message || 'Não foi possível salvar.'; }
  finally { operando=false;submit.disabled=false; }
}
function configurarEventos() {
  inserirCadastro();
  $('btn-atualizar').onclick=()=>{feedback();carregar().catch(e=>feedback(e.message,true));};
  for (const id of ['busca-colaborador','filtro-status','filtro-perfil']) $(id).addEventListener(id==='busca-colaborador'?'input':'change',renderColaboradores);
  for(const id of ['busca-convite','filtro-convite']) $(id).addEventListener(id==='busca-convite'?'input':'change',renderConvites);
  document.querySelectorAll('.equipe-tab').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('.equipe-tab').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-pressed',String(t===b));});
    $('painel-colaboradores').hidden=b.dataset.tab!=='colaboradores'; $('painel-convites').hidden=b.dataset.tab!=='convites';
  });
  document.querySelectorAll('[data-fechar]').forEach(b=>b.addEventListener('click',()=>{if(!operando) $(b.dataset.fechar)?.close();}));
  document.querySelectorAll('.eq-modal').forEach(d=>d.addEventListener('cancel',e=>{if(operando)e.preventDefault();}));
  $('btn-convidar').onclick=()=>{
    $('form-convite').reset(); $('form-convite').hidden=false;$('convite-gerado').hidden=true;
    $('erro-convite').textContent='';$('feedback-copia').textContent='';$('link-convite').value='';
    preencherSelect($('convite-perfil'),atribuiveis(),'Selecione o perfil');
    $('modal-convite').showModal();
  };
  $('form-convite').onsubmit=async e=>{
    e.preventDefault();
    await enviarFormulario(e.currentTarget,'erro-convite',async()=>{
      const r=await api.criarConvite(ambiente.idAmbiente,{email:$('convite-email').value.trim().toLowerCase(),idPerfilAcesso:Number($('convite-perfil').value)});
      const token=r?.token;
      $('form-convite').hidden=true;
      if(token){
        const url=new URL('convite.html',location.href); url.hash=new URLSearchParams({token}).toString();
        $('link-convite').value=url.href; $('convite-gerado').hidden=false;
      }else{$('modal-convite').close();feedback('Convite criado; a API não retornou o link.');}
      await carregar();
    });
  };
  $('btn-copiar-convite').onclick=async()=>{try{await navigator.clipboard.writeText($('link-convite').value);$('feedback-copia').textContent='Link copiado.';}catch{$('link-convite').select();$('feedback-copia').textContent='Copie o link selecionado manualmente.';}};
  $('modal-convite').addEventListener('close',()=>{$('link-convite').value='';});
  $('form-atribuir-perfil').onsubmit=async e=>{
    e.preventDefault();const id=selecionado?.idUsuario;
    await enviarFormulario(e.currentTarget,'erro-colaborador',async()=>{
      await api.atribuirPerfilColaborador(ambiente.idAmbiente,id,Number($('novo-perfil').value));
      await carregar();await abrirColaborador(id);
    });
  };
  $('form-vinculo').onsubmit=async e=>{
    e.preventDefault();const id=selecionado?.idUsuario,v=vinculoSelecionado;
    await enviarFormulario(e.currentTarget,'erro-vinculo',async()=>{
      await api.atualizarVinculo(ambiente.idAmbiente,v.idMembro,{cargo:$('vinculo-cargo').value,setor:$('vinculo-setor').value,versao:v.versao});
      $('modal-vinculo').close();await carregar();await abrirColaborador(id);
    });
  };
  $('form-reativacao').onsubmit=async e=>{
    e.preventDefault();const id=selecionado?.idUsuario;
    const ids=new Set(new FormData(e.currentTarget).getAll('vinculo'));
    const lista=vinculos(selecionado).filter(v=>ids.has(v.idMembro)&&v.status==='INATIVO');
    if(!lista.length){$('erro-reativacao').textContent='Selecione ao menos um perfil.';return;}
    await enviarFormulario(e.currentTarget,'erro-reativacao',async()=>{
      await api.reativarColaborador(ambiente.idAmbiente,id,lista);
      $('modal-reativacao').close();await carregar();await abrirColaborador(id);
    });
  };
}
async function inicializar() {
  try {
    await window.prumogoReady;
    ambiente=obterAmbienteAtual(); usuario=obterUsuario();
    if (!ambiente?.idAmbiente) throw new Error('Nenhum ambiente de trabalho selecionado.');
    $('nome-ambiente').textContent=ambiente.nome || 'Ambiente de trabalho';
    configurarEventos();
    if (!possuiPermissao('usuario.visualizar')) throw new Error('Você não possui permissão para visualizar colaboradores.');
    await carregar();
  }catch(e){
    if($('nome-ambiente') && !ambiente) $('nome-ambiente').textContent='Ambiente indisponível';
    if($('lista-colaboradores')) tabelaVazia('lista-colaboradores','Não foi possível carregar a equipe.',5);
    if($('feedback')) feedback(e.message || 'Erro ao carregar a equipe.',true);
    else console.error(e);
    if($('btn-atualizar')) $('btn-atualizar').disabled=true;
  }
}
inicializar();
