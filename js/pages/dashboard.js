// =============================================
// PRUMOGO! - FOURBYTE
// Dashboard operacional
// =============================================

import {

    possuiPermissao,

    isEmpresa

} from '../core/session.js';

import {

    requisicao

} from '../services/api.js';

// =============================================
// ESTADO
// =============================================

const $ = seletor =>

    document.querySelector(seletor);

let ambiente = null;

let carregando = false;

// =============================================
// STATUS
// =============================================

const STATUS = {

    RASCUNHO: 'Rascunho',

    AGENDADA: 'Agendada',

    EM_ANDAMENTO: 'Em andamento',

    AGUARDANDO_REVISAO: 'Aguardando revisão',

    EM_REVISAO: 'Em revisão',

    CORRECAO_SOLICITADA: 'Correções solicitadas',

    FINALIZADA: 'Finalizada',

    CANCELADA: 'Cancelada'

};

// =============================================
// CORES
// =============================================

const PRIORIDADES = {

    1: '#64748B',

    2: '#16A34A',

    3: '#EAB308',

    4: '#EA580C',

    5: '#DC2626'

};

// =============================================
// UTILITÁRIOS
// =============================================

function elemento(
    tag,
    texto,
    classe
) {

    const el = document.createElement(tag);

    if (texto != null) {

        el.textContent = texto;

    }

    if (classe) {

        el.className = classe;

    }

    return el;

}

function feedback(
    mensagem = '',
    erro = false
) {

    const el = $('#dashboard-feedback');

    el.textContent = mensagem;

    el.hidden = !mensagem;

    el.classList.toggle('erro', erro);

}

function numero(valor) {

    const n = Number(valor);

    return Number.isFinite(n)

        ? n.toLocaleString('pt-BR')

        : '—';

}

function formatarData(valor) {

    if (!valor) {

        return 'Não informada';

    }

    const data = new Date(

        /Z$|[+-]\d\d:\d\d$/.test(valor)

            ? valor

            : valor + 'Z'

    );

    if (Number.isNaN(data.getTime())) {

        return 'Não informada';

    }

    return data.toLocaleString('pt-BR');

}

// =============================================
// CRIAR INDICADOR
// =============================================

function criarIndicador(
    titulo,
    valor,
    descricao,
    icone
) {

    const card = elemento(

        'article',

        null,

        'dash-metric'

    );

    const simbolo = elemento(

        'span',

        icone,

        'dash-metric-icon'

    );

    simbolo.setAttribute(

        'aria-hidden',

        'true'

    );

    const link = elemento(

        'a',

        'Consultar estruturas →',

        'dash-link'

    );

    link.href = 'estruturas.html';

    card.append(

        simbolo,

        elemento(

            'span',

            titulo,

            'dash-metric-label'

        ),

        elemento(

            'strong',

            numero(valor),

            'dash-metric-value'

        ),

        elemento(

            'small',

            descricao

        ),

        link

    );

    return card;

}

// =============================================
// RENDERIZAR INDICADORES
// =============================================

function renderizarIndicadores(dados) {

    const container = $('#metrics');

    container.replaceChildren();

    // =========================================
    // ESTRUTURAS
    // =========================================

    if (dados.estruturas) {

        const e = dados.estruturas;

        container.append(

            criarIndicador(

                'Estruturas cadastradas',

                e.total,

                `${numero(e.ativas)} estruturas ativas`,

                '▥'

            )

        );

    }

    // =========================================
    // INSPEÇÕES
    // =========================================

    if (dados.inspecoes) {

        const i = dados.inspecoes;

        container.append(

            criarIndicador(

                'Inspeções técnicas',

                i.total,

                `${numero(i.andamento)} em andamento`,

                '☷'

            )

        );

    }

    // =========================================
    // OCORRÊNCIAS
    // =========================================

    if (dados.ocorrencias) {

        const o = dados.ocorrencias;

        container.append(

            criarIndicador(

                'Ocorrências abertas',

                o.abertas,

                `${numero(o.criticas)} críticas`,

                '△'

            )

        );

    }

    // =========================================
    // INTERVENÇÕES
    // =========================================

    if (dados.intervencoes) {

        const i = dados.intervencoes;

        container.append(

            criarIndicador(

                'Intervenções pendentes',

                i.pendentes,

                `${numero(i.emExecucao)} em execução`,

                '⚒'

            )

        );

    }

    // =========================================
    // RELATÓRIOS
    // =========================================

    if (dados.relatorios) {

        const r = dados.relatorios;

        const aprovados =

            Number(r.aprovados || 0) +

            Number(r.emitidos || 0);

        container.append(

            criarIndicador(

                'Relatórios técnicos',

                r.total,

                `${numero(aprovados)} aprovados ou emitidos`,

                '▧'

            )

        );

    }

    if (!container.children.length) {

        container.append(

            elemento(

                'p',

                'Nenhum indicador disponível.',

                'dash-vazio'

            )

        );

    }

}

