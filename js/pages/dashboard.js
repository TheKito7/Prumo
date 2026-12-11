// =============================================
// PRUMOGO! - FOURBYTE
// Dashboard dinâmico
// =============================================

(async () => {

    const dados = await window.prumogoReady;

    if (!dados) return;

    const session = await import(

        '../core/session.js'

    );

    const usuario = dados.usuario;

    const ambiente = dados.ambiente;

    const empresa = session.isEmpresa();

    const permite = session.possuiPermissao;

    const $ = seletor =>

        document.querySelector(seletor);

    // =========================================
    // CONTAS SEM AMBIENTE
    // =========================================

    if (!ambiente) {

        $('#dashboard-eyebrow').textContent =

            'CONTA PESSOAL';

        $('#welcome').textContent =

            `Olá, ${usuario.nome}!`;

        $('#no-workspace').hidden = false;

        return;

    }

    // =========================================
    // PERSONALIZAR DASHBOARD
    // =========================================

    $('#dashboard-eyebrow').textContent = empresa

        ? 'CENTRAL DE OPERAÇÕES EMPRESARIAIS'

        : 'AMBIENTE PROFISSIONAL';

    $('#dashboard-title').textContent = empresa

        ? 'Gestão da organização'

        : 'Minhas operações';

    $('#welcome').textContent =

        `Olá, ${usuario.nome}! ` +

        'Acompanhe suas atividades técnicas.';

    // =========================================
    // IDENTIFICAÇÃO DO AMBIENTE
    // =========================================

    $('#workspace-type').textContent = empresa

        ? 'EMPRESA'

        : 'AUTÔNOMO';

    $('#workspace-name').textContent =

        ambiente.nome;

    $('#workspace-role').textContent =

        ambiente.perfis

            .map(p => p.replace(/_/g, ' '))

            .join(' / ');

    $('#workspace-summary').hidden = false;

    $('#dashboard-content').hidden = false;

    // =========================================
    // NOVA INSPEÇÃO
    // =========================================

    $('#nova-inspecao').hidden = !permite(

        'inspecao.agendar'

    );

    // =========================================
    // INDICADORES
    // =========================================

    const indicadores = [

        {

            nome: empresa

                ? 'Clientes'

                : 'Meus clientes',

            permissao: 'cliente.visualizar',

            rota: 'clientes.html'

        },

        {

            nome: empresa

                ? 'Estruturas'

                : 'Minhas estruturas',

            permissao: 'estrutura.visualizar',

            rota: 'estruturas.html'

        },

        {

            nome: empresa

                ? 'Inspeções'

                : 'Minhas inspeções',

            permissao: 'inspecao.visualizar',

            rota: 'inspecoes.html'

        },

        {

            nome: 'Ocorrências abertas',

            permissao: 'ocorrencia.visualizar',

            rota: 'ocorrencias.html'

        },

        {

            nome: 'Intervenções pendentes',

            permissao: 'intervencao.visualizar',

            rota: 'intervencoes.html'

        },

        {

            nome: 'Relatórios',

            permissao: 'relatorio.visualizar',

            rota: 'relatorios.html'

        }

    ];

    // Indicadores exclusivos de empresas

    if (empresa) {

        indicadores.unshift({

            nome: 'Colaboradores',

            permissao: 'usuario.visualizar',

            rota: 'equipe.html'

        });

    }

    const container = $('#metrics');

    for (const item of indicadores) {

        if (!permite(item.permissao)) continue;

        const card = document.createElement('article');

        card.className = 'panel dynamic-metric';

        const nome = document.createElement('p');

        nome.className = 'metric-label';

        nome.textContent = item.nome;

        const valor = document.createElement('strong');

        valor.className = 'metric-value';

        // Ainda não há endpoint de indicadores.

        valor.textContent = '—';

        const detalhe = document.createElement('small');

        detalhe.textContent = 'Aguardando integração';

        const link = document.createElement('a');

        link.href = item.rota;

        link.className = 'metric-link';

        link.textContent = 'Consultar →';

        card.append(

            nome,

            valor,

            detalhe,

            link

        );

        container.append(card);

    }

    if (!container.children.length) {

        container.textContent =

            'Nenhum indicador disponível para seu perfil.';

    }

    // =========================================
    // ACESSOS RÁPIDOS
    // =========================================

    const acoes = [

        {

            nome: 'Consultar clientes',

            rota: 'clientes.html',

            permissao: 'cliente.visualizar'

        },

        {

            nome: 'Consultar estruturas',

            rota: 'estruturas.html',

            permissao: 'estrutura.visualizar'

        },

        {

            nome: 'Consultar inspeções',

            rota: 'inspecoes.html',

            permissao: 'inspecao.visualizar'

        },

        {

            nome: 'Consultar ocorrências',

            rota: 'ocorrencias.html',

            permissao: 'ocorrencia.visualizar'

        },

        {

            nome: 'Consultar relatórios',

            rota: 'relatorios.html',

            permissao: 'relatorio.visualizar'

        }

    ];

    if (empresa) {

        acoes.push({

            nome: 'Gerenciar equipe',

            rota: 'equipe.html',

            permissao: 'usuario.visualizar'

        });

    }

    for (const acao of acoes) {

        if (!permite(acao.permissao)) continue;

        const link = document.createElement('a');

        link.className = 'quick-action';

        link.href = acao.rota;

        link.textContent = acao.nome + ' →';

        $('#quick-actions').append(link);

    }

    if (!$('#quick-actions').children.length) {

        $('#quick-actions').textContent =

            'Nenhum acesso rápido disponível.';

    }

    // =========================================
    // ATIVIDADES
    // =========================================

    $('#activity-title').textContent = empresa

        ? 'Atividades da organização'

        : 'Minhas atividades recentes';

})();