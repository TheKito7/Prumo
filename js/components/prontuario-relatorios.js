// =============================================
// PRUMOGO! - FOURBYTE
// PRUMOREPORT
// Relatórios dentro do prontuário técnico
// =============================================

import * as api from '../services/relatorios-api.js';

import {
    obterUsuario,
    obterAmbienteAtual,
    possuiPermissao
} from '../core/session.js';

// =============================================
// STATUS
// =============================================

const STATUS = {

    RASCUNHO: 'Rascunho',

    AGUARDANDO_REVISAO: 'Aguardando revisão',

    EM_REVISAO: 'Em revisão',

    CORRECAO_SOLICITADA: 'Correções solicitadas',

    APROVADO: 'Aprovado',

    EMITIDO: 'Emitido',

    SUBSTITUIDO: 'Substituído',

    CANCELADO: 'Cancelado',

    REPROVADO: 'Reprovado'

};

const ACOES = {

    AGUARDANDO_REVISAO: 'Enviar para revisão',

    EM_REVISAO: 'Iniciar revisão',

    CORRECAO_SOLICITADA: 'Solicitar correções'

};

// =============================================
// UTILITÁRIOS
// =============================================

const nomeStatus = valor =>

    STATUS[valor] || valor || 'Não informado';

const mesmoId = (a, b) =>

    Boolean(a && b) &&

    String(a).toLowerCase() ===
    String(b).toLowerCase();

const texto = (dados, chave) =>

    String(dados.get(chave) ?? '')
        .trim() || null;

function data(valor) {

    if (!valor) {
        return 'Não informada';
    }

    const d = new Date(

        /Z$|[+-]\d\d:\d\d$/.test(valor)

            ? valor

            : valor + 'Z'

    );

    return Number.isNaN(d.getTime())

        ? 'Não informada'

        : d.toLocaleString('pt-BR');

}

function el(tag, conteudo, classe) {

    const elemento = document.createElement(tag);

    if (conteudo != null) {

        elemento.textContent = conteudo;

    }

    if (classe) {

        elemento.className = classe;

    }

    return elemento;

}

function botao(
    titulo,
    acao,
    classe = 'icon-btn'
) {

    const elemento = el(
        'button',
        titulo,
        classe
    );

    elemento.type = 'button';

    elemento.onclick = acao;

    return elemento;

}

// =============================================
// CAMPOS DINÂMICOS
// =============================================

function campo(
    container,
    {
        nome,
        rotulo,
        tipo = 'text',
        valor = '',
        obrigatorio = false,
        opcoes = [],
        maxLength,
        completo = false
    }
) {

    const label = el(

        'label',

        null,

        'rpt-campo' +

        (completo ? ' rpt-completo' : '')

    );

    label.append(

        el(

            'span',

            rotulo + (obrigatorio ? ' *' : '')

        )

    );

    let input;

    if (tipo === 'select') {

        input = el('select');

        input.add(
            new Option('Selecione', '')
        );

        for (const opcao of opcoes) {

            input.add(

                new Option(

                    opcao.nome,

                    String(opcao.id)

                )

            );

        }

    } else if (tipo === 'textarea') {

        input = el('textarea');

        input.rows = 5;

    } else {

        input = el('input');

        input.type = tipo;

    }

    input.name = nome;

    input.required = obrigatorio;

    input.value = valor ?? '';

    if (maxLength) {

        input.maxLength = maxLength;

    }

    label.append(input);

    container.append(label);

    return input;

}

// =============================================
// COMPONENTE PRINCIPAL
// =============================================

