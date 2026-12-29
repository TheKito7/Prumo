// PRUMOGO! — FOURBYTE | Dashboard e PrumoAnalytics

import { possuiPermissao, isEmpresa, obterAmbienteAtual } from '../core/session.js';
import { requisicao } from '../services/api.js';

import {
    ANALYTICS_COLORS,
    analyticsIcon,
    renderizarGraficoTemporal,
    renderizarDistribuicoes,
    renderizarComparativoEstruturas,
    criarTabelaDados,
    alternarTelaCheia,
    destruirTodosGraficos,
    redimensionarGraficos,
    renderizarEstadoVazio
} from '../components/analytics-charts.js?v=20261228-4';

import {
    ANALYTICS_FILTERS,
    inicializarFiltrosAnalytics,
    preencherOpcoesFiltro
} from '../components/analytics-filters.js?v=20261228-4';

import {
    inicializarExportacaoAnalytics
} from '../components/analytics-export.js?v=20261228-4';

console.info('PrumoGo! Dashboard 20261228-4');

const $ = id => document.getElementById(id);

const lista = v => Array.isArray(v) ? v : [];

const num = v =>
    v == null ||
    v === '' ||
    !Number.isFinite(Number(v))
        ? null
        : Number(v);

const fmt = v => num(v) === null
    ? 'N/D'
    : num(v).toLocaleString('pt-BR', {
        maximumFractionDigits: 1
    });

const mesmoId = (a,b) =>
    a != null &&
    b != null &&
    String(a).toLowerCase() === String(b).toLowerCase();

const total = (a,b) =>
    num(a) !== null && num(b) !== null ? a-b : null;

const dataUTC = v =>
    v && !/[zZ]$|[+-]\d\d:\d\d$/.test(v) ? v+'Z' : v;

function data(v) {
    const d = new Date(dataUTC(v));

    return v && !isNaN(+d)
        ? d.toLocaleString('pt-BR', {
            dateStyle:'short',
            timeStyle:'short'
        })
        : 'Não informada';
}

// =============================================
// CONFIGURAÇÕES
// =============================================

const STATUS = {
    RASCUNHO:'Rascunho',
    AGENDADA:'Agendada',
    EM_ANDAMENTO:'Em andamento',
    AGUARDANDO_REVISAO:'Aguardando revisão',
    EM_REVISAO:'Em revisão',
    CORRECAO_SOLICITADA:'Correções solicitadas',
    FINALIZADA:'Finalizada',
    CANCELADA:'Cancelada',
    ABERTA:'Aberta',
    EM_ANALISE:'Em análise',
    EM_ACOMPANHAMENTO:'Em acompanhamento',
    AGUARDANDO_INTERVENCAO:'Aguardando intervenção',
    EM_INTERVENCAO:'Em intervenção',
    AGUARDANDO_VERIFICACAO:'Aguardando verificação',
    ENCERRADA:'Encerrada',
    REABERTA:'Reaberta',
    DESCARTADA:'Descartada',
    PLANEJADA:'Planejada',
    AGUARDANDO_APROVACAO:'Aguardando aprovação',
    APROVADA:'Aprovada',
    EM_EXECUCAO:'Em execução',
    SUSPENSA:'Suspensa',
    EXECUCAO_CONCLUIDA:'Execução concluída',
    VALIDADA:'Validada',
    RETRABALHO:'Retrabalho',
    ATIVO:'Ativo',
    INATIVO:'Inativo',
    EM_MANUTENCAO:'Em manutenção',
    DESATIVADO:'Desativado'
};

const status = s => STATUS[s] || s || 'Não informado';

const STATUS_I = [
    'RASCUNHO',
    'AGENDADA',
    'EM_ANDAMENTO',
    'AGUARDANDO_REVISAO',
    'EM_REVISAO',
    'CORRECAO_SOLICITADA',
    'FINALIZADA',
    'CANCELADA'
];

const STATUS_V = [
    'RASCUNHO',
    'PLANEJADA',
    'AGUARDANDO_APROVACAO',
    'APROVADA',
    'EM_EXECUCAO',
    'SUSPENSA',
    'EXECUCAO_CONCLUIDA',
    'AGUARDANDO_VERIFICACAO',
    'VALIDADA',
    'RETRABALHO',
    'CANCELADA'
];

const MOD = {

    estruturas:{
        label:'Estruturas',
        permission:'estrutura.visualizar',
        icon:'building'
    },

    inspecoes:{
        label:'Inspeções',
        permission:'inspecao.visualizar',
        icon:'clipboard',
        color:ANALYTICS_COLORS.primary
    },

    ocorrencias:{
        label:'Ocorrências',
        permission:'ocorrencia.visualizar',
        icon:'alert',
        color:ANALYTICS_COLORS.secondary
    },

    intervencoes:{
        label:'Intervenções',
        permission:'intervencao.visualizar',
        icon:'wrench',
        color:ANALYTICS_COLORS.tealLight
    },

    relatorios:{
        label:'Relatórios',
        permission:'relatorio.visualizar',
        icon:'file'
    }
};

const permitido = k => possuiPermissao(MOD[k].permission);

const FIELD = k => $(ANALYTICS_FILTERS[k].id);

let ambiente;
let filtros;
let exportador;
let snapshot = null;
let catalogo = [];
let carregando = false;
let analyticsVisitado = false;

// =============================================
// COMPONENTES AUXILIARES
// =============================================

function el(tag, texto, classe) {

    const e = document.createElement(tag);

    if (texto != null) {
        e.textContent = String(texto);
    }

    if (classe) {
        e.className = classe;
    }

    return e;
}