// =============================================
// GRÁFICOS
// =============================================

function renderizarGrafico(
    container,
    dados,
    total
) {

    container.replaceChildren();

    for (const item of dados) {

        const bloco = elemento(

            'div',

            null,

            'dash-grafico-item'

        );

        const label = elemento(

            'div',

            null,

            'dash-grafico-label'

        );

        const quantidade = Number(

            item.valor || 0

        );

        label.append(

            elemento('span', item.nome),

            elemento('strong', numero(quantidade))

        );

        const trilha = elemento(

            'div',

            null,

            'dash-trilha'

        );

        const barra = elemento(

            'span',

            null,

            'dash-barra'

        );

        const percentual = total > 0

            ? Math.min(

                100,

                Math.max(

                    0,

                    quantidade / total * 100

                )

            )

            : 0;

        barra.style.width =

            `${percentual}%`;

        barra.style.backgroundColor =

            item.cor || '#247b77';

        trilha.setAttribute(

            'role',

            'img'

        );

        trilha.setAttribute(

            'aria-label',

            `${item.nome}: ${quantidade} de ${total}`

        );

        trilha.append(barra);

        bloco.append(label, trilha);

        container.append(bloco);

    }

    if (!dados.length) {

        container.append(

            elemento(

                'p',

                'Nenhum registro disponível.',

                'dash-vazio'

            )

        );

    }

}

// =============================================
// GRÁFICO DAS INSPEÇÕES
// =============================================

function renderizarInspecoes(dados) {

    const painel = $('#painel-inspecoes');

    painel.hidden = !dados;

    if (!dados) {

        return;

    }

    const principais = [

        {

            nome: 'Agendadas',

            valor: dados.agendadas,

            cor: '#EAB308'

        },

        {

            nome: 'Em andamento',

            valor: dados.andamento,

            cor: '#2563EB'

        },

        {

            nome: 'Aguardando revisão',

            valor: dados.aguardandoRevisao,

            cor: '#9333EA'

        },

        {

            nome: 'Finalizadas',

            valor: dados.finalizadas,

            cor: '#16A34A'

        },

        {

            nome: 'Canceladas',

            valor: dados.canceladas,

            cor: '#DC2626'

        }

    ];

    const total = Number(dados.total || 0);

    const contabilizadas = principais.reduce(

        (soma, item) =>

            soma + Number(item.valor || 0),

        0

    );

    principais.push({

        nome: 'Outras situações',

        valor: Math.max(

            0,

            total - contabilizadas

        ),

        cor: '#64748B'

    });

    renderizarGrafico(

        $('#grafico-inspecoes'),

        principais,

        total

    );

}

// =============================================
// GRÁFICO DAS OCORRÊNCIAS
// =============================================

function renderizarOcorrencias(dados) {

    const painel = $('#painel-ocorrencias');

    painel.hidden = !Array.isArray(dados);

    if (!Array.isArray(dados)) {

        return;

    }

    const prioridades = dados.map(p => ({

        nome: p.nome,

        valor: p.total,

        cor:

            PRIORIDADES[p.nivel] ||

            '#64748B'

    }));

    const total = prioridades.reduce(

        (soma, item) =>

            soma + Number(item.valor || 0),

        0

    );

    renderizarGrafico(

        $('#grafico-ocorrencias'),

        prioridades,

        total

    );

}

// =============================================
// INSPEÇÕES RECENTES
// =============================================

function renderizarRecentes(dados) {

    const painel = $('#painel-recentes');

    const container = $('#inspecoes-recentes');

    painel.hidden = !Array.isArray(dados);

    container.replaceChildren();

    if (!Array.isArray(dados)) {

        return;

    }

    if (!dados.length) {

        container.append(

            elemento(

                'p',

                'Nenhuma inspeção cadastrada.',

                'dash-vazio'

            )

        );

        return;

    }

    for (const i of dados) {

        const registro = elemento(

            'article',

            null,

            'dash-registro'

        );

        const info = elemento(

            'div',

            null,

            'dash-registro-info'

        );

        info.append(

            elemento(

                'h3',

                i.titulo

            ),

            elemento(

                'p',

                [

                    i.codigo,

                    i.estrutura

                ].filter(Boolean).join(' · ')

            ),

            elemento(

                'p',

                'Início previsto: ' +

                formatarData(i.dataPrevistaInicio)

            )

        );

        const status = elemento(

            'span',

            STATUS[i.status] ||

                i.status ||

                'Não informado',

            'dash-status'

        );

        status.dataset.status = i.status || '';

        const link = elemento(

            'a',

            'Acessar prontuário →',

            'dash-link'

        );

        const params = new URLSearchParams({

            idEstrutura: i.idEstrutura,

            aba: 'inspecoes'

        });

        link.href =

            'estruturas.html?' + params;

        const acoes = elemento(

            'div',

            null,

            'dash-registro-acoes'

        );

        acoes.append(

            status,

            link

        );

        registro.append(

            info,

            acoes

        );

        container.append(registro);

    }

}

