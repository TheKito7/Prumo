// Layout: valida a sessão real antes de mostrar a interface. Módulos operacionais ainda demonstrativos.
(() => {
  const KEY = 'prumogo.auth';
  let session;
  try { session = JSON.parse(sessionStorage.getItem(KEY)); } catch { session = null; }
  function sair() {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem('prumogo.demo');
    sessionStorage.removeItem('prumogo.environment');
    location.replace('login.html');
  }
  if (!session?.accessToken || !(Date.parse(session.expiraEm) > Date.now())) { sair(); return; }
  document.body.style.visibility = 'hidden';
  const routes = {'Visão geral':'dashboard.html','Meu perfil':'perfil.html','Ambientes de trabalho':'ambientes.html','Equipe e permissões':'equipe.html','Clientes':'clientes.html','Imóveis e estruturas':'estruturas.html','Inspeções':'inspecoes.html','Modelos de inspeção':'modelos.html','Ocorrências':'ocorrencias.html','Medições':'medicoes.html','Mapas e plantas':'vision.html','Correlações':'connect.html','Intervenções':'intervencoes.html','Relatórios':'relatorios.html','PrumoAI':'ia.html','Sincronização':'sincronizacao.html','Configurações':'configuracoes.html'};
  const current=location.pathname.split('/').pop();
  const groups = [['GERAL',['Visão geral','Clientes','Imóveis e estruturas']],['OPERAÇÕES',['Inspeções','Modelos de inspeção','Ocorrências','Medições','Mapas e plantas','Correlações','Intervenções','Relatórios']],['FERRAMENTAS',['PrumoAI','Sincronização','Equipe e permissões','Configurações','Meu perfil','Ambientes de trabalho']]];
  const sidebar=document.querySelector('#sidebar');
  sidebar.innerHTML='<a class="brand-app" href="dashboard.html"><img src="../assets/logos/prumogo.svg" alt="">Prumo<span>Go!</span></a>';
  const icons=['⌂','♙','▥','☷','△','◎','⚙','▤','✧','↻','♧','⚙','♙','▥'];let idx=0;
  for(const [group,items] of groups){const heading=document.createElement('p');heading.className='nav-label';heading.textContent=group;sidebar.append(heading);for(const name of items){const b=document.createElement('button');b.className='nav-item'+(routes[name]===current?' active':'');b.type='button';const icon=document.createElement('span');icon.className='nav-icon';icon.setAttribute('aria-hidden','true');icon.textContent=icons[idx++] || '·';b.append(icon,document.createTextNode(name));if(routes[name]){if(routes[name]===current)b.setAttribute('aria-current','page');b.addEventListener('click',()=>location.href=routes[name]);}else b.dataset.planned=name;sidebar.append(b);}}
  document.querySelector('#topbar').innerHTML='<button class="icon-btn mobile-menu" id="menu" aria-controls="sidebar" aria-expanded="false">☰ Menu</button><label>Ambiente <select id="environment"><option value="empresa">FourByte Engenharia (demo)</option><option value="autonomo">Meu espaço autônomo (demo)</option></select></label><div class="top-actions"><span id="connection" class="connection" role="status"></span><button class="icon-btn" data-planned="Notificações">Notificações</button><details class="profile"><summary id="profile-name"></summary><div class="profile-menu"><p>Conta autenticada · módulos demonstrativos</p><button class="icon-btn" id="my-profile">Meu perfil</button><button class="icon-btn" id="sair">Sair</button></div></details></div>';
  document.querySelector('#profile-name').textContent='Verificando sessão...';
  if(document.querySelector('#welcome'))document.querySelector('#welcome').textContent=`Olá, ${'profissional'}! Acompanhe suas inspeções e ocorrências.`;
  document.querySelector('#my-profile').addEventListener('click',()=>location.href='perfil.html');
  const environment=document.querySelector('#environment');
  const saved=sessionStorage.getItem('prumogo.environment');if(['empresa','autonomo'].includes(saved))environment.value=saved;
  environment.addEventListener('change',()=>sessionStorage.setItem('prumogo.environment',environment.value));
  const menu=document.querySelector('#menu'),overlay=document.querySelector('#overlay');
  function open(value){sidebar.classList.toggle('open',value);overlay.hidden=!value;menu.setAttribute('aria-expanded',String(value));if(!value&&window.innerWidth<=800)menu.focus();}
  menu.addEventListener('click',()=>open(!sidebar.classList.contains('open')));overlay.addEventListener('click',()=>open(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('open'))open(false);});window.matchMedia('(max-width:800px)').addEventListener('change',e=>{if(!e.matches)open(false);});
  function connection(){const el=document.querySelector('#connection');el.textContent=navigator.onLine?'Rede disponível':'Sem rede';el.classList.toggle('offline',!navigator.onLine);}
  window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();
  document.querySelector('#sair').addEventListener('click', sair);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-planned]');if(!b)return;document.querySelector('#detail-title').textContent=b.dataset.planned;document.querySelector('#detail-body').textContent='Este módulo ainda será implementado. Nenhuma operação foi enviada ao servidor.';document.querySelector('#detail').showModal();});
  import('../services/api.js').then(api => api.usuarioAtual()).then(usuario => {
    if (!usuario?.idUsuario) throw new Error('Sessão inválida');
    document.querySelector('#profile-name').textContent = usuario.nome;
    const welcome = document.querySelector('#welcome');
    if (welcome) welcome.textContent = `Olá, ${usuario.nome}! Indicadores demonstrativos.`;
    document.body.style.visibility = '';
    const restante = Date.parse(session.expiraEm) - Date.now();
    if (restante <= 0) sair(); else setTimeout(sair, restante);
  }).catch(() => { sair(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