function icon(nome, classe) {

    const e = el('span',null,classe);

    e.setAttribute('aria-hidden','true');

    const paths = {

        building:
            'M3 21V3h12v18M15 10h6v11M1 21h22M7 7h4M7 11h4M7 15h4M7 19h4',

        clipboard:
            'M8 3h8v4H8zM6 5H4v16h16V5h-2M8 12h8M8 16h8',

        alert:
            'M12 3 2 21h20L12 3ZM12 9v5M12 17v1',

        wrench:
            'M14 6a5 5 0 0 0-6 6L3 17l4 4 5-5a5 5 0 0 0 6-6l-4 3-3-3 3-4Z',

        file:
            'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8',

        users:
            'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8'
    };

    if (!paths[nome]) {

        e.innerHTML = analyticsIcon('chart',22);

    } else {

        const svg = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'svg'
        );

        for (const [key,value] of Object.entries({
            viewBox:'0 0 24 24',
            width:'22',
            height:'22',
            fill:'none',
            stroke:'currentColor',
            'stroke-width':'1.6',
            'stroke-linecap':'round',
            'stroke-linejoin':'round'
        })) {
            svg.setAttribute(key,value);
        }

        const path = document.createElementNS(
            svg.namespaceURI,
            'path'
        );

        path.setAttribute('d',paths[nome]);

        svg.append(path);
        e.append(svg);
    }

    return e;
}

function link(texto,href,classe='dash-link') {

    const a = el('a',texto,classe);

    a.href = href;

    return a;
}

function botao(texto,acao,classe='icon-btn') {

    const b = el('button',texto,classe);

    b.type = 'button';

    b.addEventListener('click',acao);

    return b;
}

function feedback(id,msg='',erro=false) {

    const e = $(id);

    if (!e) return;

    e.textContent = msg;
    e.hidden = !msg;

    e.classList.toggle('is-error',erro);
    e.classList.toggle('erro',erro);
}

function vazio(c,msg) {

    c.replaceChildren(
        el('p',msg,'dash-vazio')
    );
}

function prontuario(id,aba='resumo') {

    return id
        ? 'estruturas.html?' + new URLSearchParams({
            idEstrutura:id,
            aba
        })
        : 'estruturas.html';
}

function badge(s) {

    const e = el('span',status(s),'dash-status');

    e.dataset.status = s || '';

    return e;
}

function rota(s='') {

    return '/ambientes/' +
        encodeURIComponent(ambiente.idAmbiente) +
        '/dashboard' +
        s;
}

function validarResposta(d) {

    if (
        !d?.indicadores ||
        !mesmoId(d.idAmbiente,ambiente.idAmbiente) ||
        !mesmoId(
            obterAmbienteAtual()?.idAmbiente,
            ambiente.idAmbiente
        )
    ) {
        throw new Error(
            'Resposta incompatível com o ambiente ativo.'
        );
    }
}

function indicadoresAutorizados(d) {

    return Object.fromEntries(
        Object.keys(MOD)
            .filter(k=>permitido(k)&&d[k]!=null)
            .map(k=>[k,d[k]])
    );
}

// =============================================
// 01 — VISÃO OPERACIONAL
// =============================================

function renderizarIndicadores(d) {

    const c = $('metrics');

    c.replaceChildren();

    const itens = [
        ['estruturas','Estruturas cadastradas','total','ativas','ativas'],
        ['inspecoes','Inspeções técnicas','total','andamento','em andamento'],
        ['ocorrencias','Ocorrências abertas','abertas','criticas','críticas'],
        ['intervencoes','Intervenções pendentes','pendentes','emExecucao','em execução'],
        ['relatorios','Relatórios técnicos','total',null,'']
    ];

    for (const [k,nome,campo,sub,rotulo] of itens) {

        if (!d[k]) continue;

        const a = el('article',null,'dash-metric');

        const desc = sub
            ? fmt(d[k][sub])+' '+rotulo
            : fmt(
                num(d[k].aprovados)===null ||
                num(d[k].emitidos)===null
                    ? null
                    : Number(d[k].aprovados)+Number(d[k].emitidos)
            )+' aprovados ou emitidos';

        a.append(
            icon(MOD[k].icon,'dash-metric-icon'),
            el('span',nome,'dash-metric-label'),
            el('strong',fmt(d[k][campo]),'dash-metric-value'),
            el('small',desc)
        );

        if (k==='ocorrencias' && d[k].criticas>0) {

            a.dataset.level = 'critical';
        }

        c.append(a);
    }

    if (!c.children.length) {

        vazio(c,'Nenhum indicador disponível para seu perfil.');
    }
}

function renderizarAlertas(d) {

    const c = $('dash-alertas');

    c.replaceChildren();

    const itens = [

        ['Ocorrências críticas',
            d.ocorrencias?.criticas,
            'critical'],

        ['Inspeções com prazo vencido',
            d.inspecoes?.atrasadas,
            'warning'],

        ['Inspeções aguardando revisão',
            d.inspecoes?.aguardandoRevisao,
            'warning'],

        ['Intervenções pendentes',
            d.intervencoes?.pendentes,
            'warning'],

        ['Intervenções aguardando verificação',
            d.intervencoes?.aguardandoVerificacao,
            'warning']

    ].filter(i=>num(i[1])!==null);

    $('painel-atencao').hidden = !itens.length;

    for (const [nome,n,nivel] of itens) {

        const a = el('article',null,'dash-alert');

        if (n>0) {

            a.dataset.level = nivel;
        }

        a.append(
            el('span',nome),
            el('strong',fmt(n))
        );

        c.append(a);
    }
}

