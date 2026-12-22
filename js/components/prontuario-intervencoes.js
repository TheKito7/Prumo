// =============================================
// PRUMOGO! - FOURBYTE
// Intervenções no prontuário técnico
// =============================================

import * as api from '../services/intervencoes-api.js';

// =============================================
// STATUS E RESULTADOS
// =============================================

const rotulos = {

    RASCUNHO: 'Rascunho',

    PLANEJADA: 'Planejada',

    AGUARDANDO_APROVACAO: 'Aguardando aprovação',

    APROVADA: 'Aprovada',

    EM_EXECUCAO: 'Em execução',

    SUSPENSA: 'Suspensa',

    EXECUCAO_CONCLUIDA: 'Execução concluída',

    AGUARDANDO_VERIFICACAO: 'Aguardando verificação',

    VALIDADA: 'Validada',

    RETRABALHO: 'Retrabalho',

    CANCELADA: 'Cancelada',

    EFICAZ: 'Eficaz',

    PARCIALMENTE_EFICAZ: 'Parcialmente eficaz',

    INEFICAZ: 'Ineficaz',

    INCONCLUSIVO: 'Inconclusivo'

};

const status = valor =>

    rotulos[valor] ||

    String(valor || 'Não informado')
        .replaceAll('_', ' ');

// =============================================
// AÇÕES DISPONÍVEIS
// =============================================

const acoes = {

    PLANEJADA: 'Planejar / devolver para ajustes',

    AGUARDANDO_APROVACAO: 'Solicitar aprovação',

    APROVADA: 'Aprovar planejamento',

    EM_EXECUCAO: 'Iniciar / retomar execução',

    SUSPENSA: 'Suspender execução',

    EXECUCAO_CONCLUIDA: 'Concluir execução',

    AGUARDANDO_VERIFICACAO: 'Encaminhar para verificação',

    CANCELADA: 'Cancelar intervenção'

};

// =============================================
// FORMATAÇÃO DE DATAS
// =============================================

const data = valor => valor

    ? new Date(

        /Z$|[+-]\d\d:\d\d$/.test(valor)

            ? valor

            : valor + 'Z'

    ).toLocaleString('pt-BR')

    : 'Não informada';

function dataLocal(valor) {

    if (!valor) {
        return '';
    }

    const d = new Date(

        /Z$|[+-]\d\d:\d\d$/.test(valor)

            ? valor

            : valor + 'Z'

    );

    return Number.isNaN(d.getTime())

        ? ''

        : new Date(

            d.getTime() -

            d.getTimezoneOffset() * 60000

        ).toISOString().slice(0, 16);

}

// =============================================
// UTILITÁRIOS DE INTERFACE
// =============================================

function el(tag, texto, classe) {

    const elemento = document.createElement(tag);

    if (texto != null) {
        elemento.textContent = texto;
    }

    if (classe) {
        elemento.className = classe;
    }

    return elemento;

}

function botao(
    texto,
    executar,
    classe = 'icon-btn'
) {

    const elemento = el(
        'button',
        texto,
        classe
    );

    elemento.type = 'button';

    elemento.onclick = executar;

    return elemento;

}

// =============================================
// CONSTRUÇÃO DE CAMPOS
// =============================================

function campo(
    form,
    id,
    rotulo,
    tipo = 'text',
    valor = '',
    obrigatorio = false,
    lista = [],
    max = null
) {

    const label = el(
        'label',
        null,
        'int-campo'
    );

    label.append(

        el(

            'span',

            rotulo + (
                obrigatorio ? ' *' : ''
            )

        )

    );

    const elemento = el(

        tipo === 'textarea'

            ? 'textarea'

            : tipo === 'select'

                ? 'select'

                : 'input'

    );

    if (tipo === 'select') {

        elemento.add(

            new Option(
                'Selecione',
                ''
            )

        );

        for (const opcao of lista) {

            elemento.add(

                new Option(

                    opcao.nome ??
                    opcao.titulo ??
                    opcao.label,

                    String(
                        opcao.id ??
                        opcao.value
                    )

                )

            );

        }

    } else if (tipo === 'textarea') {

        elemento.rows = 4;

    } else {

        elemento.type = tipo;

    }

    elemento.name = id;

    elemento.required = obrigatorio;

    elemento.value = valor ?? '';

    if (max && tipo !== 'number') {

        elemento.maxLength = max;

    }

    label.append(elemento);

    form.append(label);

    return elemento;

}

