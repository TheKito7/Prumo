
// =============================================
// PRUMOGO! - FOURBYTE
// Layout principal e gerenciamento de sessão
// =============================================

(() => {

  const KEY = 'prumogo.auth';

  let session;

  try {

      session = JSON.parse(
          sessionStorage.getItem(KEY)
      );

  } catch {

      session = null;

  }

  // =========================================
  // LOGOUT
  // =========================================

  function sair() {

      sessionStorage.removeItem(KEY);

      sessionStorage.removeItem('prumogo.demo');

      sessionStorage.removeItem('prumogo.environment');

      location.replace('login.html');

  }

  // =========================================
  // VERIFICAR SESSÃO LOCAL
  // =========================================

  if (
      !session?.accessToken ||
      !(Date.parse(session.expiraEm) > Date.now())
  ) {

      sair();

      return;

  }

  document.body.style.visibility = 'hidden';

  // =========================================
  // ROTAS DO SISTEMA
  // =========================================

  const routes = {

      'Visão geral': 'dashboard.html',

      'Meu perfil': 'perfil.html',

      'Ambientes de trabalho': 'ambientes.html',

      'Equipe e permissões': 'equipe.html',

      'Clientes': 'clientes.html',

      'Imóveis e estruturas': 'estruturas.html',

      'Inspeções': 'inspecoes.html',

      'Modelos de inspeção': 'modelos.html',

      'Ocorrências': 'ocorrencias.html',

      'Medições': 'medicoes.html',

      'Mapas e plantas': 'vision.html',

      'Correlações': 'connect.html',

      'Intervenções': 'intervencoes.html',

      'Relatórios': 'relatorios.html',

      'PrumoAI': 'ia.html',

      'Sincronização': 'sincronizacao.html',

      'Configurações': 'configuracoes.html'

  };

  const current = location.pathname
      .split('/')
      .pop();

  const groups = [

      [
          'GERAL',
          [
              'Visão geral',
              'Clientes',
              'Imóveis e estruturas'
          ]
      ],

      [
          'OPERAÇÕES',
          [
              'Inspeções',
              'Modelos de inspeção',
              'Ocorrências',
              'Medições',
              'Mapas e plantas',
              'Correlações',
              'Intervenções',
              'Relatórios'
          ]
      ],

      [
          'FERRAMENTAS',
          [
              'PrumoAI',
              'Sincronização',
              'Equipe e permissões',
              'Configurações',
              'Meu perfil',
              'Ambientes de trabalho'
          ]
      ]

  ];

  // =========================================
  // SIDEBAR
  // =========================================

  const sidebar = document
      .querySelector('#sidebar');

  sidebar.innerHTML = `

      <a class="brand-app" href="dashboard.html">

          <img src="../assets/logos/prumogo.svg"
               alt="">

          Prumo<span>Go!</span>

      </a>

  `;

  const icons = [
      '⌂', '♙', '▥', '☷',
      '△', '◎', '⚙', '▤',
      '✧', '↻', '♧', '⚙',
      '♙', '▥'
  ];

  let idx = 0;

  for (const [group, items] of groups) {

      const heading = document.createElement('p');

      heading.className = 'nav-label';

      heading.textContent = group;

      sidebar.append(heading);

      for (const name of items) {

          const button = document
              .createElement('button');

          button.className = 'nav-item' +

              (
                  routes[name] === current
                      ? ' active'
                      : ''
              );

          button.type = 'button';

          const icon = document
              .createElement('span');

          icon.className = 'nav-icon';

          icon.setAttribute(
              'aria-hidden',
              'true'
          );

          icon.textContent =
              icons[idx++] || '·';

          button.append(
              icon,
              document.createTextNode(name)
          );

          if (routes[name] === current) {

              button.setAttribute(
                  'aria-current',
                  'page'
              );

          }

          button.addEventListener('click', () => {

              location.href = routes[name];

          });

          sidebar.append(button);

      }

  }

  // =========================================
  // CABEÇALHO
  // =========================================

  document.querySelector('#topbar').innerHTML = `

      <button
          class="icon-btn mobile-menu"
          id="menu"
          aria-controls="sidebar"
          aria-expanded="false">

          ☰ Menu

      </button>

      <label>

          Ambiente

          <select id="environment">

              <option value="empresa">

                  FourByte Engenharia (demo)

              </option>

              <option value="autonomo">

                  Meu espaço autônomo (demo)

              </option>

          </select>

      </label>

      <div class="top-actions">

          <span
              id="connection"
              class="connection"
              role="status">
          </span>

          <button
              class="icon-btn"
              data-planned="Notificações">

              Notificações

          </button>

          <details class="profile">

              <summary id="profile-name">
                  Verificando sessão...
              </summary>

              <div class="profile-menu">

                  <p>
                      Conta autenticada
                  </p>

                  <button
                      class="icon-btn"
                      id="my-profile">

                      Meu perfil

                  </button>

                  <button
                      class="icon-btn"
                      id="sair">

                      Sair

                  </button>

              </div>

          </details>

      </div>

  `;

  // =========================================
  // PERFIL
  // =========================================

  document.querySelector('#my-profile')
      .addEventListener('click', () => {

          location.href = 'perfil.html';

      });

  document.querySelector('#sair')
      .addEventListener('click', sair);

  // =========================================
  // AMBIENTES DEMONSTRATIVOS
  // =========================================

  const environment = document
      .querySelector('#environment');

  const saved = sessionStorage
      .getItem('prumogo.environment');

  if (['empresa', 'autonomo'].includes(saved)) {

      environment.value = saved;

  }

  environment.addEventListener('change', () => {

      sessionStorage.setItem(
          'prumogo.environment',
          environment.value
      );

  });

  // =========================================
  // MENU RESPONSIVO
  // =========================================

  const menu = document.querySelector('#menu');

  const overlay = document
      .querySelector('#overlay');

  function open(value) {

      sidebar.classList.toggle('open', value);

      overlay.hidden = !value;

      menu.setAttribute(
          'aria-expanded',
          String(value)
      );

      if (!value && window.innerWidth <= 800) {

          menu.focus();

      }

  }

  menu.addEventListener('click', () => {

      open(
          !sidebar.classList.contains('open')
      );

  });

  overlay.addEventListener('click', () => {

      open(false);

  });

  document.addEventListener('keydown', e => {

      if (
          e.key === 'Escape' &&
          sidebar.classList.contains('open')
      ) {

          open(false);

      }

  });

  window.matchMedia('(max-width:800px)')
      .addEventListener('change', e => {

          if (!e.matches) {

              open(false);

          }

      });

  // =========================================
  // STATUS DA REDE
  // =========================================

  function connection() {

      const el = document
          .querySelector('#connection');

      el.textContent = navigator.onLine
          ? 'Rede disponível'
          : 'Sem rede';

      el.classList.toggle(
          'offline',
          !navigator.onLine
      );

  }

  window.addEventListener('online', connection);

  window.addEventListener('offline', connection);

  connection();

  // =========================================
  // FUNCIONALIDADES PENDENTES
  // =========================================

  document.addEventListener('click', e => {

      const button = e.target
          .closest('[data-planned]');

      if (!button) return;

      document.querySelector('#detail-title')
          .textContent = button.dataset.planned;

      document.querySelector('#detail-body')
          .textContent =
              'Este recurso ainda será integrado à API.';

      document.querySelector('#detail')
          .showModal();

  });

  // =========================================
  // VALIDAR USUÁRIO NO BACKEND
  // =========================================

  import('../services/api.js')

      .then(api => api.usuarioAtual())

      .then(usuario => {

          if (!usuario?.idUsuario) {

              throw new Error('Sessão inválida.');

          }

          // Nome real do usuário

          document.querySelector('#profile-name')
              .textContent = usuario.nome;

          const welcome = document
              .querySelector('#welcome');

          if (welcome) {

              welcome.textContent =
                  `Olá, ${usuario.nome}! ` +
                  'Acompanhe suas operações técnicas.';

          }

          document.body.style.visibility = '';

          // Encerrar sessão após expiração

          const restante =
              Date.parse(session.expiraEm) - Date.now();

          if (restante <= 0) {

              sair();

          } else {

              setTimeout(sair, restante);

          }

      })

      .catch(() => {

          sair();

      });

  // Revalidar páginas restauradas pelo navegador

  window.addEventListener('pageshow', e => {

      if (e.persisted) {

          location.reload();

      }

  });

})();