export async function renderizarRelatorios(

    container,

    {
        ambiente,
        idEstrutura,
        valido
    }

) {

    let geracao = 0;

    let ocupado = false;

    let catalogos = null;

    const alerta = el(

        'p',

        '',

        'rpt-feedback'

    );

    alerta.setAttribute('role', 'status');

    const corpo = el(

        'div',

        null,

        'rpt-corpo'

    );

    container.replaceChildren(

        alerta,

        corpo

    );

    // =========================================
    // CONTROLE DE CONTEXTO
    // =========================================

    const contextoValido = g =>

        valido() &&

        g === geracao;

    function limpar() {

        geracao++;

        corpo.replaceChildren();

        mensagem();

        return geracao;

    }

    function mensagem(
        valor = '',
        erro = false
    ) {

        alerta.textContent = valor;

        alerta.hidden = !valor;

        alerta.classList.toggle(

            'patrimonio-erro',

            erro

        );

    }

    // =========================================
    // EXECUTAR OPERAÇÃO
    // =========================================

    async function executar(
        elemento,
        acao
    ) {

        if (

            ocupado ||

            !valido()

        ) {

            return;

        }

        ocupado = true;

        elemento.disabled = true;

        mensagem();

        try {

            await acao();

        } catch (erro) {

            if (valido()) {

                mensagem(

                    erro.message ||

                    'Não foi possível concluir a operação.',

                    true

                );

            }

        } finally {

            ocupado = false;

            elemento.disabled = false;

        }

    }

    function voltar(acao) {

        return botao(

            '← Voltar',

            () => {

                if (!ocupado) {

                    acao();

                }

            }

        );

    }

    // =========================================
    // FORMULÁRIO BASE
    // =========================================

    function formulario(
        titulo,
        retornar,
        salvar
    ) {

        limpar();

        corpo.append(

            voltar(retornar),

            el('h3', titulo)

        );

        const form = el(

            'form',

            null,

            'rpt-form'

        );

        const campos = el(

            'div',

            null,

            'rpt-campos'

        );

        const submit = el(

            'button',

            'Salvar',

            'primary'

        );

        submit.type = 'submit';

        const acoes = el(

            'div',

            null,

            'rpt-acoes'

        );

        acoes.append(

            botao(

                'Cancelar',

                () => {

                    if (!ocupado) {

                        retornar();

                    }

                }

            ),

            submit

        );

        form.append(

            campos,

            acoes

        );

        corpo.append(form);

        const g = geracao;

        form.onsubmit = evento => {

            evento.preventDefault();

            if (!contextoValido(g)) {

                return;

            }

            executar(

                submit,

                () => salvar(

                    new FormData(form)

                )

            );

        };

        return campos;

    }

    // =========================================
    // LISTAGEM
    // =========================================

    async function listar() {

        const g = limpar();

        corpo.append(

            el('p', 'Carregando relatórios...')

        );

        try {

            const [dados, cat] = await Promise.all([

                api.listarRelatorios(

                    ambiente,

                    idEstrutura

                ),

                api.catalogosRelatorios(

                    ambiente,

                    idEstrutura

                )

            ]);

            if (!contextoValido(g)) {

                return;

            }

            if (

                !Array.isArray(dados) ||

                dados.some(r =>

                    !mesmoId(

                        r.idEstrutura,

                        idEstrutura

                    )

                ) ||

                !cat

            ) {

                throw new Error(

                    'Resposta inválida da API de relatórios.'

                );

            }

            catalogos = cat;

            corpo.replaceChildren();

            // =================================
            // INDICADORES
            // =================================

            const metricas = el(

                'div',

                null,

                'rpt-metricas'

            );

            const indicadores = [

                ['Total', dados.length],

                [

                    'Rascunhos',

                    dados.filter(r =>

                        [

                            'RASCUNHO',

                            'CORRECAO_SOLICITADA'

                        ].includes(

                            r.versaoAtual?.status

                        )

                    ).length

                ],

                [

                    'Em revisão',

                    dados.filter(r =>

                        [

                            'AGUARDANDO_REVISAO',

                            'EM_REVISAO'

                        ].includes(

                            r.versaoAtual?.status

                        )

                    ).length

                ],

                [

                    'Aprovados',

                    dados.filter(r =>

                        [

                            'APROVADO',

                            'EMITIDO'

                        ].includes(

                            r.versaoAtual?.status

                        )

                    ).length

                ]

            ];

            for (const [titulo, total] of indicadores) {

                const item = el(

                    'div',

                    null,

                    'patrimonio-dado'

                );

                item.append(

                    el('small', titulo),

                    el('strong', total)

                );

                metricas.append(item);

            }

            corpo.append(metricas);

            // =================================
            // CADASTRAR
            // =================================

            if (catalogos.podeCadastrar) {

                if (

                    catalogos.inspecoes?.length &&

                    catalogos.tipos?.length

                ) {

                    corpo.append(

                        botao(

                            '+ Novo relatório',

                            () => {

                                if (!ocupado) {

                                    novoRelatorio();

                                }

                            },

                            'primary'

                        )

                    );

                } else {

                    corpo.append(

                        el(

                            'p',

                            'Para elaborar um relatório, finalize uma inspeção desta estrutura e verifique os tipos de relatório disponíveis.',

                            'rpt-feedback'

                        )

                    );

                }

            }

            if (!dados.length) {

                corpo.append(

                    el(

                        'p',

                        'Nenhum relatório disponível.',

                        'patrimonio-vazio'

                    )

                );

            }

            // =================================
            // CARDS
            // =================================

            for (const r of dados) {

                const card = el(

                    'article',

                    null,

                    'patrimonio-item'

                );

                const info = el('div');

                info.append(

                    el('h4', r.titulo),

                    el(

                        'p',

                        [

                            r.codigo,

                            r.tipo,

                            `Versão ${r.versaoAtual?.numeroVersao ?? '—'}`

                        ]

                            .filter(Boolean)

                            .join(' · ')

                    ),

                    el(

                        'span',

                        nomeStatus(

                            r.versaoAtual?.status

                        ),

                        'rpt-status'

                    )

                );

                card.append(

                    info,

                    botao(

                        'Abrir relatório',

                        () => {

                            if (!ocupado) {

                                detalhe(

                                    r.idRelatorio

                                );

                            }

                        },

                        'primary'

                    )

                );

                corpo.append(card);

            }

        } catch (erro) {

            if (contextoValido(g)) {

                corpo.replaceChildren(

                    botao(

                        'Tentar novamente',

                        () => listar()

                    )

                );

                mensagem(

                    erro.message,

                    true

                );

            }

        }

    }

    // =========================================
    // NOVO RELATÓRIO
    // =========================================

    function novoRelatorio() {

        const campos = formulario(

            'Novo relatório técnico',

            listar,

            async dados => {

                const resposta = await api.criarRelatorio(

                    ambiente,

                    idEstrutura,

                    {

                        titulo: texto(dados, 'titulo'),

                        idTipoRelatorio: Number(

                            dados.get('idTipoRelatorio')

                        ),

                        idInspecao:

                            dados.get('idInspecao'),

                        descricao:

                            texto(dados, 'descricao'),

                        finalidade:

                            texto(dados, 'finalidade')

                    }

                );

                if (valido()) {

                    await detalhe(

                        resposta.idRelatorio

                    );

                }

            }

        );

        campo(campos, {

            nome: 'titulo',

            rotulo: 'Título do relatório',

            obrigatorio: true,

            maxLength: 250,

            completo: true

        });

        campo(campos, {

            nome: 'idTipoRelatorio',

            rotulo: 'Tipo de relatório',

            tipo: 'select',

            obrigatorio: true,

            opcoes: catalogos.tipos || []

        });

        campo(campos, {

            nome: 'idInspecao',

            rotulo: 'Inspeção finalizada',

            tipo: 'select',

            obrigatorio: true,

            opcoes:

                (catalogos.inspecoes || [])

                    .map(i => ({

                        id: i.id,

                        nome: [

                            i.codigo,

                            i.titulo

                        ]

                            .filter(Boolean)

                            .join(' — ')

                    }))

        });

        campo(campos, {

            nome: 'descricao',

            rotulo: 'Descrição',

            tipo: 'textarea',

            maxLength: 10000,

            completo: true

        });

        campo(campos, {

            nome: 'finalidade',

            rotulo: 'Finalidade',

            tipo: 'textarea',

            maxLength: 10000,

            completo: true

        });

    }

    // =========================================
    // EDITAR RELATÓRIO
    // =========================================

    function editar(r) {

        const campos = formulario(

            'Editar relatório',

            () => detalhe(r.idRelatorio),

            async dados => {

                await api.atualizarRelatorio(

                    ambiente,

                    idEstrutura,

                    r.idRelatorio,

                    {

                        titulo: texto(dados, 'titulo'),

                        descricao: texto(dados, 'descricao'),

                        finalidade: texto(dados, 'finalidade'),

                        resumo: texto(dados, 'resumo'),

                        conclusao: texto(dados, 'conclusao'),

                        versao: r.versao

                    }

                );

                if (valido()) {

                    await detalhe(r.idRelatorio);

                }

            }

        );

        campo(campos, {

            nome: 'titulo',

            rotulo: 'Título',

            valor: r.titulo,

            obrigatorio: true,

            maxLength: 250,

            completo: true

        });

        for (const [nome, rotulo, maxLength] of [

            ['descricao', 'Descrição', 10000],

            ['finalidade', 'Finalidade', 10000],

            ['resumo', 'Resumo executivo', 10000],

            ['conclusao', 'Conclusão técnica', 30000]

        ]) {

            campo(campos, {

                nome,

                rotulo,

                valor: r[nome],

                tipo: 'textarea',

                completo: true,

                maxLength

            });

        }

    }

    // =========================================
    // EDITAR SEÇÃO
    // =========================================

    function editarSecao(r, secao) {

        const campos = formulario(

            'Editar seção',

            () => detalhe(r.idRelatorio),

            async dados => {

                await api.atualizarSecaoRelatorio(

                    ambiente,

                    idEstrutura,

                    r.idRelatorio,

                    secao.idSecao,

                    {

                        titulo: texto(dados, 'titulo'),

                        conteudo: texto(dados, 'conteudo'),

                        versao: secao.versao,

                        versaoRelatorio: r.versao

                    }

                );

                if (valido()) {

                    await detalhe(r.idRelatorio);

                }

            }

        );

        campo(campos, {

            nome: 'titulo',

            rotulo: 'Título da seção',

            valor: secao.titulo,

            obrigatorio: true,

            maxLength: 200,

            completo: true

        });

        campo(campos, {

            nome: 'conteudo',

            rotulo: 'Conteúdo',

            valor: secao.conteudo,

            tipo: 'textarea',

            maxLength: 50000,

            completo: true

        });

    }

    // =========================================
    // ALTERAR STATUS
    // =========================================

    function alterarStatus(r, novo) {

        const campos = formulario(

            ACOES[novo] || nomeStatus(novo),

            () => detalhe(r.idRelatorio),

            async dados => {

                await api.alterarStatusRelatorio(

                    ambiente,

                    idEstrutura,

                    r.idRelatorio,

                    {

                        status: novo,

                        motivo: texto(dados, 'motivo'),

                        versao: r.versao

                    }

                );

                if (valido()) {

                    await detalhe(r.idRelatorio);

                }

            }

        );

        campo(campos, {

            nome: 'motivo',

            rotulo: 'Observações / justificativa',

            tipo: 'textarea',

            obrigatorio:

                novo === 'CORRECAO_SOLICITADA',

            maxLength: 10000,

            completo: true

        });

    }

    // =========================================
    // VINCULAR RESPONSÁVEL
    // =========================================

    function vincularResponsavel(r, revisao) {

        const usuario = obterUsuario();

        if (!usuario?.idUsuario) {

            mensagem(

                'Não foi possível identificar o usuário.',

                true

            );

            return;

        }

        const campos = formulario(

            'Assumir responsabilidade técnica',

            () => detalhe(r.idRelatorio),

            async dados => {

                await api.vincularResponsavelRelatorio(

                    ambiente,

                    idEstrutura,

                    r.idRelatorio,

                    {

                        idUsuario: usuario.idUsuario,

                        idEspecialidade: Number(

                            dados.get('idEspecialidade')

                        ),

                        idRegistroProfissional:

                            dados.get('idRegistroProfissional'),

                        funcao: 'RESPONSAVEL_TECNICO',

                        escopo: texto(dados, 'escopo'),

                        versao: revisao.versao

                    }

                );

                if (valido()) {

                    await detalhe(r.idRelatorio);

                }

            }

        );

        campo(campos, {

            nome: 'idEspecialidade',

            rotulo: 'Especialidade',

            tipo: 'select',

            opcoes: revisao.especialidades || [],

            obrigatorio: true

        });

        campo(campos, {

            nome: 'idRegistroProfissional',

            rotulo: 'Registro profissional',

            tipo: 'select',

            opcoes: (revisao.registros || [])

                .map(registro => ({

                    id: registro.id,

                    nome: [

                        registro.nome,

                        registro.regional,

                        registro.uf

                    ].filter(Boolean).join(' — ')

                })),

            obrigatorio: true

        });

        campo(campos, {

            nome: 'escopo',

            rotulo: 'Escopo da responsabilidade',

            tipo: 'textarea',

            maxLength: 10000,

            completo: true

        });

    }

    // =========================================
    // APROVAR RELATÓRIO
    // =========================================

    function aprovar(r, revisao) {

        const campos = formulario(

            'Registrar parecer de revisão',

            () => detalhe(r.idRelatorio),

            async dados => {

                await api.aprovarRelatorio(

                    ambiente,

                    idEstrutura,

                    r.idRelatorio,

                    {

                        idResponsavelRelatorio:

                            dados.get('idResponsavelRelatorio'),

                        resultado:

                            dados.get('resultado'),

                        parecer:

                            texto(dados, 'parecer'),

                        versao: revisao.versao

                    }

                );

                if (valido()) {

                    await detalhe(r.idRelatorio);

                }

            }

        );

        campo(campos, {

            nome: 'idResponsavelRelatorio',

            rotulo: 'Responsabilidade técnica',

            tipo: 'select',

            obrigatorio: true,

            opcoes:

                (revisao.responsaveis || [])

                    .map(a => ({

                        id: a.idResponsavelRelatorio,

                        nome:

                            `${a.nome} — ${a.especialidade}`

                    }))

        });

        const resultados = [

            {

                id: 'CORRECAO_SOLICITADA',

                nome: 'Solicitar correções'

            }

        ];

        if (!revisao.multidisciplinar) {

            resultados.unshift({

                id: 'APROVADO',

                nome: 'Aprovar internamente'

            });

        }

        campo(campos, {

            nome: 'resultado',

            rotulo: 'Resultado',

            tipo: 'select',

            obrigatorio: true,

            opcoes: resultados

        });

        campo(campos, {

            nome: 'parecer',

            rotulo: 'Parecer técnico',

            tipo: 'textarea',

            obrigatorio: true,

            maxLength: 10000,

            completo: true

        });

    }

    // =========================================
    // DETALHES DO RELATÓRIO
    // =========================================

    async function detalhe(id) {

        if (!id || !valido()) {

            return;

        }

        const g = limpar();

        corpo.append(

            el('p', 'Carregando relatório...')

        );

        try {

            const r = await api.obterRelatorio(

                ambiente,

                idEstrutura,

                id

            );

            if (!contextoValido(g)) {

                return;

            }

            if (

                !mesmoId(r?.idRelatorio, id) ||

                !mesmoId(r?.idEstrutura, idEstrutura)

            ) {

                throw new Error(

                    'Relatório fora do contexto selecionado.'

                );

            }

            corpo.replaceChildren(

                voltar(listar),

                el('h3', r.titulo),

                el(

                    'p',

                    [

                        r.codigo,

                        `Versão ${r.numeroVersao}`,

                        nomeStatus(r.status)

                    ].filter(Boolean).join(' · '),

                    'rpt-subtitulo'

                )

            );

            const acoes = el(

                'div',

                null,

                'rpt-acoes'

            );

            if (r.podeEditar) {

                acoes.append(

                    botao(

                        'Editar relatório',

                        () => {

                            if (!ocupado) {

                                editar(r);

                            }

                        }

                    )

                );

            }

            for (const novo of r.acoes || []) {

                if (ACOES[novo]) {

                    acoes.append(

                        botao(

                            ACOES[novo],

                            () => {

                                if (!ocupado) {

                                    alterarStatus(r, novo);

                                }

                            },

                            'primary'

                        )

                    );

                }

            }

            acoes.append(

                botao(

                    'Visualizar documento',

                    () => {

                        if (!ocupado) {

                            visualizar(r);

                        }

                    }

                )

            );

            corpo.append(acoes);

            // =================================
            // INFORMAÇÕES GERAIS
            // =================================

            if (r.motivoRevisao) {

                corpo.append(

                    el('h4', 'Observações da revisão'),

                    el(

                        'p',

                        r.motivoRevisao,

                        'rpt-texto'

                    )

                );

            }

            if (r.resumo) {

                corpo.append(

                    el('h4', 'Resumo executivo'),

                    el('p', r.resumo, 'rpt-texto')

                );

            }

            // =================================
            // SEÇÕES
            // =================================

            corpo.append(

                el('h3', 'Seções do relatório')

            );

            for (const secao of r.secoes || []) {

                const bloco = el(

                    'article',

                    null,

                    'rpt-secao'

                );

                bloco.append(

                    el(

                        'h4',

                        `${secao.ordem}. ${secao.titulo}`

                    ),

                    el(

                        'small',

                        secao.geradaAutomaticamente

                            ? 'Dados importados da inspeção'

                            : 'Conteúdo técnico editável',

                        'rpt-subtitulo'

                    ),

                    el(

                        'p',

                        secao.conteudo ||

                            'Ainda não preenchido.',

                        'rpt-texto'

                    )

                );

                if (

                    r.podeEditar &&

                    !secao.geradaAutomaticamente

                ) {

                    bloco.append(

                        botao(

                            'Editar seção',

                            () => {

                                if (!ocupado) {

                                    editarSecao(r, secao);

                                }

                            }

                        )

                    );

                }

                corpo.append(bloco);

            }

            // =================================
            // CONCLUSÃO
            // =================================

            corpo.append(

                el('h3', 'Conclusão técnica'),

                el(

                    'p',

                    r.conclusao || 'Ainda não preenchida.',

                    'rpt-texto'

                )

            );

            // =================================
            // ÁREA DE REVISÃO
            // =================================

            if (

                r.status === 'EM_REVISAO' &&

                possuiPermissao('relatorio.revisar')

            ) {

                try {

                    const revisao = await api.catalogosRevisao(

                        ambiente,

                        idEstrutura,

                        id

                    );

                    if (!contextoValido(g)) {

                        return;

                    }

                    const painel = el(

                        'section',

                        null,

                        'rpt-secao'

                    );

                    painel.append(

                        el('h3', 'Revisão técnica')

                    );

                    if (

                        revisao.registros?.length &&

                        revisao.especialidades?.length &&

                        revisao.podeAprovar

                    ) {

                        painel.append(

                            botao(

                                'Vincular responsabilidade técnica',

                                () => {

                                    if (!ocupado) {

                                        vincularResponsavel(

                                            r,

                                            revisao

                                        );

                                    }

                                }

                            )

                        );

                    } else {

                        painel.append(

                            el(

                                'p',

                                'Verifique se existem especialidades e registros profissionais regulares e verificados disponíveis.',

                                'rpt-feedback'

                            )

                        );

                    }

                    if (

                        revisao.podeAprovar &&

                        revisao.responsaveis?.length

                    ) {

                        painel.append(

                            botao(

                                'Registrar parecer',

                                () => {

                                    if (!ocupado) {

                                        aprovar(

                                            r,

                                            revisao

                                        );

                                    }

                                },

                                'primary'

                            )

                        );

                    }

                    if (revisao.multidisciplinar) {

                        painel.append(

                            el(

                                'p',

                                'A aprovação multidisciplinar será disponibilizada em etapa posterior.',

                                'rpt-feedback'

                            )

                        );

                    }

                    corpo.append(painel);

                } catch (erro) {

                    if (contextoValido(g)) {

                        mensagem(erro.message, true);

                    }

                }

            }

            // =================================
            // HISTÓRICO DE APROVAÇÕES
            // =================================

            const podeVerHistorico = [

                'relatorio.elaborar',

                'relatorio.editar',

                'relatorio.revisar',

                'relatorio.aprovar',

                'relatorio.modelo_gerenciar'

            ].some(p => possuiPermissao(p));

            if (podeVerHistorico) {

                try {

                    const historico =

                        await api.listarAprovacoesRelatorio(

                            ambiente,

                            idEstrutura,

                            id

                        );

                    if (!contextoValido(g)) {

                        return;

                    }

                    corpo.append(

                        el('h3', 'Histórico de aprovações')

                    );

                    if (!historico.length) {

                        corpo.append(

                            el(

                                'p',

                                'Nenhuma aprovação registrada.',

                                'rpt-feedback'

                            )

                        );

                    }

                    for (const h of historico) {

                        const bloco = el(

                            'article',

                            null,

                            'rpt-secao'

                        );

                        bloco.append(

                            el(

                                'h4',

                                nomeStatus(h.resultado)

                            ),

                            el(

                                'p',

                                [

                                    h.responsavel,

                                    h.especialidade,

                                    data(h.dataAprovacao)

                                ].filter(Boolean).join(' · '),

                                'rpt-subtitulo'

                            ),

                            el(

                                'p',

                                h.parecer,

                                'rpt-texto'

                            ),

                            el(

                                'small',

                                `SHA-256: ${h.hashConteudo}`,

                                'rpt-hash'

                            )

                        );

                        corpo.append(bloco);

                    }

                } catch (erro) {

                    if (contextoValido(g)) {

                        mensagem(erro.message, true);

                    }

                }

            }

        } catch (erro) {

            if (contextoValido(g)) {

                corpo.replaceChildren(

                    voltar(listar)

                );

                mensagem(erro.message, true);

            }

        }

    }

    // =========================================
    // CONSTRUIR DOCUMENTO
    // =========================================

    function montarDocumento(r) {

        const documento = el(

            'article',

            null,

            'rpt-documento'

        );

        const cabecalho = el(

            'header',

            null,

            'rpt-documento-cabecalho'

        );

        const ambienteAtual = obterAmbienteAtual();

        if (mesmoId(

            ambienteAtual?.idAmbiente,

            ambiente

        )) {

            cabecalho.append(

                el(

                    'h2',

                    ambienteAtual.nome

                )

            );

        }

        cabecalho.append(

            el('p', 'PrumoGo! · FourByte'),

            el('h1', r.titulo),

            el(

                'p',

                [

                    r.codigo,

                    `Versão ${r.numeroVersao}`,

                    data(r.dataCriacao)

                ].filter(Boolean).join(' · ')

            )

        );

        documento.append(cabecalho);

        const aviso = r.status === 'APROVADO'

            ? 'APROVAÇÃO INTERNA — DOCUMENTO NÃO EMITIDO'

            : r.status === 'EMITIDO'

                ? 'VISUALIZAÇÃO DO REGISTRO EMITIDO — SEM VALIDAÇÃO DA ASSINATURA'

                : 'PRÉVIA — DOCUMENTO NÃO EMITIDO';

        documento.append(

            el(

                'p',

                aviso,

                'rpt-documento-aviso'

            )

        );

        if (r.finalidade) {

            documento.append(

                el('h2', 'Finalidade'),

                el('p', r.finalidade, 'rpt-texto')

            );

        }

        if (r.descricao) {

            documento.append(

                el('h2', 'Descrição'),

                el('p', r.descricao, 'rpt-texto')

            );

        }

        if (r.resumo) {

            documento.append(

                el('h2', 'Resumo executivo'),

                el('p', r.resumo, 'rpt-texto')

            );

        }

        for (const secao of r.secoes || []) {

            const bloco = el(

                'section',

                null,

                'rpt-documento-secao'

            );

            bloco.append(

                el(

                    'h2',

                    `${secao.ordem}. ${secao.titulo}`

                ),

                el(

                    'p',

                    secao.conteudo ||

                        'Não preenchido.',

                    'rpt-texto'

                )

            );

            documento.append(bloco);

        }

        documento.append(

            el('h2', 'Conclusão técnica'),

            el(

                'p',

                r.conclusao || 'Não preenchida.',

                'rpt-texto'

            ),

            el(

                'footer',

                'Documento gerado pelo PrumoGo! · FourByte',

                'rpt-documento-rodape'

            )

        );

        return documento;

    }

    // =========================================
    // VISUALIZAÇÃO
    // =========================================

    function visualizar(r) {

        limpar();

        const barra = el(

            'div',

            null,

            'rpt-acoes'

        );

        barra.append(

            voltar(() => detalhe(r.idRelatorio))

        );

        const documento = montarDocumento(r);

        if (

            possuiPermissao('relatorio.exportar') &&

            r.status === 'APROVADO'

        ) {

            barra.append(

                botao(

                    'Imprimir prévia / salvar PDF',

                    async () => {

                        try {

                            // Consultar o estado atual antes
                            // de imprimir a prévia.

                            const atualizado =

                                await api.obterRelatorio(

                                    ambiente,

                                    idEstrutura,

                                    r.idRelatorio

                                );

                            if (

                                !valido() ||

                                !documento.isConnected

                            ) {

                                return;

                            }

                            if (

                                atualizado.status !== 'APROVADO' ||

                                atualizado.versao !== r.versao ||

                                !mesmoId(

                                    atualizado.idEstrutura,

                                    idEstrutura

                                ) ||

                                !mesmoId(

                                    atualizado.idRelatorio,

                                    r.idRelatorio

                                )

                            ) {

                                throw new Error(

                                    'O relatório mudou. Reabra a visualização.'

                                );

                            }

                            imprimir(

                                montarDocumento(atualizado)

                            );

                        } catch (erro) {

                            if (valido()) {

                                mensagem(erro.message, true);

                            }

                        }

                    },

                    'primary'

                )

            );

        }

        corpo.append(

            barra,

            documento

        );

    }

    // =========================================
    // IMPRESSÃO DO DOCUMENTO
    // =========================================

    function imprimir(documento) {

        if (

            document.querySelector('#rpt-print-root')

        ) {

            return;

        }

        const raiz = el(

            'div',

            null,

            'rpt-print-root'

        );

        raiz.id = 'rpt-print-root';

        raiz.append(documento);

        document.body.append(raiz);

        document.body.classList.add(

            'rpt-imprimindo'

        );

        function finalizarImpressao() {

            raiz.remove();

            document.body.classList.remove(

                'rpt-imprimindo'

            );

        }

        window.addEventListener(

            'afterprint',

            finalizarImpressao,

            { once: true }

        );

        try {

            window.print();

        } catch (erro) {

            window.removeEventListener(

                'afterprint',

                finalizarImpressao

            );

            finalizarImpressao();

            throw erro;

        }

    }

    // =========================================
    // INICIALIZAÇÃO
    // =========================================

    await listar();

}