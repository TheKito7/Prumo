// =============================================
// PRUMOGO! - FOURBYTE
// Layout dinâmico por ambiente e permissões
// =============================================

window.prumogoReady = (async () => {

    const session = await import(
        '../core/session.js'
    );

    const api = await import(
        '../services/api.js'
    );

    // =========================================
    // VALIDAR AUTENTICAÇÃO
    // =========================================

    if (!api.obterSessao()) {

        session.logout();

        return null;
    }

    document.body.style.visibility = 'hidden';

    const sidebar = document.querySelector('#sidebar');

    const topbar = document.querySelector('#topbar');

    const overlay = document.querySelector('#overlay');

    const main = document.querySelector('#main');

    const paginaAtual = location.pathname

        .split('/')

        .pop();

    // =========================================
    // MÓDULOS FORA DO ESCOPO ATUAL
    // =========================================

    const rotasDesativadas = [

        'vision.html',

        'ia.html'

    ];

    if (rotasDesativadas.includes(paginaAtual)) {

        location.replace('dashboard.html');

        return null;
    }

    try {

        // =====================================
        // INICIALIZAR SESSÃO
        // =====================================

        const dados = await session.inicializarSessao();

        const usuario = dados.usuario;

        const ambiente = dados.ambiente;

        const ambientes = dados.ambientes;

        const empresa = session.isEmpresa();

        const autonomo = session.isAutonomo();

        const permite = session.possuiPermissao;

        const permiteAlguma = session.possuiAlgumaPermissao;

        // =====================================
        // CONFIGURAÇÃO DO MENU
        // =====================================

        const grupos = [

            // GERAL

            {

                titulo: 'GERAL',

                itens: [

                    {

                        nome: 'Visão geral',

                        rota: 'dashboard.html',

                        icone: '⌂',

                        visivel: true

                    },

                    {

                        nome: 'Meu perfil',

                        rota: 'perfil.html',

                        icone: '♙',

                        visivel: true

                    },

                    {

                        nome: autonomo

                            ? 'Meus clientes'

                            : 'Clientes',

                        rota: 'clientes.html',

                        icone: '♧',

                        visivel: permite(
                            'cliente.visualizar'
                        )

                    },

                    {

                        nome: autonomo

                            ? 'Minhas estruturas'

                            : 'Estruturas',

                        rota: 'estruturas.html',

                        icone: '▥',

                        visivel: permite(
                            'estrutura.visualizar'
                        )

                    }

                ]

            },

            // OPERAÇÕES

            {

                titulo: 'OPERAÇÕES',

                itens: [

                    {

                        nome: autonomo

                            ? 'Minhas inspeções'

                            : 'Inspeções',

                        rota: 'inspecoes.html',

                        icone: '☷',

                        visivel: permite(
                            'inspecao.visualizar'
                        )

                    },

                    {

                        nome: 'PrumoBuilder',

                        rota: 'modelos.html',

                        icone: '▤',

                        visivel: permite(
                            'modelo.visualizar'
                        )

                    },

                    {

                        nome: 'Ocorrências',

                        rota: 'ocorrencias.html',

                        icone: '△',

                        visivel: permite(
                            'ocorrencia.visualizar'
                        )

                    },

                    {

                        nome: 'Medições',

                        rota: 'medicoes.html',

                        icone: '⌁',

                        visivel: permite(
                            'medicao.cadastrar'
                        )

                    },

                    {

                        nome: 'Intervenções',

                        rota: 'intervencoes.html',

                        icone: '⚒',

                        visivel: permite(
                            'intervencao.visualizar'
                        )

                    },

                    {

                        nome: 'PrumoReport',

                        rota: 'relatorios.html',

                        icone: '▧',

                        visivel: permite(
                            'relatorio.visualizar'
                        )

                    }

                ]

            },

            // FERRAMENTAS

            {

                titulo: 'FERRAMENTAS',

                itens: [

                    {

                        nome: 'PrumoConnect',

                        rota: 'connect.html',

                        icone: '◇',

                        visivel: permite(
                            'ocorrencia.visualizar'
                        )

                    },

                    {

                        nome: 'Sincronização',

                        rota: 'sincronizacao.html',

                        icone: '↻',

                        visivel: permiteAlguma([

                            'sincronizacao.executar',

                            'offline.preparar'

                        ])

                    }

                ]

            },

            // ADMINISTRAÇÃO

            {

                titulo: 'ADMINISTRAÇÃO',

                itens: [

                    {

                        nome: 'Ambientes de trabalho',

                        rota: 'ambientes.html',

                        icone: '▣',

                        visivel: true

                    },

                    {

                        nome: 'Equipe e permissões',

                        rota: 'equipe.html',

                        icone: '♧',

                        visivel: permite(
                            'usuario.visualizar'
                        )

                    },

                    {

                        nome: empresa

                            ? 'Configurações da empresa'

                            : 'Configurações',

                        rota: 'configuracoes.html',

                        icone: '⚙',

                        visivel: permiteAlguma([

                            'ambiente.editar',

                            'ambiente.gerenciar'

                        ])

                    }

                ]

            }

        ];

        // =====================================
        // CONSTRUIR SIDEBAR
        // =====================================

        sidebar.innerHTML = `

            <a class="brand-app"
               href="dashboard.html">

                <img
                    src="../assets/logos/prumogo.svg"
                    alt="">

                Prumo<span>Go!</span>

            </a>

        `;

        // =====================================
        // IDENTIFICAÇÃO DO AMBIENTE
        // =====================================

        const ambienteCard = document.createElement(
            'div'
        );

        ambienteCard.className = 'sidebar-environment';

        const tipoLabel = document.createElement(
            'small'
        );

        tipoLabel.textContent = empresa

            ? 'AMBIENTE EMPRESARIAL'

            : autonomo

                ? 'AMBIENTE PROFISSIONAL'

                : 'SEM AMBIENTE';

        const ambienteNome = document.createElement(
            'strong'
        );

        ambienteNome.textContent =

            ambiente?.nome ||

            'Nenhum ambiente vinculado';

        const perfilLabel = document.createElement(
            'small'
        );

        perfilLabel.textContent =

            ambiente?.perfis

                ?.map(p => p.replace(/_/g, ' '))

                .join(' / ') ||

            'Conta pessoal';

        ambienteCard.append(

            tipoLabel,

            ambienteNome,

            perfilLabel

        );

        sidebar.append(ambienteCard);

        // =====================================
        // CRIAR GRUPOS AUTORIZADOS
        // =====================================

        for (const grupo of grupos) {

            
            const itens = grupo.itens.filter(item =>

                item.visivel &&
            
                ![
            
                    'intervencoes.html',
            
                    'relatorios.html'
            
                ].includes(item.rota) &&
            
                !(
            
                    permite('estrutura.visualizar') &&
            
                    [
            
                        'inspecoes.html',
            
                        'ocorrencias.html'
            
                    ].includes(item.rota)
            
                )
            
            );

            if (!itens.length) {
                continue;
            }

            const titulo = document.createElement('p');

            titulo.className = 'nav-label';

            titulo.textContent = grupo.titulo;

            sidebar.append(titulo);

            for (const item of itens) {

                const link = document.createElement(
                    'button'
                );

                link.type = 'button';

                link.className = 'nav-item';

                const paginaVinculada =

                    item.rota === 'estruturas.html' &&

                    [

                        'inspecoes.html',

                        'ocorrencias.html'

                    ].includes(paginaAtual);

                if (

                    paginaAtual === item.rota ||

                    paginaVinculada

                ) {

                    link.classList.add('active');

                    link.setAttribute(

                        'aria-current',

                        'page'

                    );

                }

                const icone = document.createElement(
                    'span'
                );

                icone.className = 'nav-icon';

                icone.textContent = item.icone;

                icone.setAttribute(

                    'aria-hidden',

                    'true'

                );

                link.append(

                    icone,

                    document.createTextNode(item.nome)

                );

                link.addEventListener('click', () => {

                    location.assign(item.rota);

                });

                sidebar.append(link);

            }

        }

        // =====================================
        // PROTEGER NAVEGAÇÃO DA INTERFACE
        // =====================================

        const todasRotas = grupos.flatMap(

            grupo => grupo.itens

        );

        const rotaAtual = todasRotas.find(

            item => item.rota === paginaAtual

        );

        // Intervenções agora ficam no prontuário.

        if (

            [
        
                'intervencoes.html',
        
                'relatorios.html'
        
            ].includes(paginaAtual)
        
        ) {
        
            location.replace(
        
                permite('estrutura.visualizar')
        
                    ? 'estruturas.html'
        
                    : 'dashboard.html'
        
            );
        
            return null;
        
        }

        if (rotaAtual && !rotaAtual.visivel) {

            location.replace('dashboard.html');

            return null;

        }

        // =====================================
        // CONSTRUIR TOPBAR
        // =====================================

        topbar.innerHTML = `

            <button
                type="button"
                class="icon-btn mobile-menu"
                id="menu"
                aria-controls="sidebar"
                aria-expanded="false">

                ☰ Menu

            </button>

            <label class="environment-control">

                Ambiente

                <select id="environment">
                </select>

            </label>

            <div class="top-actions">

                <span
                    id="connection"
                    class="connection"
                    role="status">

                </span>

                <button
                    type="button"
                    class="icon-btn"
                    id="notifications">

                    Notificações

                </button>

                <details class="profile">

                    <summary id="profile-name">
                    </summary>

                    <div class="profile-menu">

                        <p id="profile-role">
                        </p>

                        <button
                            type="button"
                            class="icon-btn"
                            id="my-profile">

                            Meu perfil

                        </button>

                        <button
                            type="button"
                            class="icon-btn"
                            id="my-environments">

                            Meus ambientes

                        </button>

                        <button
                            type="button"
                            class="icon-btn"
                            id="sair">

                            Sair

                        </button>

                    </div>

                </details>

            </div>

        `;

        document.querySelector('#profile-name')

            .textContent = usuario.nome;

        document.querySelector('#profile-role')

            .textContent = perfilLabel.textContent;

        // =====================================
        // SELETOR DE AMBIENTES
        // =====================================

        const seletor = document.querySelector(

            '#environment'

        );

        if (!ambientes.length) {

            const option = document.createElement(

                'option'

            );

            option.textContent =

                'Nenhum ambiente disponível';

            seletor.append(option);

            seletor.disabled = true;

        }

        for (const item of ambientes) {

            const option = document.createElement(

                'option'

            );

            option.value = item.idAmbiente;

            option.textContent = item.nome;

            option.selected =

                item.idAmbiente ===

                ambiente?.idAmbiente;

            seletor.append(option);

        }

        // =====================================
        // ALTERAR AMBIENTE
        // =====================================

        seletor.addEventListener('change', () => {

            session.selecionarAmbiente(

                seletor.value

            );

            location.assign('dashboard.html');

        });

        // =====================================
        // MENU DO USUÁRIO
        // =====================================

        document.querySelector('#my-profile')

            .addEventListener('click', () => {

                location.assign('perfil.html');

            });

        document.querySelector('#my-environments')

            .addEventListener('click', () => {

                location.assign('ambientes.html');

            });

        document.querySelector('#sair')

            .addEventListener(

                'click',

                session.logout

            );

        // =====================================
        // NOTIFICAÇÕES
        // =====================================

        const notificacoes = document.querySelector(

            '#notifications'

        );

        notificacoes.hidden = !permite(

            'notificacao.visualizar'

        );

        notificacoes.addEventListener('click', () => {

            mostrarAviso(

                'Notificações',

                'O módulo de notificações ainda será integrado.'

            );

        });

        // =====================================
        // MENU RESPONSIVO
        // =====================================

        const menu = document.querySelector('#menu');

        function abrirMenu(abrir) {

            sidebar.classList.toggle(

                'open',

                abrir

            );

            if (overlay) {

                overlay.hidden = !abrir;

            }

            menu.setAttribute(

                'aria-expanded',

                String(abrir)

            );

        }

        menu.addEventListener('click', () => {

            abrirMenu(

                !sidebar.classList.contains('open')

            );

        });

        overlay?.addEventListener('click', () => {

            abrirMenu(false);

        });

        document.addEventListener('keydown', e => {

            if (e.key === 'Escape') {

                abrirMenu(false);

            }

        });

        window.matchMedia('(max-width:800px)')

            .addEventListener('change', e => {

                if (!e.matches) {

                    abrirMenu(false);

                }

            });

        // =====================================
        // STATUS DA REDE
        // =====================================

        function atualizarConexao() {

            const elemento = document.querySelector(

                '#connection'

            );

            elemento.textContent =

                navigator.onLine

                    ? 'Rede disponível'

                    : 'Sem rede';

            elemento.classList.toggle(

                'offline',

                !navigator.onLine

            );

        }

        window.addEventListener(

            'online',

            atualizarConexao

        );

        window.addEventListener(

            'offline',

            atualizarConexao

        );

        atualizarConexao();

        // =====================================
        // MODAL DE INFORMAÇÕES
        // =====================================

        function mostrarAviso(titulo, mensagem) {

            const modal = document.querySelector(

                '#detail'

            );

            const tituloModal = document.querySelector(

                '#detail-title'

            );

            const corpoModal = document.querySelector(

                '#detail-body'

            );

            if (

                !modal ||

                !tituloModal ||

                !corpoModal

            ) {

                window.alert(mensagem);

                return;

            }

            tituloModal.textContent = titulo;

            corpoModal.textContent = mensagem;

            if (!modal.open) {

                modal.showModal();

            }

        }

        document.addEventListener('click', e => {

            const botao = e.target.closest(

                '[data-planned]'

            );

            if (!botao) {
                return;
            }

            mostrarAviso(

                botao.dataset.planned,

                'Esta funcionalidade ainda será integrada à API.'

            );

        });

        // =====================================
        // EXPIRAÇÃO DA SESSÃO
        // =====================================

        const sessao = api.obterSessao();

        const restante = sessao

            ? Date.parse(sessao.expiraEm) - Date.now()

            : 0;

        if (restante <= 0) {

            session.logout();

            return null;

        }

        setTimeout(

            session.logout,

            restante

        );

        // =====================================
        // RETORNO PELO NAVEGADOR
        // =====================================

        window.addEventListener('pageshow', e => {

            if (e.persisted) {

                location.reload();

            }

        });

        // =====================================
        // LIBERAR INTERFACE
        // =====================================

        document.body.style.visibility = '';

        return dados;

    } catch (erro) {

        console.error(

            'Erro ao inicializar o PrumoGo!:',

            erro.message

        );

        // =====================================
        // SESSÃO INVÁLIDA
        // =====================================

        if (

            erro.status === 401 ||

            !api.obterSessao()

        ) {

            session.logout();

            return null;

        }

        // =====================================
        // FALHA DE CARREGAMENTO
        // =====================================

        if (main) {

            main.replaceChildren();

            const titulo = document.createElement(

                'h1'

            );

            titulo.textContent =

                'Não foi possível carregar o ambiente';

            const mensagem = document.createElement(

                'p'

            );

            mensagem.textContent = erro.message;

            const tentar = document.createElement(

                'button'

            );

            tentar.className = 'primary';

            tentar.textContent = 'Tentar novamente';

            tentar.addEventListener('click', () => {

                location.reload();

            });

            const sair = document.createElement(

                'button'

            );

            sair.className = 'icon-btn';

            sair.textContent = 'Sair';

            sair.addEventListener(

                'click',

                session.logout

            );

            main.append(

                titulo,

                mensagem,

                tentar,

                sair

            );

        }

        document.body.style.visibility = '';

        return null;

    }

})();