// =============================================
// CONVERSÃO DE VALORES
// =============================================

const iso = valor => valor

    ? new Date(valor).toISOString()

    : null;

const txt = (dados, chave) =>

    String(dados.get(chave) ?? '')
        .trim() || null;

const idIgual = (a, b) =>

    Boolean(a && b) &&

    String(a).toLowerCase() ===
    String(b).toLowerCase();

// =============================================
// RENDERIZAR INTERVENÇÕES NO PRONTUÁRIO
// =============================================

export async function renderizarIntervencoes(

    container,

    {
        ambiente,
        idEstrutura,
        valido
    }

) {

    // =========================================
    // CARREGAR LISTAGEM E CATÁLOGOS
    // =========================================

    const [lista, cat] = await Promise.all([

        api.listarIntervencoes(
            ambiente,
            idEstrutura
        ),

        api.catalogosIntervencao(
            ambiente,
            idEstrutura
        )

    ]);

    if (!valido()) {
        return;
    }

    if (

        !Array.isArray(lista) ||

        lista.some(x =>

            !idIgual(
                x.idEstrutura,
                idEstrutura
            )

        ) ||

        !cat

    ) {

        throw new Error(

            'Resposta inválida para o prontuário selecionado.'

        );

    }

    // =========================================
    // ESTADO DO COMPONENTE
    // =========================================

    let geracao = 0;

    let ocupado = false;

    const alerta = el(
        'p',
        null,
        'int-feedback'
    );

    alerta.setAttribute(
        'role',
        'status'
    );

    const corpo = el('div');

    container.replaceChildren(
        alerta,
        corpo
    );

    // =========================================
    // MENSAGENS
    // =========================================

    function msg(
        texto = '',
        erro = false
    ) {

        alerta.textContent = texto;

        alerta.classList.toggle(
            'patrimonio-erro',
            erro
        );

    }

    // =========================================
    // CONTROLE DE CONTEXTO
    // =========================================

    const localValido = g =>

        valido() &&

        g === geracao;

    function limpar() {

        geracao++;

        corpo.replaceChildren();

        msg();

        return geracao;

    }

    // =========================================
    // EXECUÇÃO SEGURA DE OPERAÇÕES
    // =========================================

    async function executar(
        botao,
        fn,
        g
    ) {

        if (
            ocupado ||
            !localValido(g)
        ) {

            return;

        }

        ocupado = true;

        botao.disabled = true;

        msg();

        try {

            await fn();

        } catch (erro) {

            if (localValido(g)) {

                msg(

                    erro.message ||

                    'Não foi possível concluir a operação.',

                    true

                );

            }

        } finally {

            ocupado = false;

            botao.disabled = false;

        }

    }

    // =========================================
    // FORMULÁRIO BASE
    // =========================================

    function formBase(
        titulo,
        voltar,
        acao
    ) {

        const g = limpar();

        corpo.append(

            botao(

                '← Voltar',

                () => {

                    if (!ocupado) {

                        voltar();

                    }

                }

            ),

            el(
                'h3',
                titulo
            )

        );

        const form = el(
            'form',
            null,
            'int-form'
        );

        corpo.append(form);

        const campos = el(
            'div',
            null,
            'int-campos'
        );

        form.append(campos);

        const submit = el(

            'button',

            'Salvar',

            'primary'

        );

        submit.type = 'submit';

        return {

            g,

            f: form,

            campos,

            finalizar() {

                form.append(submit);

                form.onsubmit = evento => {

                    evento.preventDefault();

                    executar(

                        submit,

                        () => acao(
                            new FormData(form)
                        ),

                        g

                    );

                };

            }

        };

    }

    // =========================================
    // CADASTRAR OU EDITAR PLANEJAMENTO
    // =========================================

    function planejamento(i = null) {

        const {

            campos,

            finalizar

        } = formBase(

            i

                ? 'Editar planejamento'

                : 'Nova intervenção',

            i

                ? () => detalhe(i.idIntervencao)

                : () => listar(),

            async dados => {

                const body = {

                    titulo: txt(
                        dados,
                        'titulo'
                    ),

                    descricao: txt(
                        dados,
                        'descricao'
                    ),

                    idTipoIntervencao: Number(

                        dados.get(
                            'idTipoIntervencao'
                        )

                    ),

                    idPrioridade: Number(

                        dados.get(
                            'idPrioridade'
                        )

                    ),

                    empresaExecutora: txt(

                        dados,

                        'empresaExecutora'

                    ),

                    numeroOrdemServico: txt(

                        dados,

                        'numeroOrdemServico'

                    ),

                    dataPrevistaInicio: iso(

                        dados.get(
                            'dataPrevistaInicio'
                        )

                    ),

                    dataPrevistaFim: iso(

                        dados.get(
                            'dataPrevistaFim'
                        )

                    )

                };

                // =============================
                // EDITAR
                // =============================

                if (i) {

                    await api.editarIntervencao(

                        ambiente,

                        idEstrutura,

                        i.idIntervencao,

                        {

                            ...body,

                            versao: i.versao

                        }

                    );

                    if (valido()) {

                        await detalhe(
                            i.idIntervencao
                        );

                    }

                } else {

                    // =========================
                    // CADASTRAR
                    // =========================

                    body.idOcorrencia = dados.get(
                        'idOcorrencia'
                    );

                    body.idExecutor = dados.get(
                        'idExecutor'
                    );

                    const resposta =

                        await api.criarIntervencao(

                            ambiente,

                            idEstrutura,

                            body

                        );

                    if (valido()) {

                        await detalhe(

                            resposta.idIntervencao

                        );

                    }

                }

            }

        );

        // =====================================
        // OCORRÊNCIA E EXECUTOR
        // =====================================

        if (!i) {

            campo(

                campos,

                'idOcorrencia',

                'Ocorrência vinculada',

                'select',

                '',

                true,

                (cat.ocorrencias || []).map(o => ({

                    ...o,

                    nome: [

                        o.codigo,

                        o.titulo

                    ]

                        .filter(Boolean)

                        .join(' — ')

                }))

            );

            campo(

                campos,

                'idExecutor',

                'Executor responsável',

                'select',

                '',

                true,

                cat.executores || []

            );

        }

        // =====================================
        // INFORMAÇÕES DO PLANEJAMENTO
        // =====================================

        campo(

            campos,

            'titulo',

            'Título',

            'text',

            i?.titulo,

            true,

            [],

            200

        );

        campo(

            campos,

            'idTipoIntervencao',

            'Tipo de intervenção',

            'select',

            i?.idTipoIntervencao,

            true,

            cat.tipos || []

        );

        campo(

            campos,

            'idPrioridade',

            'Prioridade',

            'select',

            i?.idPrioridade,

            true,

            cat.prioridades || []

        );

        campo(

            campos,

            'dataPrevistaInicio',

            'Início previsto',

            'datetime-local',

            dataLocal(
                i?.dataPrevistaInicio
            )

        );

        campo(

            campos,

            'dataPrevistaFim',

            'Fim previsto',

            'datetime-local',

            dataLocal(
                i?.dataPrevistaFim
            )

        );

        campo(

            campos,

            'empresaExecutora',

            'Empresa executora',

            'text',

            i?.empresaExecutora,

            false,

            [],

            200

        );

        campo(

            campos,

            'numeroOrdemServico',

            'Ordem de serviço',

            'text',

            i?.numeroOrdemServico,

            false,

            [],

            100

        );

        campo(

            campos,

            'descricao',

            'Descrição do serviço',

            'textarea',

            i?.descricao,

            true,

            [],

            10000

        );

        finalizar();

    }

    // =========================================
    // ALTERAR STATUS
    // =========================================

    function mudar(i, novo) {

        const {

            campos,

            finalizar

        } = formBase(

            acoes[novo] || status(novo),

            () => detalhe(i.idIntervencao),

            async dados => {

                await api.mudarStatusIntervencao(

                    ambiente,

                    idEstrutura,

                    i.idIntervencao,

                    {

                        status: novo,

                        descricao: txt(
                            dados,
                            'descricao'
                        ),

                        versao: i.versao

                    }

                );

                if (valido()) {

                    await detalhe(
                        i.idIntervencao
                    );

                }

            }

        );

        campo(

            campos,

            'descricao',

            'Justificativa / descrição',

            'textarea',

            '',

            true,

            [],

            10000

        );

        finalizar();

    }

    // =========================================
    // REGISTRAR ACOMPANHAMENTO
    // =========================================

    function registrar(i) {

        const {

            campos,

            finalizar

        } = formBase(

            'Registrar acompanhamento',

            () => detalhe(i.idIntervencao),

            async dados => {

                const valor = dados.get(
                    'percentualConclusao'
                );

                await api.registrarIntervencao(

                    ambiente,

                    idEstrutura,

                    i.idIntervencao,

                    {

                        descricao: txt(
                            dados,
                            'descricao'
                        ),

                        percentualConclusao:

                            valor === ''

                                ? null

                                : Number(valor),

                        versao: i.versao

                    }

                );

                if (valido()) {

                    await detalhe(
                        i.idIntervencao
                    );

                }

            }

        );

        campo(

            campos,

            'descricao',

            'Descrição do acompanhamento',

            'textarea',

            '',

            true,

            [],

            10000

        );

        const percentual = campo(

            campos,

            'percentualConclusao',

            'Percentual executado (%)',

            'number'

        );

        percentual.min = 0;

        percentual.max = 100;

        percentual.step = '0.01';

        finalizar();

    }

    // =========================================
    // VERIFICAR EFICÁCIA
    // =========================================

    function verificar(i) {

        const {

            campos,

            finalizar

        } = formBase(

            'Verificar eficácia',

            () => detalhe(i.idIntervencao),

            async dados => {

                await api.verificarIntervencao(

                    ambiente,

                    idEstrutura,

                    i.idIntervencao,

                    {

                        idInspecao: dados.get(
                            'idInspecao'
                        ),

                        idRegistroProfissional: dados.get(
                            'idRegistroProfissional'
                        ),

                        resultado: dados.get(
                            'resultado'
                        ),

                        descricao: txt(
                            dados,
                            'descricao'
                        ),

                        versao: i.versao

                    }

                );

                if (valido()) {

                    await detalhe(

                        i.idIntervencao

                    );

                }

            }

        );

        // =====================================
        // REINSPEÇÃO
        // =====================================

        campo(

            campos,

            'idInspecao',

            'Reinspeção finalizada',

            'select',

            '',

            true,

            (i.reinspecoes || []).map(o => ({

                ...o,

                nome: [

                    o.codigo,

                    o.titulo

                ]

                    .filter(Boolean)

                    .join(' — ')

            }))

        );

        // =====================================
        // REGISTRO PROFISSIONAL
        // =====================================

        campo(

            campos,

            'idRegistroProfissional',

            'Registro profissional verificado',

            'select',

            '',

            true,

            i.registrosProfissionais || []

        );

        // =====================================
        // RESULTADO
        // =====================================

        campo(

            campos,

            'resultado',

            'Resultado',

            'select',

            '',

            true,

            [

                'EFICAZ',

                'PARCIALMENTE_EFICAZ',

                'INEFICAZ',

                'INCONCLUSIVO'

            ].map(valor => ({

                id: valor,

                nome: status(valor)

            }))

        );

        campo(

            campos,

            'descricao',

            'Conclusão técnica',

            'textarea',

            '',

            true,

            [],

            10000

        );

        corpo.append(

            el(

                'p',

                'A verificação não encerra a ocorrência automaticamente.',

                'int-feedback'

            )

        );

        finalizar();

    }

    // =========================================
    // DETALHES DA INTERVENÇÃO
    // =========================================

    async function detalhe(id) {

        if (
            !id ||
            !valido()
        ) {

            return;

        }

        const g = limpar();

        corpo.append(

            el(
                'p',
                'Carregando intervenção...'
            )

        );

        let i;

        try {

            i = await api.obterIntervencao(

                ambiente,

                idEstrutura,

                id

            );

        } catch (erro) {

            if (localValido(g)) {

                corpo.replaceChildren(

                    botao(

                        '← Voltar às intervenções',

                        () => listar()

                    )

                );

                msg(
                    erro.message,
                    true
                );

            }

            return;

        }

        if (!localValido(g)) {

            return;

        }

        // =====================================
        // VALIDAR ESTRUTURA SELECIONADA
        // =====================================

        if (

            !idIgual(
                i?.idEstrutura,
                idEstrutura
            ) ||

            !idIgual(
                i?.idIntervencao,
                id
            )

        ) {

            corpo.replaceChildren(

                botao(

                    '← Voltar às intervenções',

                    () => listar()

                )

            );

            msg(

                'Registro fora do contexto selecionado.',

                true

            );

            return;

        }

        // =====================================
        // CABEÇALHO
        // =====================================

        corpo.replaceChildren(

            botao(

                '← Voltar às intervenções',

                () => {

                    if (!ocupado) {
                        listar();
                    }

                }

            )

        );

        corpo.append(

            el(
                'h3',
                i.titulo
            ),

            el(

                'p',

                [

                    i.codigo,

                    status(i.status)

                ]

                    .filter(Boolean)

                    .join(' · '),

                'int-subtitulo'

            ),

            el(

                'p',

                i.descricao,

                'patrimonio-texto'

            )

        );

        // =====================================
        // INFORMAÇÕES GERAIS
        // =====================================

        const infos = el(

            'div',

            null,

            'int-metricas'

        );

        const informacoes = [

            [

                'Prioridade',

                cat.prioridades?.find(x =>

                    String(x.id) ===
                    String(i.idPrioridade)

                )?.nome

            ],

            [

                'Tipo',

                cat.tipos?.find(x =>

                    String(x.id) ===
                    String(i.idTipoIntervencao)

                )?.nome

            ],

            [

                'Início previsto',

                data(i.dataPrevistaInicio)

            ],

            [

                'Fim previsto',

                data(i.dataPrevistaFim)

            ],

            [

                'Empresa executora',

                i.empresaExecutora

            ],

            [

                'Ordem de serviço',

                i.numeroOrdemServico

            ]

        ];

        for (const [rotulo, valor] of informacoes) {

            const elemento = el(

                'div',

                null,

                'patrimonio-dado'

            );

            elemento.append(

                el(
                    'small',
                    rotulo
                ),

                el(

                    'strong',

                    valor || 'Não informado'

                )

            );

            infos.append(elemento);

        }

        corpo.append(infos);

        // =====================================
        // AÇÕES DISPONÍVEIS
        // =====================================

        const comandos = el(

            'div',

            null,

            'int-acoes'

        );

        if (i.podeEditar) {

            comandos.append(

                botao(

                    'Editar planejamento',

                    () => {

                        if (!ocupado) {

                            planejamento(i);

                        }

                    }

                )

            );

        }

        if (i.podeRegistrar) {

            comandos.append(

                botao(

                    '+ Acompanhamento',

                    () => {

                        if (!ocupado) {

                            registrar(i);

                        }

                    },

                    'primary'

                )

            );

        }

        for (const novo of i.acoes || []) {

            if (acoes[novo]) {

                comandos.append(

                    botao(

                        acoes[novo],

                        () => {

                            if (!ocupado) {

                                mudar(
                                    i,
                                    novo
                                );

                            }

                        }

                    )

                );

            }

        }

        // =====================================
        // BOTÃO DE VERIFICAÇÃO
        // =====================================

        if (i.podeVerificar) {

            if (

                i.reinspecoes?.length &&

                i.registrosProfissionais?.length

            ) {

                comandos.append(

                    botao(

                        'Verificar eficácia',

                        () => {

                            if (!ocupado) {

                                verificar(i);

                            }

                        },

                        'primary'

                    )

                );

            } else {

                corpo.append(

                    el(

                        'p',

                        'São necessários um registro profissional regular e verificado e uma reinspeção finalizada após a conclusão do serviço.',

                        'int-feedback'

                    )

                );

            }

        }

        corpo.append(comandos);

        // =====================================
        // SEÇÕES DO HISTÓRICO
        // =====================================

        const secoes = [

            [

                'Ocorrências vinculadas',

                i.vinculadas,

                r => [

                    r.titulo,

                    r.codigo

                ]

            ],

            [

                'Responsáveis',

                i.responsaveis,

                r => [

                    r.nome,

                    status(r.funcao)

                ]

            ],

            [

                'Verificações',

                i.verificacoes,

                r => [

                    status(r.resultado) +

                    ' · ' +

                    data(r.data),

                    r.descricao

                ]

            ],

            [

                'Histórico da execução',

                i.registros,

                r => [

                    [

                        data(r.data),

                        r.usuario,

                        status(r.tipo)

                    ]

                        .filter(Boolean)

                        .join(' · '),

                    r.descricao,

                    (

                        r.statusAnterior &&

                        r.statusNovo &&

                        r.statusAnterior !==
                            r.statusNovo

                    )

                        ? status(r.statusAnterior) +

                            ' → ' +

                            status(r.statusNovo)

                        : null,

                    r.percentualConclusao != null

                        ? String(
                            r.percentualConclusao
                        ) + '% executado'

                        : null

                ]

            ]

        ];

        for (

            const [

                titulo,

                itens,

                formatar

            ] of secoes

        ) {

            if (itens === null) {

                continue;

            }

            corpo.append(

                el(
                    'h4',
                    titulo
                )

            );

            if (!itens?.length) {

                corpo.append(

                    el(

                        'p',

                        'Nenhum registro.',

                        'int-feedback'

                    )

                );

                continue;

            }

            for (const registro of itens) {

                const box = el(

                    'article',

                    null,

                    'int-registro'

                );

                for (

                    const texto of formatar(registro)

                ) {

                    if (texto) {

                        box.append(

                            el(
                                'p',
                                texto
                            )

                        );

                    }

                }

                corpo.append(box);

            }

        }

    }

    // =========================================
    // LISTAR INTERVENÇÕES
    // =========================================

    async function listar(
        recarregar = true
    ) {

        const g = limpar();

        let dados = lista;

        if (recarregar) {

            corpo.append(

                el(
                    'p',
                    'Carregando...'
                )

            );

            try {

                dados = await api.listarIntervencoes(

                    ambiente,

                    idEstrutura

                );

            } catch (erro) {

                if (localValido(g)) {

                    msg(
                        erro.message,
                        true
                    );

                }

                return;

            }

        }

        if (!localValido(g)) {

            return;

        }

        corpo.replaceChildren();

        if (

            !Array.isArray(dados) ||

            dados.some(x =>

                !idIgual(
                    x.idEstrutura,
                    idEstrutura
                )

            )

        ) {

            msg(
                'Resposta inválida.',
                true
            );

            return;

        }

        // =====================================
        // INDICADORES
        // =====================================

        const metricas = el(

            'div',

            null,

            'int-metricas'

        );

        const indicadores = [

            [

                'Total',

                dados.length

            ],

            [

                'Em planejamento',

                dados.filter(x => [

                    'RASCUNHO',

                    'PLANEJADA',

                    'AGUARDANDO_APROVACAO',

                    'APROVADA'

                ]

                    .includes(x.status)

                ).length

            ],

            [

                'Em execução',

                dados.filter(x =>

                    x.status === 'EM_EXECUCAO'

                ).length

            ],

            [

                'Validadas',

                dados.filter(x =>

                    x.status === 'VALIDADA'

                ).length

            ]

        ];

        for (const [rotulo, numero] of indicadores) {

            const metrica = el(

                'div',

                null,

                'patrimonio-dado'

            );

            metrica.append(

                el(

                    'small',

                    rotulo

                ),

                el(

                    'strong',

                    numero

                )

            );

            metricas.append(metrica);

        }

        corpo.append(metricas);

        // =====================================
        // NOVA INTERVENÇÃO
        // =====================================

        if (cat.podeCadastrar) {

            if (

                cat.ocorrencias?.length &&

                cat.executores?.length

            ) {

                corpo.append(

                    botao(

                        '+ Nova intervenção',

                        () => {

                            if (!ocupado) {

                                planejamento();

                            }

                        },

                        'primary'

                    )

                );

            } else {

                corpo.append(

                    el(

                        'p',

                        'Para cadastrar, é necessária uma ocorrência aberta e um prestador com acesso de colaboração ou gestão a esta estrutura.',

                        'int-feedback'

                    )

                );

            }

        }

        // =====================================
        // ESTADO VAZIO
        // =====================================

        if (!dados.length) {

            corpo.append(

                el(

                    'p',

                    'Nenhuma intervenção cadastrada.',

                    'patrimonio-vazio'

                )

            );

        }

        // =====================================
        // CARDS
        // =====================================

        for (const i of dados) {

            const card = el(

                'article',

                null,

                'patrimonio-item'

            );

            const info = el('div');

            info.append(

                el(

                    'h4',

                    i.titulo

                ),

                el(

                    'p',

                    [

                        i.codigo,

                        i.tipo,

                        i.prioridade,

                        status(i.status)

                    ]

                        .filter(Boolean)

                        .join(' · ')

                )

            );

            card.append(

                info,

                botao(

                    'Abrir intervenção',

                    () => {

                        if (!ocupado) {

                            detalhe(
                                i.idIntervencao
                            );

                        }

                    },

                    'primary'

                )

            );

            corpo.append(card);

        }

    }

    // =========================================
    // INICIALIZAÇÃO
    // =========================================

    await listar(false);

}