function barras(c,itens,n,msg) {

    c.replaceChildren();

    if (!itens.length || !(n>0)) {

        vazio(c,msg);

        return;
    }

    for (const [nome,valor,nivel] of itens) {

        const a = el(
            'div',
            null,
            'dash-bar-row dash-grafico-item'
        );

        const rot = el(
            'div',
            null,
            'dash-bar-label dash-grafico-label'
        );

        rot.append(
            el('span',nome),
            el('strong',fmt(valor))
        );

        const track = el(
            'div',
            null,
            'dash-bar-track dash-trilha'
        );

        track.setAttribute('aria-hidden','true');

        const fill = el(
            'span',
            null,
            'dash-bar-fill dash-barra'
        );

        fill.style.width =
            Math.max(
                0,
                Math.min(
                    100,
                    (num(valor)??0)/n*100
                )
            )+'%';

        fill.style.background =
            nivel===5 && valor>0
                ? '#a12630'
                : '#237a76';

        track.append(fill);

        a.append(rot,track);

        c.append(a);
    }
}

function renderizarDistribuicaoOperacional(d,prioridades) {

    const i = d.inspecoes;

    $('painel-inspecoes').hidden = !i;

    if (i) {

        const itens = [
            ['Agendadas',i.agendadas],
            ['Em andamento',i.andamento],
            ['Aguardando revisão',i.aguardandoRevisao],
            ['Finalizadas',i.finalizadas],
            ['Canceladas',i.canceladas]
        ];

        const outras =
            i.total -
            itens.reduce(
                (t,r)=>t+(num(r[1])??0),
                0
            );

        if (outras>0) {

            itens.push(['Outras situações',outras]);
        }

        barras(
            $('grafico-inspecoes'),
            itens,
            i.total,
            'Nenhuma inspeção registrada.'
        );
    }

    $('painel-ocorrencias').hidden =
        !d.ocorrencias ||
        !Array.isArray(prioridades);

    if (!$('painel-ocorrencias').hidden) {

        barras(
            $('grafico-ocorrencias'),
            prioridades.map(
                p=>[p.nome,p.total,Number(p.nivel)]
            ),
            prioridades.reduce(
                (s,p)=>s+(num(p.total)??0),
                0
            ),
            'Nenhuma ocorrência aberta registrada.'
        );
    }
}

function renderizarEstruturas(rows) {

    const c = $('dash-estruturas');

    c.replaceChildren();

    $('painel-estruturas').hidden =
        !permitido('estruturas') ||
        !Array.isArray(rows);

    if ($('painel-estruturas').hidden) return;

    if (!rows.length) {

        vazio(c,'Nenhuma estrutura disponível para seu perfil.');

        return;
    }

    for (const r of rows) {

        const a = el('article',null,'dash-structure');

        const h = el('div',null,'dash-structure-head');

        const info = el('div');

        info.append(
            el('h3',r.nome),
            el('small',r.codigo,'dash-structure-code')
        );

        h.append(info,badge(r.status));

        const b = el('div',null,'dash-structure-body');

        const m = el(
            'div',
            null,
            'dash-structure-metrics dash-mini-metrics'
        );

        for (const [k,t,n] of [

            ['inspecoes','Inspeções',r.inspecoes],
            ['ocorrencias','Abertas',r.ocorrenciasAbertas],
            ['intervencoes','Pendentes',r.intervencoesPendentes]

        ]) {

            if (!permitido(k) || num(n)===null) continue;

            const x = el('div');

            x.append(
                el('strong',fmt(n)),
                el('small',t)
            );

            m.append(x);
        }

        b.append(m);

        const f = el('div',null,'dash-structure-footer');

        f.append(
            link(
                'Acessar prontuário →',
                prontuario(r.idEstrutura)
            )
        );

        a.append(h,b,f);

        c.append(a);
    }
}

function renderizarRecentes(rows) {

    const c = $('inspecoes-recentes');

    c.replaceChildren();

    $('painel-recentes').hidden =
        !permitido('inspecoes') ||
        !Array.isArray(rows);

    if ($('painel-recentes').hidden) return;

    if (!rows.length) {

        vazio(c,'Nenhuma inspeção cadastrada.');

        return;
    }

    const wrap = el('div',null,'dash-table-scroll');

    const table = el(
        'table',
        null,
        'dash-table dash-data-table'
    );

    const head = el('thead');
    const tr = el('tr');

    for (const t of [
        'Inspeção',
        'Estrutura',
        'Início previsto',
        'Situação',
        'Prontuário'
    ]) {

        const th = el('th',t);

        th.scope = 'col';

        tr.append(th);
    }

    head.append(tr);

    const body = el('tbody');

    for (const r of rows) {

        const row = el('tr');
        const title = el('td');
        const sit = el('td');
        const action = el('td');

        title.append(
            el('strong',r.titulo),
            el('small',r.codigo)
        );

        sit.append(badge(r.status));

        action.append(
            link(
                'Acessar →',
                prontuario(r.idEstrutura,'inspecoes')
            )
        );

        row.append(
            title,
            el('td',r.estrutura),
            el('td',data(r.dataPrevistaInicio)),
            sit,
            action
        );

        body.append(row);
    }

    table.append(head,body);

    wrap.append(table);

    c.append(wrap);
}