// =============================================
// ACESSOS RÁPIDOS
// =============================================

function renderizarAcessos() {

    const container = $('#quick-actions');

    container.replaceChildren();

    const acessos = [

        {

            nome: 'Estruturas e prontuários',

            rota: 'estruturas.html',

            permissao: 'estrutura.visualizar'

        },

        {

            nome: 'Clientes',

            rota: 'clientes.html',

            permissao: 'cliente.visualizar'

        },

        {

            nome: 'Biblioteca de modelos',

            rota: 'modelos.html',

            permissao: 'modelo.visualizar'

        },

        {

            nome: 'Equipe e permissões',

            rota: 'equipe.html',

            permissao: 'usuario.visualizar'

        }

    ];

    for (const item of acessos) {

        if (!possuiPermissao(item.permissao)) {

            continue;

        }

        const link = elemento(

            'a',

            null,

            'dash-quick-action'

        );

        link.href = item.rota;

        link.append(

            elemento('span', item.nome),

            elemento('span', '→')

        );

        container.append(link);

    }

    if (!container.children.length) {

        container.append(

            elemento(

                'p',

                'Nenhum acesso disponível para seu perfil.',

                'dash-vazio'

            )

        );

    }

}

// =============================================
// CARREGAR DASHBOARD
// =============================================

async function carregarDashboard() {

    if (

        carregando ||

        !ambiente

    ) {

        return;

    }

    carregando = true;

    const botao = $('#atualizar-dashboard');

    botao.disabled = true;

    botao.textContent = 'Atualizando...';

    feedback('Carregando indicadores operacionais...');

    try {

        const dados = await requisicao(

            `/ambientes/${encodeURIComponent(

                ambiente.idAmbiente

            )}/dashboard`

        );

        if (

            !dados ||

            !dados.indicadores ||

            String(dados.idAmbiente).toLowerCase()

                !==

            String(ambiente.idAmbiente).toLowerCase()

        ) {

            throw new Error(

                'Resposta inválida do dashboard.'

            );

        }

        renderizarIndicadores(

            dados.indicadores

        );

        renderizarInspecoes(

            dados.indicadores.inspecoes

        );

        renderizarOcorrencias(

            dados.ocorrenciasPorPrioridade

        );

        renderizarRecentes(

            dados.inspecoesRecentes

        );

        $('#ultima-atualizacao').textContent =

            'Atualizado em ' +

            formatarData(dados.atualizadoEm);

        feedback();

    } catch (erro) {

        $('#metrics').replaceChildren();

        $('#painel-inspecoes').hidden = true;

        $('#painel-ocorrencias').hidden = true;

        $('#painel-recentes').hidden = true;

        $('#ultima-atualizacao').textContent =

            'Indicadores indisponíveis';

        feedback(

            erro.message ||

                'Não foi possível carregar os indicadores.',

            true

        );

    } finally {

        carregando = false;

        botao.disabled = false;

        botao.textContent = 'Atualizar';

    }

}

// =============================================
// INICIALIZAR
// =============================================

async function inicializar() {

    try {

        const dados = await window.prumogoReady;

        if (!dados) {

            return;

        }

        const usuario = dados.usuario;

        ambiente = dados.ambiente;

        $('#welcome').textContent =

            `Olá, ${usuario?.nome || 'profissional'}! ` +

            'Acompanhe suas atividades técnicas.';

        if (!ambiente) {

            $('#dashboard-eyebrow').textContent =

                'CONTA PESSOAL';

            $('#no-workspace').hidden = false;

            return;

        }

        $('#dashboard-eyebrow').textContent = isEmpresa()

            ? 'CENTRAL DE OPERAÇÕES EMPRESARIAIS'

            : 'AMBIENTE PROFISSIONAL';

        $('#dashboard-title').textContent =

            'Gestão técnica integrada';

        $('#workspace-name').textContent =

            ambiente.nome;

        $('#workspace-role').textContent =

            (ambiente.perfis || [])

                .map(p =>

                    p.replaceAll('_', ' ')

                )

                .join(' / ');

        $('#dashboard-content').hidden = false;

        $('#acessar-estruturas').hidden =

            !possuiPermissao('estrutura.visualizar');

        renderizarAcessos();

        if (!possuiPermissao('estrutura.visualizar')) {

            $('#atualizar-dashboard').hidden = true;

            $('#ultima-atualizacao').textContent =

                'Painel indisponível para este perfil';

            feedback(

                'Seu perfil não possui acesso aos indicadores de estruturas.'

            );

            return;

        }

        $('#atualizar-dashboard')

            .addEventListener(

                'click',

                carregarDashboard

            );

        await carregarDashboard();

    } catch (erro) {

        feedback(erro.message, true);

    }

}

inicializar();