function acoes() {

    const c = $('quick-actions');

    c.replaceChildren();

    const items = [

        [
            'Estruturas e prontuários',
            'Consultar patrimônio e histórico técnico',
            'estruturas.html',
            'estrutura.visualizar',
            'building'
        ],

        [
            'Planejar inspeção',
            'Selecionar a estrutura da atividade',
            'estruturas.html',
            'inspecao.agendar',
            'clipboard'
        ],

        [
            'Clientes',
            'Consultar cadastros vinculados',
            'clientes.html',
            'cliente.visualizar',
            'users'
        ],

        [
            'Biblioteca de modelos',
            'Consultar formulários de inspeção',
            'modelos.html',
            'modelo.visualizar',
            'file'
        ],

        [
            'Equipe e permissões',
            'Consultar integrantes do ambiente',
            'equipe.html',
            'usuario.visualizar',
            'users'
        ]
    ];

    for (const [t,desc,url,p,i] of items) {

        if (
            !possuiPermissao(p) ||
            (p==='inspecao.agendar'&&!permitido('estruturas'))
        ) continue;

        const a = link('',url,'dash-quick-action');

        const info = el('span');

        info.append(
            el('strong',t),
            el('small',desc)
        );

        a.append(
            icon(i,'dash-quick-icon'),
            info,
            el('span','→','dash-quick-arrow')
        );

        c.append(a);
    }

    if (!c.children.length) {

        vazio(c,'Nenhuma ação disponível para seu perfil.');
    }
}

async function carregarDashboard() {

    if (
        carregando ||
        !ambiente ||
        !permitido('estruturas')
    ) return;

    carregando = true;

    const b = $('atualizar-dashboard');

    b.disabled = true;
    b.textContent = 'Atualizando...';

    feedback(
        'dashboard-feedback',
        'Carregando indicadores...'
    );

    try {

        const d = await requisicao(rota());

        validarResposta(d);

        const i = indicadoresAutorizados(d.indicadores);

        renderizarIndicadores(i);

        renderizarAlertas(i);

        renderizarDistribuicaoOperacional(
            i,
            d.ocorrenciasPorPrioridade
        );

        renderizarEstruturas(d.estruturasMonitoradas);

        renderizarRecentes(d.inspecoesRecentes);

        $('ultima-atualizacao').textContent =
            'Atualizado em '+data(d.atualizadoEm);

        feedback('dashboard-feedback');

    } catch (e) {

        $('metrics').replaceChildren();

        for (const id of [
            'painel-atencao',
            'painel-inspecoes',
            'painel-ocorrencias',
            'painel-estruturas',
            'painel-recentes'
        ]) {

            $(id).hidden = true;
        }

        $('ultima-atualizacao').textContent =
            'Indicadores indisponíveis';

        feedback(
            'dashboard-feedback',
            e.message || 'Não foi possível consultar o painel.',
            true
        );

    } finally {

        carregando = false;

        b.disabled = false;
        b.textContent = 'Atualizar';
    }
}

// =============================================
// 02 — FILTROS, CATÁLOGOS E DADOS ANALÍTICOS
// =============================================

function opcoes(key,items,selected='') {

    const field = FIELD(key);

    const values = items.map(i=>({
        value:String(i.id),
        label:String(i.nome)
    }));

    if (
        selected &&
        !values.some(i=>i.value===String(selected))
    ) {

        values.push({
            value:String(selected),
            label:'Seleção atual (sem registros)'
        });
    }

    preencherOpcoesFiltro(key,values);

    field.value = String(selected||'');
}

function sincronizarEstruturas(limpar=false) {

    const cliente = FIELD('idCliente').value;

    const campo = FIELD('idEstrutura');

    const ids = new Set(
        catalogo
            .filter(r=>!cliente||mesmoId(r.idCliente,cliente))
            .map(r=>String(r.idEstrutura))
    );

    for (const o of campo.options) {

        o.hidden = Boolean(
            o.value &&
            cliente &&
            !ids.has(o.value)
        );
    }

    if (limpar && campo.selectedOptions[0]?.hidden) {

        campo.value = '';
    }
}

function atualizarCatalogos(d,f) {

    catalogo = lista(d.estruturas);

    const clientes = new Map();

    if (possuiPermissao('cliente.visualizar')) {

        for (const r of catalogo) {

            if (r.idCliente && r.cliente) {

                clientes.set(r.idCliente,r.cliente);
            }
        }
    }

    opcoes(
        'idCliente',
        [...clientes].map(([id,nome])=>({id,nome})),
        f.idCliente
    );

    opcoes(
        'idEstrutura',
        catalogo.map(r=>({
            id:r.idEstrutura,
            nome:r.nome
        })),
        f.idEstrutura
    );

    if (permitido('inspecoes')) {

        opcoes(
            'idEspecialidade',
            lista(d.filtros?.especialidades),
            f.idEspecialidade
        );

        opcoes(
            'idResponsavel',
            lista(d.filtros?.responsaveis),
            f.idResponsavel
        );
    }

    sincronizarEstruturas();
}

const periodoMes = r =>
    String(r.ano)+'-'+String(r.mes).padStart(2,'0');

function agregar(rows,key,label) {

    const map = new Map();

    for (const r of rows) {

        const k = key(r);

        if (k==null) continue;

        const id = String(k);

        const anterior = map.get(id);

        map.set(id,{
            key:id,
            label:label(r),
            value:(anterior?.value??0)+(num(r.total)??0)
        });
    }

    return [...map.values()];
}

function montarKpis(d,series) {

    const a = d.indicadores;

    const itens = [];

    function add(
        group,
        label,
        value,
        type,
        methodology,
        numerator=null,
        denominator=null
    ) {

        const n = num(value);

        itens.push({

            group,

            categoria:{
                patrimonio:'Patrimônio e inspeções',
                ocorrencias:'Ocorrências',
                intervencoes:'Intervenções'
            }[group],

            label,
            value:n,
            type,
            methodology,
            numerator,
            denominator
        });
    }

    const i = a.inspecoes;
    const o = a.ocorrencias;
    const v = a.intervencoes;
    const e = a.estruturas;

    if (e && permitido('estruturas')) {

        add(
            'patrimonio',
            'Estruturas selecionadas',
            e.total,
            'number',
            'Estruturas autorizadas que atendem aos filtros gerais.'
        );
    }

    if (i && permitido('inspecoes')) {

        add(
            'patrimonio',
            'Inspeções no período',
            i.total,
            'number',
            'Inspeções criadas no período e com os filtros de inspeção selecionados.'
        );

        add(
            'patrimonio',
            'Conclusão de inspeções',
            i.taxaConclusao,
            'percent',
            'Finalizadas ÷ inspeções não canceladas × 100.',
            i.finalizadas,
            total(i.total,i.canceladas)
        );

        const idsAtivos = new Set(

            lista(d.estruturas)

                .filter(r=>r.status==='ATIVO')

                .map(r=>String(r.idEstrutura).toLowerCase())
        );

        const cobertas = new Set(

            lista(series.inspecoes)

                .filter(
                    r=>
                        r.status==='FINALIZADA' &&
                        idsAtivos.has(
                            String(r.idEstrutura).toLowerCase()
                        )
                )

                .map(r=>String(r.idEstrutura).toLowerCase())
        );

        add(
            'patrimonio',
            'Cobertura de inspeções',
            i.cobertura,
            'percent',
            'Estruturas ativas com ao menos uma inspeção finalizada ÷ estruturas ativas selecionadas × 100.',
            cobertas.size,
            e?.ativas
        );

        add(
            'patrimonio',
            'Cumprimento de prazos',
            i.cumprimentoPrazo,
            'percent',
            'Finalizadas até a data prevista de fim ÷ finalizadas com ambas as datas disponíveis × 100.',
            i.noPrazo,
            i.avaliaveis
        );
    }

    if (o && permitido('ocorrencias')) {

        add(
            'ocorrencias',
            'Ocorrências no período',
            o.total,
            'number',
            'Ocorrências criadas no período e com a prioridade selecionada.'
        );

        add(
            'ocorrencias',
            'Resolução de ocorrências',
            o.taxaResolucao,
            'percent',
            'Encerradas ÷ ocorrências não descartadas × 100.',
            o.encerradas,
            total(o.total,o.descartadas)
        );

        add(
            'ocorrencias',
            'Criticidade das abertas',
            o.criticidade,
            'percent',
            'Ocorrências abertas de nível 5 ÷ ocorrências abertas × 100.',
            o.criticas,
            o.abertas
        );

        add(
            'ocorrencias',
            'Tempo médio de resolução',
            o.tempoMedioDias,
            'days',
            'Média dos dias entre identificação e encerramento, para registros encerrados com datas válidas e duração não negativa.',
            null,
            o.comDatas
        );
    }

    if (v && permitido('intervencoes')) {

        add(
            'intervencoes',
            'Intervenções no período',
            v.total,
            'number',
            'Intervenções criadas no período e com o status selecionado.'
        );

        add(
            'intervencoes',
            'Execução de intervenções',
            v.taxaExecucao,
            'percent',
            'Concluídas, aguardando verificação ou validadas ÷ não canceladas × 100.',
            v.executadas,
            total(v.total,v.canceladas)
        );

        add(
            'intervencoes',
            'Validação de intervenções',
            v.taxaValidacao,
            'percent',
            'Validadas ÷ intervenções não canceladas × 100.',
            v.validadas,
            total(v.total,v.canceladas)
        );
    }

    return itens;
}

function montarSnapshot(d,f) {

    const mods = [
        'inspecoes',
        'ocorrencias',
        'intervencoes'
    ].filter(
        k=>permitido(k)&&Array.isArray(d.series?.[k])
    );

    const series = Object.fromEntries(
        mods.map(k=>[k,d.series[k]])
    );

    const temporalSeries = mods.map(k=>({
        key:k,
        label:MOD[k].label,
        color:MOD[k].color
    }));

    const temporal = [];

    const cursor = new Date(
        f.inicio.slice(0,7)+'-01T00:00:00Z'
    );

    const fim = new Date(f.fim+'T00:00:00Z');

    const mensal = Object.fromEntries(

        mods.map(k=>[

            k,

            new Map(
                agregar(
                    series[k],
                    periodoMes,
                    periodoMes
                ).map(i=>[i.key,i.value])
            )
        ])
    );

    while (cursor<=fim && temporal.length<14) {

        const key = cursor.toISOString().slice(0,7);

        temporal.push({

            key,

            label:cursor.toLocaleDateString('pt-BR',{
                month:'short',
                year:'2-digit',
                timeZone:'UTC'
            }),

            ...Object.fromEntries(
                mods.map(k=>[
                    k,
                    mensal[k].get(key)??0
                ])
            )
        });

        cursor.setUTCMonth(cursor.getUTCMonth()+1);
    }

    const distributions = [];

    if (series.inspecoes) {

        distributions.push({

            key:'statusInspecao',
            title:'Situação das inspeções',
            type:'donut',
            selectedKey:f.statusInspecao,

            description:
                'Selecione uma categoria para aplicar ou remover o filtro de inspeção.',

            items:agregar(
                series.inspecoes,
                r=>r.status,
                r=>status(r.status)
            )
        });
    }

    if (series.ocorrencias) {

        distributions.push({

            key:'prioridade',
            title:'Ocorrências por prioridade',
            type:'bar',
            selectedKey:f.prioridade,

            description:
                'Registros da coorte, incluindo encerrados e descartados.',

            items:agregar(
                series.ocorrencias,
                r=>r.nivel,
                r=>r.prioridadeNome||'Nível '+r.nivel
            ).sort(
                (a,b)=>Number(b.key)-Number(a.key)
            )
        });
    }

    if (series.intervencoes) {

        distributions.push({

            key:'statusIntervencao',
            title:'Situação das intervenções',
            type:'donut',
            selectedKey:f.statusIntervencao,

            description:
                'Selecione uma situação para filtrar as intervenções.',

            items:agregar(
                series.intervencoes,
                r=>r.status,
                r=>status(r.status)
            )
        });
    }

    const indicators = montarKpis(d,series);

    const cobertura = indicators.find(
        i=>i.label==='Cobertura de inspeções'
    );

    if (cobertura) {

        distributions.push({

            key:'cobertura',
            title:'Cobertura de inspeções',
            type:'gauge',
            value:cobertura.value,
            centerLabel:'Cobertura',
            description:cobertura.methodology
        });
    }

    return {

        metadata:{

            ambiente:ambiente.nome||'Ambiente de trabalho',

            inicio:f.inicio,
            fim:f.fim,

            atualizadoEm:dataUTC(d.atualizadoEm),

            filtros:Object.entries(f)

                .filter(
                    ([k,v])=>
                        v &&
                        !['inicio','fim'].includes(k) &&
                        ANALYTICS_FILTERS[k]
                )

                .map(([k,v])=>({

                    label:ANALYTICS_FILTERS[k].label,

                    description:
                        FIELD(k).selectedOptions[0]?.textContent ||
                        String(v)
                }))
        },

        indicators,
        temporal,
        temporalSeries,
        distributions,

        structures:lista(d.comparacao).map(r=>({

            idEstrutura:r.idEstrutura,
            nome:r.nome,
            codigo:r.codigo,

            ...Object.fromEntries(
                mods.map(k=>[
                    k,
                    num(r.valores?.[k])??0
                ])
            )
        })),

        rankingColumns:temporalSeries.map(
            ({key,label})=>({key,label})
        )
    };
}

// =============================================
// 03 — RENDERIZAÇÃO E DETALHAMENTO
// =============================================

function valorKpi(i) {

    return i.value===null
        ? 'N/D'
        : fmt(i.value)+(
            i.type==='percent'
                ? '%'
                : i.type==='days'
                    ? ' dias'
                    : ''
        );
}

function abrirDialog(id,titulo,conteudo) {

    const dialog = $(id);

    if (!dialog) return;

    const title = dialog.querySelector('h2');

    if (title) title.textContent=titulo;

    const body = $(

        id==='analytics-metodologia-dialog'

            ? 'analytics-metodologia-conteudo'

            : 'analytics-detalhamento-conteudo'
    );

    if (body) {

        body.replaceChildren(conteudo);
    }

    if (!dialog.open) {

        dialog.showModal();
    }
}

function metodologia(items=snapshot?.indicators||[]) {

    const box = el('div');

    box.append(

        el(
            'p',
            'Os indicadores são operacionais e não certificam a segurança das estruturas. O período usa a criação dos registros em UTC e a situação atual. N/D indica dado indisponível ou índice sem denominador válido.',
            'analytics-method-note'
        )
    );

    for (const i of items) {

        const a = el(
            'article',
            null,
            'analytics-method-item'
        );

        a.append(
            el('h3',i.label),
            el('strong',valorKpi(i)),
            el('p',i.methodology,'analytics-formula')
        );

        if (i.numerator!=null || i.denominator!=null) {

            a.append(

                el(
                    'p',
                    'Numerador: '+fmt(i.numerator)+
                    ' · Denominador: '+fmt(i.denominator),
                    'dash-muted'
                )
            );
        }

        box.append(a);
    }

    abrirDialog(
        'analytics-metodologia-dialog',
        'Metodologia dos indicadores',
        box
    );
}

function renderizarKpis(s) {

    const c = $('analytics-kpis');

    c.replaceChildren();

    for (const group of [
        'patrimonio',
        'ocorrencias',
        'intervencoes'
    ]) {

        const items = s.indicators.filter(
            i=>i.group===group
        );

        if (!items.length) continue;

        const section = el(
            'section',
            null,
            'analytics-kpi-group'
        );

        section.dataset.group = group;

        const header = el(
            'div',
            null,
            'analytics-kpi-group-header'
        );

        header.append(
            el('h3',items[0].categoria)
        );

        const grid = el(
            'div',
            null,
            'analytics-kpi-grid'
        );

        for (const i of items) {

            const a = el(
                'article',
                null,
                'analytics-kpi'
            );

            const top = el(
                'div',
                null,
                'analytics-kpi-top'
            );

            const help = botao(
                'i',
                ()=>metodologia([i]),
                'analytics-kpi-info'
            );

            help.title = i.methodology;

            help.setAttribute(
                'aria-label',
                'Metodologia de '+i.label
            );

            top.append(

                icon(
                    group==='patrimonio'
                        ? 'building'
                        : group==='ocorrencias'
                            ? 'alert'
                            : 'wrench',
                    'analytics-kpi-icon'
                ),

                help
            );

            const value = el(
                'strong',
                valorKpi(i),
                'analytics-kpi-value'
            );

            if (i.value===null) {

                value.dataset.unavailable = 'true';
            }

            a.append(

                top,

                el(
                    'span',
                    i.label,
                    'analytics-kpi-label'
                ),

                value,

                el(
                    'small',
                    i.numerator!=null && i.denominator!=null
                        ? fmt(i.numerator)+' de '+fmt(i.denominator)
                        : i.methodology,
                    'analytics-kpi-description'
                )
            );

            if (i.type==='percent' && i.value!==null) {

                const p = el(
                    'progress',
                    null,
                    'analytics-kpi-progress'
                );

                p.max = 100;

                p.value = Math.max(
                    0,
                    Math.min(100,i.value)
                );

                p.setAttribute('aria-label',i.label);

                a.append(p);
            }

            grid.append(a);
        }

        section.append(header,grid);

        c.append(section);
    }
}

function detalhar(titulo,columns,rows) {

    abrirDialog(

        'analytics-detalhamento-dialog',

        titulo,

        criarTabelaDados(columns,rows)
    );
}

function renderizarRanking() {

    const c = $('analytics-ranking');

    const k = $('analytics-comparar').value;

    if (
        !snapshot ||
        !snapshot.rankingColumns.some(i=>i.key===k)
    ) {

        renderizarEstadoVazio(
            c,
            'Comparação indisponível',
            'Nenhum módulo autorizado para comparação.'
        );

        return;
    }

    renderizarComparativoEstruturas(

        c,

        snapshot.structures,

        k,

        {

            selectedKey:FIELD('idEstrutura').value,

            onSelect:id=>void filtros.aplicarFiltroCruzado(
                'idEstrutura',
                id
            )
        }
    );

    c.append(

        botao(

            'Detalhar estruturas',

            ()=>{

                detalhar(

                    'Comparação por estrutura',

                    [

                        {key:'codigo',label:'Código'},

                        {key:'nome',label:'Estrutura'},

                        ...snapshot.rankingColumns.map(
                            i=>({...i,numeric:true})
                        )
                    ],

                    snapshot.structures
                );
            }
        )
    );
}

function renderizarAnalytics(s) {

    destruirTodosGraficos();

    renderizarKpis(s);

    renderizarGraficoTemporal(

        $('analytics-temporal'),

        s.temporal,

        {
            series:s.temporalSeries,
            onSelect:({row})=>void filtros.filtrarMes(row.key)
        }
    );

    if (s.temporalSeries.length) {

        const wrap = el(
            'div',
            null,
            'dash-filter-actions'
        );

        const select = el('select');

        select.setAttribute(
            'aria-label',
            'Selecionar mês da evolução'
        );

        select.append(

            new Option('Selecionar mês',''),

            ...s.temporal.map(
                r=>new Option(r.label,r.key)
            )
        );

        wrap.append(

            select,

            botao(
                'Filtrar mês',
                ()=>{
                    if (select.value) {
                        void filtros.filtrarMes(select.value);
                    }
                }
            ),

            botao(
                'Detalhar evolução',
                ()=>detalhar(

                    'Evolução mensal',

                    [
                        {key:'label',label:'Mês'},
                        ...s.temporalSeries.map(
                            i=>({...i,numeric:true})
                        )
                    ],

                    s.temporal
                )
            )
        );

        $('analytics-temporal').append(wrap);
    }

    renderizarDistribuicoes(

        $('analytics-distribuicoes'),

        s.distributions,

        {
            onSelect:({distribution,item})=>
                void filtros.aplicarFiltroCruzado(
                    distribution,
                    item.key
                )
        }
    );

    const select = $('analytics-comparar');

    const anterior = select.value;

    select.replaceChildren(

        ...s.rankingColumns.map(
            r=>new Option(r.label,r.key)
        )
    );

    if (s.rankingColumns.some(r=>r.key===anterior)) {

        select.value = anterior;
    }

    select.disabled = !s.rankingColumns.length;

    renderizarRanking();
}

function ocultarResultados() {

    $('analytics-resultados').hidden = true;

    exportador?.limparDados();

    snapshot = null;

    analyticsVisitado = false;
}

async function consultarAnalytics({filtros:f,query}) {

    ocultarResultados();

    exportador.definirCarregamento(true);

    const controles = [

        ...$('analytics-filtros').querySelectorAll(
            'input,select,button'
        )

    ].filter(e=>!e.disabled);

    controles.forEach(e=>e.disabled=true);

    $('dash-op-btn').disabled = true;

    $('analytics-atualizacao').textContent = '';

    feedback(
        'analytics-feedback',
        'Consultando indicadores...'
    );

    try {

        const d = await requisicao(
            rota('/analytics?'+query)
        );

        validarResposta(d);

        if (
            !d.series ||
            !Array.isArray(d.estruturas) ||
            !Array.isArray(d.comparacao)
        ) {

            throw new Error(
                'Resposta analítica incompleta.'
            );
        }

        await window.prumogoChartReady;

        validarResposta(d);

        atualizarCatalogos(d,f);

        snapshot = montarSnapshot(d,f);

        $('analytics-resultados').hidden = false;

        renderizarAnalytics(snapshot);

        exportador.definirDados(snapshot);

        $('analytics-atualizacao').textContent =
            'Atualizado em '+data(d.atualizadoEm);

        analyticsVisitado = true;

        feedback('analytics-feedback');

        redimensionarGraficos();

        return true;

    } catch (e) {

        ocultarResultados();

        analyticsVisitado = false;

        throw e;

    } finally {

        controles.forEach(e=>e.disabled=false);

        $('dash-op-btn').disabled = false;

        exportador.definirCarregamento(false);
    }
}

function iniciarAnalytics() {

    if (filtros) return;

    const button = $('analytics-exportar');

    if (button && !$('analytics-export-type')) {

        const label = el(
            'label',
            'Formato de exportação',
            'dash-inline-label'
        );

        const select = el('select');

        select.id = 'analytics-export-type';

        label.append(select);

        button.before(label);
    }

    if (button && !$('analytics-export-feedback')) {

        const p = el(
            'p',
            null,
            'dash-feedback'
        );

        p.id = 'analytics-export-feedback';

        p.hidden = true;

        p.setAttribute('role','status');

        $('analytics-filtros').before(p);
    }

    exportador = inicializarExportacaoAnalytics();

    FIELD('idCliente').addEventListener(

        'change',

        ()=>sincronizarEstruturas(true)
    );

    filtros = inicializarFiltrosAnalytics({

        defaultPreset:'90',

        onApply:consultarAnalytics,

        onChange:({pendente})=>{

            sincronizarEstruturas();

            if (pendente) {

                ocultarResultados();

                feedback(
                    'analytics-feedback',
                    'Filtros alterados. Aplique para atualizar os indicadores.'
                );

            } else if (!snapshot) {

                feedback(
                    'analytics-feedback',
                    'Aplique os filtros para consultar os indicadores.'
                );
            }
        },

        onError:()=>{

            ocultarResultados();

            analyticsVisitado = false;
        }
    });

    filtros.definirDisponibilidade({

        idCliente:possuiPermissao('cliente.visualizar'),

        idEstrutura:permitido('estruturas'),

        idEspecialidade:permitido('inspecoes'),

        idResponsavel:permitido('inspecoes'),

        statusInspecao:permitido('inspecoes'),

        prioridade:permitido('ocorrencias'),

        statusIntervencao:permitido('intervencoes')
    });

    opcoes(

        'statusInspecao',

        STATUS_I.map(id=>({
            id,
            nome:status(id)
        }))
    );

    opcoes(

        'statusIntervencao',

        STATUS_V.map(id=>({
            id,
            nome:status(id)
        }))
    );

    opcoes(

        'prioridade',

        [1,2,3,4,5].map(id=>({
            id,
            nome:'Nível '+id
        }))
    );

    $('analytics-comparar').addEventListener(
        'change',
        renderizarRanking
    );

    $('analytics-metodologia')?.addEventListener(
        'click',
        ()=>metodologia()
    );

    $('analytics-fullscreen')?.addEventListener(

        'click',

        async ()=>{

            try {

                await alternarTelaCheia(
                    $('dash-analytics')
                );

            } catch (e) {

                feedback(
                    'analytics-feedback',
                    e.message,
                    true
                );
            }
        }
    );

    document.addEventListener(

        'fullscreenchange',

        ()=>{

            const b = $('analytics-fullscreen');

            if (b) {

                b.setAttribute(

                    'aria-pressed',

                    String(
                        document.fullscreenElement===
                        $('dash-analytics')
                    )
                );
            }

            redimensionarGraficos();
        }
    );
}

// =============================================
// 04 — INICIALIZAÇÃO E SESSÃO
// =============================================

function visualizar(analytics) {

    if (filtros?.busy) return;

    $('dash-op-btn').setAttribute(
        'aria-pressed',
        String(!analytics)
    );

    $('dash-an-btn').setAttribute(
        'aria-pressed',
        String(analytics)
    );

    $('dash-operacional').hidden = analytics;

    $('dash-analytics').hidden = !analytics;

    const quick = $('quick-actions').closest('section');

    if (
        quick &&
        !$('dash-operacional').contains(quick)
    ) {

        quick.hidden = analytics;
    }

    if (analytics) {

        iniciarAnalytics();

        if (!analyticsVisitado) {

            void filtros.aplicar();

        } else {

            redimensionarGraficos();
        }
    }
}

async function inicializar() {

    try {

        if (!window.prumogoReady) {

            throw new Error(
                'Layout não inicializado. Verifique js/components/layout.js.'
            );
        }

        const d = await window.prumogoReady;

        if (!d) return;

        ambiente = d.ambiente;

        $('dashboard-title').textContent =

            'Olá, '+(

                d.usuario?.nome?.trim().split(/\s+/)[0] ||

                'profissional'

            )+'!';

        $('welcome').textContent =
            'Acompanhe o patrimônio e as atividades técnicas.';

        if (!ambiente) {

            $('dashboard-eyebrow').textContent =
                'CONTA PESSOAL';

            $('no-workspace').hidden = false;

            return;
        }

        $('dashboard-eyebrow').textContent =

            isEmpresa()

                ? 'GESTÃO EMPRESARIAL'

                : 'GESTÃO PROFISSIONAL';

        $('dashboard-content').hidden = false;

        acoes();

        $('acessar-estruturas').hidden =
            !permitido('estruturas');

        if (!permitido('estruturas')) {

            document.querySelector(
                '.dash-view-switch'
            ).hidden = true;

            $('dash-operacional').hidden = false;

            for (const c of $('dash-operacional').children) {

                if (!c.contains($('quick-actions'))) {

                    c.hidden = true;
                }
            }

            feedback(
                'dashboard-feedback',
                'Seu perfil não possui acesso aos indicadores de estruturas.'
            );

            return;
        }

        $('dash-op-btn').addEventListener(
            'click',
            ()=>visualizar(false)
        );

        $('dash-an-btn').addEventListener(
            'click',
            ()=>visualizar(true)
        );

        $('atualizar-dashboard').addEventListener(

            'click',

            ()=>{

                analyticsVisitado = false;

                ocultarResultados();

                void carregarDashboard();
            }
        );

        await carregarDashboard();

    } catch (e) {

        feedback(

            'dashboard-feedback',

            e.message ||
            'Não foi possível iniciar o painel.',

            true
        );
    }
}

window.addEventListener(

    'pageshow',

    e=>{

        if (e.persisted) {

            location.reload();
        }
    }
);

inicializar();