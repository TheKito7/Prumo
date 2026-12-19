
 // =============================================
 // PRUMOGO! - FOURBYTE
 // Central de ocorrências
 // Integração com inspeções e evidências
 // =============================================

 import {
    obterAmbienteAtual,
    possuiPermissao
} from '../core/session.js';

import {
    listarCatalogosOcorrencias,
    listarOcorrencias,
    obterOcorrencia,
    criarOcorrencia,
    atualizarOcorrencia,
    alterarStatusOcorrencia,
    listarRegistrosOcorrencia,
    criarRegistroOcorrencia,
    listarHistoricoOcorrencia,
    listarInspecoesOcorrencias
} from '../services/ocorrencias-api.js';

import {
    listarAnexos,
    enviarAnexo,
    baixarAnexo,
    obterArquivoAnexo
} from '../services/anexos-api.js';

// =============================================
// ESTADO DA PÁGINA
// =============================================

const $ = seletor => document.querySelector(seletor);

let ambiente = null;
let ocorrencias = [];
let catalogos = { tipos: [], prioridades: [] };
let atual = null;
let ocupado = false;
let versaoDetalhes = 0;

const urlsImagens = new Set();

const parametrosPagina = new URLSearchParams(
    window.location.search
);

const idInspecaoOrigem =
    parametrosPagina.get('idInspecao');

const acaoInicial =
    parametrosPagina.get('acao');

const idOcorrenciaInicial =
    parametrosPagina.get('idOcorrencia');

const STATUS = {
    ABERTA: 'Aberta',
    EM_ANALISE: 'Em análise',
    EM_ACOMPANHAMENTO: 'Em acompanhamento',
    AGUARDANDO_INTERVENCAO: 'Aguardando intervenção',
    EM_INTERVENCAO: 'Em intervenção',
    AGUARDANDO_VERIFICACAO: 'Aguardando verificação',
    ENCERRADA: 'Encerrada',
    REABERTA: 'Reaberta',
    DESCARTADA: 'Descartada'
};

const TIPOS_REGISTRO = {
    ACOMPANHAMENTO: 'Acompanhamento',
    REINSPECAO: 'Reinspeção',
    POS_INTERVENCAO: 'Pós-intervenção',
    VERIFICACAO: 'Verificação'
};

const CONDICOES = {
    NAO_AVALIADA: 'Não avaliada',
    SEM_ALTERACAO: 'Sem alteração',
    AGRAVADA: 'Agravada',
    ATENUADA: 'Atenuada',
    NAO_IDENTIFICADA: 'Não identificada',
    INACESSIVEL: 'Inacessível'
};

const CORES = {
    1: '#64748B',
    2: '#16A34A',
    3: '#EAB308',
    4: '#EA580C',
    5: '#DC2626'
};

// =============================================
// UTILITÁRIOS
// =============================================

function elemento(tag, classe, texto) {

    const el = document.createElement(tag);

    if (classe) el.className = classe;

    if (texto !== undefined && texto !== null) {
        el.textContent = texto;
    }

    return el;
}

function botao(texto, acao, principal = false) {

    const el = elemento(
        'button',
        principal
            ? 'ocr-btn ocr-btn-primary'
            : 'ocr-btn',
        texto
    );

    el.type = 'button';

    el.addEventListener('click', async () => {

        if (el.disabled || ocupado) return;

        el.disabled = true;

        try {

            await acao();

        } catch (erro) {

            const dialog = el.closest('dialog');

            if (dialog?.open) {

                alert(erro.message);

            } else {

                feedback(
                    '#ocr-feedback',
                    erro.message,
                    true
                );
            }

        } finally {

            el.disabled = false;
        }
    });

    return el;
}

function feedback(seletor, mensagem = '', erro = false) {

    const el = $(seletor);

    if (!el) return;

    el.textContent = mensagem;

    el.hidden = !mensagem;

    el.classList.toggle('erro', erro);
}

function formatarData(valor) {

    if (!valor) return 'Não informada';

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) {
        return 'Data indisponível';
    }

    return data.toLocaleString('pt-BR');
}

function normalizar(valor) {

    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function mesmoId(a, b) {

    if (!a || !b) return false;

    return String(a).toLowerCase() ===
        String(b).toLowerCase();
}

function prioridade(id) {

    return catalogos.prioridades.find(
        p => Number(
            p.id_prioridade ?? p.idPrioridade
        ) === Number(id)
    );
}

function nomePrioridade(id) {

    return prioridade(id)?.nome || 'Não informada';
}

function corPrioridade(id) {

    const p = prioridade(id);

    const cor = p?.cor_hex ?? p?.corHex ?? p?.cor;

    return /^#[0-9a-f]{6}$/i.test(cor || '')
        ? cor
        : CORES[id] || '#64748B';
}

function opcoesObjeto(objeto) {

    return Object.entries(objeto).map(
        ([value, label]) => ({ value, label })
    );
}

function opcoesPrioridade() {

    return catalogos.prioridades.map(p => ({

        value: p.id_prioridade ?? p.idPrioridade,

        label: p.nome
    }));
}

function preencherSelect(
    select,
    opcoes,
    placeholder = 'Selecione'
) {

    select.replaceChildren();

    if (placeholder !== null) {

        select.append(
            new Option(placeholder, '')
        );
    }

    opcoes.forEach(o => {

        select.append(
            new Option(o.label, String(o.value))
        );
    });
}

function campo(
    container,
    {
        nome,
        rotulo,
        tipo = 'text',
        valor = '',
        opcoes,
        obrigatorio = false,
        full = false,
        maxLength
    }
) {

    const wrapper = elemento(
        'div',
        `ocr-campo${full ? ' ocr-campo-full' : ''}`
    );

    const label = elemento(
        'label',
        '',
        rotulo + (obrigatorio ? ' *' : '')
    );

    let input;

    if (tipo === 'select') {

        input = elemento('select');

        preencherSelect(input, opcoes || []);

    } else if (tipo === 'textarea') {

        input = elemento('textarea');

        input.rows = 4;

    } else {

        input = elemento('input');

        input.type = tipo;
    }

    input.name = nome;

    input.id = `${container.id}-${nome}`;

    input.required = obrigatorio;

    label.htmlFor = input.id;

    if (maxLength) {

        input.maxLength = maxLength;
    }

    input.value = valor ?? '';

    wrapper.append(label, input);

    container.append(wrapper);

    return input;
}

function texto(dados, chave) {

    const valor = dados.get(chave);

    return typeof valor === 'string'
        ? valor.trim() || null
        : null;
}

function dataIso(dados, chave) {

    const valor = dados.get(chave);

    return valor
        ? new Date(valor).toISOString()
        : null;
}

function dataInput(valor) {

    if (!valor) return '';

    const d = new Date(valor);

    if (Number.isNaN(d.getTime())) return '';

    const local = new Date(
        d.getTime() - d.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 16);
}

function liberarImagens() {

    urlsImagens.forEach(
        url => URL.revokeObjectURL(url)
    );

    urlsImagens.clear();
}

// =============================================
// INTEGRAÇÃO COM INSPEÇÕES
// =============================================

function configurarRetornoInspecao() {

    if (!idInspecaoOrigem) return;

    const novaOcorrencia = $('#nova-ocorrencia');

    if (!novaOcorrencia) return;

    if ($('#ocr-retorno-inspecao')) return;

    const acoes = elemento(
        'div',
        'ocr-hero-acoes'
    );

    acoes.id = 'ocr-retorno-inspecao';

    const voltar = botao(
        'Voltar à inspeção',
        () => {

            const parametros = new URLSearchParams({

                idInspecao: idInspecaoOrigem
            });

            window.location.href =
                `inspecoes.html?${parametros}`;
        }
    );

    const todas = botao(
        'Todas as ocorrências',
        () => {

            window.location.href = 'ocorrencias.html';
        }
    );

    novaOcorrencia.before(acoes);

    acoes.append(
        voltar,
        todas,
        novaOcorrencia
    );
}

async function configurarContextoInspecao() {

    if (!idInspecaoOrigem) return;

    const resposta = await listarInspecoesOcorrencias(
        ambiente
    );

    const lista = Array.isArray(resposta)
        ? resposta
        : resposta?.inspecoes ?? resposta?.itens;

    if (!Array.isArray(lista)) {

        throw new Error(
            'Não foi possível consultar a inspeção de origem.'
        );
    }

    const inspecao = lista.find(
        i => mesmoId(i.idInspecao, idInspecaoOrigem)
    );

    if (!inspecao) {

        throw new Error(
            'Inspeção de origem indisponível ou sem autorização de acesso.'
        );
    }

    const contexto = elemento(
        'div',
        'ocr-contexto-inspecao'
    );

    contexto.append(

        elemento(
            'strong',
            '',
            'Ocorrências vinculadas à inspeção'
        ),

        elemento(
            'p',
            '',
            [
                inspecao.codigo,
                inspecao.titulo || inspecao.nome
            ].filter(Boolean).join(' — ')
        ),

        elemento(
            'small',
            '',
            'A listagem está filtrada pela inspeção selecionada.'
        )
    );

    $('#ocr-lista').before(contexto);

    $('#nova-ocorrencia').hidden =
        !possuiPermissao('ocorrencia.cadastrar') ||
        inspecao.status !== 'EM_ANDAMENTO';
}

// =============================================
// CATÁLOGOS E FILTROS
// =============================================

function especialidades() {

    const mapa = new Map();

    catalogos.tipos.forEach(t => {

        mapa.set(
            t.idEspecialidade,
            t.especialidade
        );
    });

    return [...mapa.entries()].map(
        ([value, label]) => ({
            value,
            label
        })
    );
}

function carregarFiltros() {

    preencherSelect(
        $('#ocr-filtro-status'),
        opcoesObjeto(STATUS),
        'Todos os status'
    );

    preencherSelect(
        $('#ocr-filtro-prioridade'),
        opcoesPrioridade(),
        'Todas as prioridades'
    );

    preencherSelect(
        $('#ocr-filtro-especialidade'),
        especialidades(),
        'Todas as especialidades'
    );
}

// =============================================
// LISTAGEM E INDICADORES
// =============================================

async function carregarOcorrencias() {

    const filtros = {};

    if (idInspecaoOrigem) {

        filtros.idInspecao = idInspecaoOrigem;
    }

    ocorrencias = await listarOcorrencias(
        ambiente,
        filtros
    );

    if (!Array.isArray(ocorrencias)) {

        throw new Error(
            'Formato inesperado na listagem de ocorrências.'
        );
    }

    atualizarIndicadores();

    renderizarLista();
}

function atualizarIndicadores() {

    const abertas = ocorrencias.filter(o =>
        !['ENCERRADA', 'DESCARTADA'].includes(o.status)
    );

    $('#ocr-total').textContent = ocorrencias.length;

    $('#ocr-abertas').textContent = abertas.length;

    $('#ocr-criticas').textContent = abertas.filter(
        o => Number(o.idPrioridade) === 5
    ).length;

    $('#ocr-encerradas').textContent = ocorrencias.filter(
        o => o.status === 'ENCERRADA'
    ).length;
}

function renderizarLista() {

    const busca = normalizar(
        $('#ocr-busca').value
    );

    const status = $('#ocr-filtro-status').value;

    const prioridadeSelecionada =
        $('#ocr-filtro-prioridade').value;

    const especialidade =
        $('#ocr-filtro-especialidade').value;

    const especialidadeNome = especialidades().find(
        e => String(e.value) === especialidade
    )?.label;

    const filtradas = ocorrencias.filter(o => {

        const textoBusca = normalizar([
            o.codigo,
            o.titulo,
            o.descricao,
            o.estrutura,
            o.tipoOcorrencia
        ].join(' '));

        return (!busca || textoBusca.includes(busca)) &&

            (!status || o.status === status) &&

            (!prioridadeSelecionada ||
                String(o.idPrioridade) === prioridadeSelecionada) &&

            (!especialidade ||
                o.especialidade === especialidadeNome);
    });

    const lista = $('#ocr-lista');

    lista.replaceChildren();

    $('#ocr-quantidade').textContent =
        `${filtradas.length} ocorrência(s) encontrada(s)`;

    if (!filtradas.length) {

        lista.append(
            elemento(
                'div',
                'ocr-vazio',
                idInspecaoOrigem
                    ? 'Nenhuma ocorrência encontrada nesta inspeção.'
                    : 'Nenhuma ocorrência encontrada.'
            )
        );

        return;
    }

    filtradas.forEach(o => {

        const card = elemento(
            'article',
            'ocr-card'
        );

        card.style.setProperty(
            '--prioridade-cor',
            corPrioridade(o.idPrioridade)
        );

        const info = elemento('div');

        info.append(

            elemento(
                'span',
                'ocr-card-codigo',
                o.codigo
            ),

            elemento('h3', '', o.titulo),

            elemento('p', '', o.estrutura),

            elemento(
                'p',
                '',
                `${o.especialidade || ''} · ${o.tipoOcorrencia || ''}`
            )
        );

        const meta = elemento(
            'div',
            'ocr-card-meta'
        );

        meta.append(

            elemento(
                'span',
                'ocr-tag ocr-tag-prioridade',
                o.prioridade || nomePrioridade(o.idPrioridade)
            ),

            elemento(
                'span',
                'ocr-tag',
                STATUS[o.status] || o.status
            ),

            elemento(
                'span',
                'ocr-tag',
                formatarData(o.dataIdentificacao)
            )
        );

        info.append(meta);

        card.append(

            info,

            botao(
                'Ver detalhes',
                () => abrirDetalhes(o.idOcorrencia)
            )
        );

        lista.append(card);
    });
}

// =============================================
// INSPEÇÕES DISPONÍVEIS
// =============================================

async function inspecoesDisponiveis(idEstrutura = null) {

    const resposta = await listarInspecoesOcorrencias(
        ambiente
    );

    const lista = Array.isArray(resposta)
        ? resposta
        : resposta?.inspecoes ?? resposta?.itens;

    if (!Array.isArray(lista)) {

        throw new Error(
            'Não foi possível interpretar a lista de inspeções.'
        );
    }

    return lista.filter(i =>

        i.status === 'EM_ANDAMENTO' &&

        (!idEstrutura ||
            mesmoId(i.idEstrutura, idEstrutura))
    );
}

function opcoesInspecoes(lista) {

    return lista.map(i => ({

        value: i.idInspecao,

        label: [
            i.codigo,
            i.titulo || i.nome
        ].filter(Boolean).join(' — ')
    }));
}

// =============================================
// FORMULÁRIO DE OCORRÊNCIA
// =============================================

async function abrirFormulario(ocorrencia = null) {

    const editando = Boolean(ocorrencia);

    if (!editando &&
        !possuiPermissao('ocorrencia.cadastrar')) {

        throw new Error(
            'Você não possui permissão para cadastrar ocorrências.'
        );
    }

    if (editando && !ocorrencia.podeEditar) {

        throw new Error(
            'Você não possui permissão para editar esta ocorrência.'
        );
    }

    const container = $('#ocr-form-campos');

    const form = $('#ocr-form');

    container.replaceChildren();

    feedback('#ocr-form-feedback');

    $('#ocr-form-titulo').textContent = editando
        ? 'Editar ocorrência'
        : 'Nova ocorrência';

    if (!editando) {

        let inspecoes = await inspecoesDisponiveis();

        // Quando a central é aberta por uma inspeção,
        // mantém o cadastro vinculado à inspeção de origem.

        if (idInspecaoOrigem) {

            inspecoes = inspecoes.filter(
                i => mesmoId(
                    i.idInspecao,
                    idInspecaoOrigem
                )
            );

            if (!inspecoes.length) {

                throw new Error(
                    'A inspeção de origem não está disponível para cadastro de ocorrências.'
                );
            }
        }

        if (!inspecoes.length) {

            throw new Error(
                'Nenhuma inspeção em andamento está disponível.'
            );
        }

        const campoInspecao = campo(container, {

            nome: 'idInspecao',

            rotulo: 'Inspeção',

            tipo: 'select',

            opcoes: opcoesInspecoes(inspecoes),

            valor: idInspecaoOrigem
                ? inspecoes[0].idInspecao
                : '',

            obrigatorio: true,

            full: true
        });

        if (idInspecaoOrigem) {

            campoInspecao.value =
                inspecoes[0].idInspecao;

            // Não desabilitar o select:
            // campos desabilitados não entram no FormData.

            const aviso = elemento(
                'small',
                'ocr-contexto-aviso',
                'A ocorrência será vinculada à inspeção de origem.'
            );

            campoInspecao.parentElement.append(aviso);
        }

        const esp = campo(container, {

            nome: 'especialidade',

            rotulo: 'Especialidade',

            tipo: 'select',

            opcoes: especialidades(),

            obrigatorio: true
        });

        const tipo = campo(container, {

            nome: 'idTipoOcorrencia',

            rotulo: 'Tipo de ocorrência',

            tipo: 'select',

            obrigatorio: true
        });

        esp.addEventListener('change', () => {

            const tipos = catalogos.tipos.filter(t =>

                String(t.idEspecialidade) === esp.value
            );

            preencherSelect(
                tipo,
                tipos.map(t => ({

                    value: t.idTipoOcorrencia,

                    label: t.nome
                }))
            );
        });
    }

    campo(container, {

        nome: 'titulo',

        rotulo: 'Título',

        valor: ocorrencia?.titulo,

        obrigatorio: true,

        full: true,

        maxLength: 200
    });

    campo(container, {

        nome: 'idPrioridade',

        rotulo: 'Prioridade',

        tipo: 'select',

        opcoes: opcoesPrioridade(),

        valor: ocorrencia?.idPrioridade,

        obrigatorio: true
    });

    campo(container, {

        nome: 'localizacaoDetalhada',

        rotulo: 'Localização detalhada',

        valor: ocorrencia?.localizacaoDetalhada,

        maxLength: 2000
    });

    campo(container, {

        nome: 'descricao',

        rotulo: 'Descrição técnica',

        tipo: 'textarea',

        valor: ocorrencia?.descricao,

        obrigatorio: true,

        full: true,

        maxLength: 10000
    });

    if (!editando) {

        campo(container, {

            nome: 'causaSuspeita',

            rotulo: 'Causa suspeita',

            tipo: 'textarea',

            full: true,

            maxLength: 10000
        });

        campo(container, {

            nome: 'recomendacao',

            rotulo: 'Recomendação inicial',

            tipo: 'textarea',

            full: true,

            maxLength: 10000
        });
    }

    campo(container, {

        nome: 'dataLimiteAtendimento',

        rotulo: 'Prazo de atendimento',

        tipo: 'datetime-local',

        valor: dataInput(
            ocorrencia?.dataLimiteAtendimento
        )
    });

    campo(container, {

        nome: 'dataProximaInspecao',

        rotulo: 'Próxima inspeção',

        tipo: 'datetime-local',

        valor: dataInput(
            ocorrencia?.dataProximaInspecao
        )
    });

    form.onsubmit = async evento => {

        evento.preventDefault();

        if (ocupado) return;

        ocupado = true;

        const submit = form.querySelector(
            '[type="submit"]'
        );

        submit.disabled = true;

        let salvo = false;

        try {

            const dados = new FormData(form);

            const body = {

                titulo: texto(dados, 'titulo'),

                descricao: texto(dados, 'descricao'),

                idPrioridade: Number(
                    dados.get('idPrioridade')
                ),

                localizacaoDetalhada: texto(
                    dados,
                    'localizacaoDetalhada'
                ),

                dataLimiteAtendimento: dataIso(
                    dados,
                    'dataLimiteAtendimento'
                ),

                dataProximaInspecao: dataIso(
                    dados,
                    'dataProximaInspecao'
                )
            };

            if (!body.titulo || !body.descricao) {

                throw new Error(
                    'Informe o título e a descrição técnica.'
                );
            }

            let id;

            if (editando) {

                body.versao = ocorrencia.versao;

                await atualizarOcorrencia(
                    ambiente,
                    ocorrencia.idOcorrencia,
                    body
                );

                id = ocorrencia.idOcorrencia;

            } else {

                body.idInspecao = dados.get('idInspecao');

                if (!body.idInspecao) {

                    throw new Error(
                        'Selecione uma inspeção.'
                    );
                }

                if (idInspecaoOrigem &&
                    !mesmoId(
                        body.idInspecao,
                        idInspecaoOrigem
                    )) {

                    throw new Error(
                        'A inspeção selecionada não corresponde à inspeção de origem.'
                    );
                }

                body.idTipoOcorrencia = Number(
                    dados.get('idTipoOcorrencia')
                );

                body.causaSuspeita = texto(
                    dados,
                    'causaSuspeita'
                );

                body.recomendacao = texto(
                    dados,
                    'recomendacao'
                );

                const resultado = await criarOcorrencia(
                    ambiente,
                    body
                );

                id = resultado.idOcorrencia;
            }

            salvo = true;

            $('#ocr-form-dialog').close();

            feedback(
                '#ocr-feedback',
                'Ocorrência salva com sucesso.'
            );

            await carregarOcorrencias();

            await abrirDetalhes(id);

        } catch (erro) {

            feedback(

                salvo
                    ? '#ocr-feedback'
                    : '#ocr-form-feedback',

                salvo
                    ? `Registro salvo, mas houve falha ao atualizar: ${erro.message}`
                    : erro.message,

                true
            );

        } finally {

            ocupado = false;

            submit.disabled = false;
        }
    };

    $('#ocr-form-dialog').showModal();
}

// =============================================
// DETALHES
// =============================================

function secao(titulo) {

    const el = elemento(
        'section',
        'ocr-secao'
    );

    el.append(
        elemento('h3', '', titulo)
    );

    return el;
}

function dado(container, rotulo, valor) {

    const el = elemento(
        'div',
        'ocr-dado'
    );

    el.append(

        elemento('small', '', rotulo),

        elemento(
            'span',
            '',
            valor ?? 'Não informado'
        )
    );

    container.append(el);
}

async function abrirDetalhes(idOcorrencia) {

    const versao = ++versaoDetalhes;

    const o = await obterOcorrencia(
        ambiente,
        idOcorrencia
    );

    if (versao !== versaoDetalhes) return;

    atual = o;

    liberarImagens();

    const dialog = $('#ocr-detalhes-dialog');

    const container = $('#ocr-detalhes-conteudo');

    const acoes = $('#ocr-detalhes-acoes');

    container.replaceChildren();

    acoes.replaceChildren();

    $('#ocr-detalhes-codigo').textContent = o.codigo;

    $('#ocr-detalhes-titulo').textContent = o.titulo;

    const encerrada = [
        'ENCERRADA',
        'DESCARTADA'
    ].includes(o.status);

    if (o.podeEditar && !encerrada) {

        acoes.append(

            botao(
                'Editar informações',
                () => abrirFormulario(o)
            ),

            botao(
                '+ Registro evolutivo',
                () => abrirRegistro(o),
                true
            )
        );
    }

    if (o.transicoesPermitidas?.length) {

        acoes.append(

            botao(
                'Alterar status',
                () => abrirStatus(o)
            )
        );
    }

    const geral = secao('Informações gerais');

    const dados = elemento(
        'div',
        'ocr-dados'
    );

    const tipo = catalogos.tipos.find(
        t => Number(t.idTipoOcorrencia) ===
            Number(o.idTipoOcorrencia)
    );

    dado(
        dados,
        'Status',
        STATUS[o.status] || o.status
    );

    dado(
        dados,
        'Prioridade',
        nomePrioridade(o.idPrioridade)
    );

    dado(
        dados,
        'Especialidade',
        tipo?.especialidade
    );

    dado(
        dados,
        'Tipo de ocorrência',
        tipo?.nome
    );

    dado(
        dados,
        'Localização',
        o.localizacaoDetalhada
    );

    dado(
        dados,
        'Identificação',
        formatarData(o.dataIdentificacao)
    );

    dado(
        dados,
        'Prazo',
        formatarData(o.dataLimiteAtendimento)
    );

    dado(
        dados,
        'Próxima inspeção',
        formatarData(o.dataProximaInspecao)
    );

    dado(
        dados,
        'Descrição técnica',
        o.descricao
    );

    if (o.motivoEncerramento) {

        dado(
            dados,
            'Motivo do encerramento',
            o.motivoEncerramento
        );
    }

    geral.append(dados);

    container.append(geral);

    const evolucao = secao('Evolução técnica');

    const historico = secao('Histórico de alterações');

    container.append(
        evolucao,
        historico
    );

    if (!dialog.open) {

        dialog.showModal();
    }

    const resultados = await Promise.allSettled([

        listarRegistrosOcorrencia(
            ambiente,
            idOcorrencia
        ),

        listarHistoricoOcorrencia(
            ambiente,
            idOcorrencia
        )
    ]);

    if (versao !== versaoDetalhes || !dialog.open) {

        return;
    }

    if (resultados[0].status === 'fulfilled') {

        renderizarRegistros(
            evolucao,
            resultados[0].value,
            o,
            versao
        );

    } else {

        evolucao.append(

            elemento(
                'p',
                'ocr-vazio',
                resultados[0].reason.message
            )
        );
    }

    if (resultados[1].status === 'fulfilled') {

        renderizarHistorico(
            historico,
            resultados[1].value
        );

    } else {

        historico.append(

            elemento(
                'p',
                'ocr-vazio',
                resultados[1].reason.message
            )
        );
    }
}

// =============================================
// REGISTROS EVOLUTIVOS
// =============================================

function renderizarRegistros(
    container,
    registros,
    ocorrencia,
    versao
) {

    if (!registros.length) {

        container.append(

            elemento(
                'div',
                'ocr-vazio',
                'Nenhum registro disponível.'
            )
        );

        return;
    }

    const timeline = elemento(
        'div',
        'ocr-timeline'
    );

    registros.forEach(r => {

        const evento = elemento(
            'article',
            'ocr-evento'
        );

        evento.append(

            elemento(
                'h4',
                '',
                TIPOS_REGISTRO[r.tipo] ||
                (
                    r.tipo === 'IDENTIFICACAO'
                        ? 'Identificação'
                        : r.tipo
                )
            ),

            elemento(
                'small',
                '',
                `${formatarData(r.dataRegistroCampo)} · ${r.usuario || ''}`
            ),

            elemento(
                'p',
                '',
                `Condição: ${CONDICOES[r.condicao] || r.condicao}`
            ),

            elemento('p', '', r.descricao)
        );

        if (r.diagnostico) {

            evento.append(

                elemento(
                    'p',
                    '',
                    `Diagnóstico: ${r.diagnostico}`
                )
            );
        }

        if (r.recomendacao) {

            evento.append(

                elemento(
                    'p',
                    '',
                    `Recomendação: ${r.recomendacao}`
                )
            );
        }

        if (possuiPermissao('anexo.cadastrar')) {

            evento.append(

                botao(
                    '+ Adicionar evidência',
                    () => abrirUpload(ocorrencia, r)
                )
            );
        }

        if (possuiPermissao('anexo.visualizar')) {

            const galeria = elemento(
                'div',
                'ocr-anexos'
            );

            evento.append(galeria);

            carregarGaleria(
                galeria,
                r,
                versao
            );
        }

        timeline.append(evento);
    });

    container.append(timeline);
}

// =============================================
// HISTÓRICO
// =============================================

function renderizarHistorico(container, registros) {

    const timeline = elemento(
        'div',
        'ocr-timeline'
    );

    if (!registros.length) {

        timeline.append(

            elemento(
                'p',
                'ocr-vazio',
                'Nenhuma alteração registrada.'
            )
        );
    }

    registros.forEach(h => {

        const evento = elemento(
            'article',
            'ocr-evento'
        );

        evento.append(

            elemento(
                'h4',
                '',
                h.descricao
            ),

            elemento(
                'small',
                '',
                `${formatarData(h.dataEvento)} · ${h.usuario || ''}`
            )
        );

        if (h.statusAnterior !== h.statusNovo) {

            evento.append(

                elemento(
                    'p',
                    '',
                    `${STATUS[h.statusAnterior] || 'Inicial'} → ` +
                    `${STATUS[h.statusNovo] || h.statusNovo}`
                )
            );
        }

        if (h.motivo) {

            evento.append(

                elemento(
                    'p',
                    '',
                    h.motivo
                )
            );
        }

        timeline.append(evento);
    });

    container.append(timeline);
}

// =============================================
// MODAL GENÉRICO DE AÇÕES
// =============================================

function prepararAcao(
    titulo,
    executar,
    idOcorrencia
) {

    const form = $('#ocr-acao-form');

    const container = $('#ocr-acao-campos');

    container.replaceChildren();

    $('#ocr-acao-titulo').textContent = titulo;

    feedback('#ocr-acao-feedback');

    form.onsubmit = async evento => {

        evento.preventDefault();

        if (ocupado) return;

        ocupado = true;

        const submit = form.querySelector(
            '[type="submit"]'
        );

        submit.disabled = true;

        let salvo = false;

        try {

            await executar(
                new FormData(form)
            );

            salvo = true;

            $('#ocr-acao-dialog').close();

            await carregarOcorrencias();

            await abrirDetalhes(idOcorrencia);

        } catch (erro) {

            if (salvo) {

                alert(
                    `Operação concluída, mas a atualização falhou: ${erro.message}`
                );

            } else {

                feedback(
                    '#ocr-acao-feedback',
                    erro.message,
                    true
                );
            }

        } finally {

            ocupado = false;

            submit.disabled = false;
        }
    };

    return container;
}

// =============================================
// ALTERAÇÃO DE STATUS
// =============================================

function abrirStatus(o) {

    const container = prepararAcao(

        'Alterar status',

        dados => alterarStatusOcorrencia(

            ambiente,

            o.idOcorrencia,

            {

                status: dados.get('status'),

                motivo: texto(dados, 'motivo'),

                versao: o.versao
            }
        ),

        o.idOcorrencia
    );

    campo(container, {

        nome: 'status',

        rotulo: 'Novo status',

        tipo: 'select',

        opcoes: o.transicoesPermitidas.map(s => ({

            value: s,

            label: STATUS[s] || s
        })),

        obrigatorio: true,

        full: true
    });

    campo(container, {

        nome: 'motivo',

        rotulo: 'Justificativa técnica',

        tipo: 'textarea',

        obrigatorio: true,

        full: true,

        maxLength: 2000
    });

    $('#ocr-acao-dialog').showModal();
}

// =============================================
// NOVO REGISTRO EVOLUTIVO
// =============================================

async function abrirRegistro(o) {

    const inspecoes = await inspecoesDisponiveis(
        o.idEstrutura
    );

    if (!inspecoes.length) {

        throw new Error(
            'Nenhuma inspeção em andamento desta estrutura.'
        );
    }

    const inspecaoSelecionada = inspecoes.find(
        i => mesmoId(
            i.idInspecao,
            idInspecaoOrigem
        )
    );

    const container = prepararAcao(

        'Novo registro evolutivo',

        dados => criarRegistroOcorrencia(

            ambiente,

            o.idOcorrencia,

            {

                idInspecao: dados.get('idInspecao'),

                idPrioridade: Number(
                    dados.get('idPrioridade')
                ),

                tipo: dados.get('tipo'),

                condicao: dados.get('condicao'),

                descricao: texto(
                    dados,
                    'descricao'
                ),

                causaSuspeita: texto(
                    dados,
                    'causaSuspeita'
                ),

                diagnostico: texto(
                    dados,
                    'diagnostico'
                ),

                recomendacao: texto(
                    dados,
                    'recomendacao'
                ),

                metodoAvaliacao: texto(
                    dados,
                    'metodoAvaliacao'
                ),

                condicoesAmbientais: texto(
                    dados,
                    'condicoesAmbientais'
                ),

                limitacoes: texto(
                    dados,
                    'limitacoes'
                ),

                versaoOcorrencia: o.versao
            }
        ),

        o.idOcorrencia
    );

    campo(container, {

        nome: 'idInspecao',

        rotulo: 'Inspeção',

        tipo: 'select',

        opcoes: opcoesInspecoes(inspecoes),

        valor: inspecaoSelecionada?.idInspecao || '',

        obrigatorio: true,

        full: true
    });

    campo(container, {

        nome: 'tipo',

        rotulo: 'Tipo de registro',

        tipo: 'select',

        opcoes: opcoesObjeto(TIPOS_REGISTRO),

        valor: 'ACOMPANHAMENTO',

        obrigatorio: true
    });

    campo(container, {

        nome: 'condicao',

        rotulo: 'Condição observada',

        tipo: 'select',

        opcoes: opcoesObjeto(CONDICOES),

        obrigatorio: true
    });

    campo(container, {

        nome: 'idPrioridade',

        rotulo: 'Prioridade atual',

        tipo: 'select',

        opcoes: opcoesPrioridade(),

        valor: o.idPrioridade,

        obrigatorio: true
    });

    const campos = [

        ['descricao', 'Descrição técnica', true, 10000],

        ['causaSuspeita', 'Causa suspeita', false, 10000],

        ['diagnostico', 'Diagnóstico', false, 10000],

        ['recomendacao', 'Recomendação', false, 10000],

        ['metodoAvaliacao', 'Método de avaliação', false, 2000],

        ['condicoesAmbientais', 'Condições ambientais', false, 2000],

        ['limitacoes', 'Limitações da avaliação', false, 2000]
    ];

    campos.forEach(
        ([nome, rotulo, obrigatorio, maxLength]) => {

            campo(container, {

                nome,

                rotulo,

                obrigatorio,

                maxLength,

                tipo: 'textarea',

                full: true
            });
        }
    );

    $('#ocr-acao-dialog').showModal();
}

// =============================================
// UPLOAD DE EVIDÊNCIAS
// =============================================

function abrirUpload(o, registro) {

    const container = prepararAcao(

        'Adicionar evidência técnica',

        async dados => {

            const arquivo = dados.get('arquivo');

            if (!(arquivo instanceof File) ||
                arquivo.size === 0) {

                throw new Error(
                    'Selecione um arquivo válido.'
                );
            }

            if (arquivo.size > 20 * 1024 * 1024) {

                throw new Error(
                    'O arquivo ultrapassa o limite de 20 MB.'
                );
            }

            await enviarAnexo(

                ambiente,

                arquivo,

                {

                    IdInspecao: registro.idInspecao,

                    IdRegistroOcorrencia:
                        registro.idRegistroOcorrencia,

                    Tipo: dados.get('tipo'),

                    Finalidade: dados.get('finalidade'),

                    Titulo: texto(dados, 'titulo'),

                    Descricao: texto(dados, 'descricao')
                }
            );
        },

        o.idOcorrencia
    );

    const arquivo = campo(container, {

        nome: 'arquivo',

        rotulo: 'Arquivo — máximo 20 MB',

        tipo: 'file',

        obrigatorio: true,

        full: true
    });

    arquivo.accept = '.jpg,.jpeg,.png,.pdf';

    const tipo = campo(container, {

        nome: 'tipo',

        rotulo: 'Tipo de evidência',

        tipo: 'select',

        opcoes: opcoesObjeto({

            FOTO: 'Fotografia',

            IMAGEM_TERMICA: 'Imagem térmica',

            DOCUMENTO: 'Documento PDF'
        }),

        valor: 'FOTO',

        obrigatorio: true
    });

    arquivo.addEventListener('change', () => {

        const selecionado = arquivo.files[0];

        if (!selecionado) return;

        tipo.value = selecionado.name
            .toLowerCase()
            .endsWith('.pdf')
            ? 'DOCUMENTO'
            : 'FOTO';
    });

    campo(container, {

        nome: 'finalidade',

        rotulo: 'Finalidade',

        tipo: 'select',

        opcoes: opcoesObjeto({

            EVIDENCIA: 'Evidência',

            ANTES: 'Antes',

            DURANTE: 'Durante',

            DEPOIS: 'Depois',

            REFERENCIA: 'Referência',

            COMPROVANTE: 'Comprovante'
        }),

        valor: 'EVIDENCIA',

        obrigatorio: true
    });

    campo(container, {

        nome: 'titulo',

        rotulo: 'Título',

        full: true,

        maxLength: 200
    });

    campo(container, {

        nome: 'descricao',

        rotulo: 'Descrição da evidência',

        tipo: 'textarea',

        full: true,

        maxLength: 2000
    });

    $('#ocr-acao-dialog').showModal();
}

// =============================================
// GALERIA DE EVIDÊNCIAS
// =============================================

async function carregarGaleria(
    container,
    registro,
    versao
) {

    try {

        const anexos = await listarAnexos(

            ambiente,

            registro.idInspecao,

            {

                idRegistroOcorrencia:
                    registro.idRegistroOcorrencia
            }
        );

        if (versao !== versaoDetalhes ||
            !container.isConnected) {

            return;
        }

        container.replaceChildren();

        if (!anexos.length) {

            container.append(

                elemento(
                    'small',
                    '',
                    'Nenhuma evidência anexada.'
                )
            );
        }

        for (const anexo of anexos) {

            const card = elemento(
                'article',
                'ocr-anexo'
            );

            const disponivel = [
                'RECEBIDO',
                'VALIDADO'
            ].includes(anexo.statusArquivo);

            if (

                ['image/jpeg', 'image/png'].includes(
                    anexo.tipoMime
                ) &&

                disponivel

            ) {

                const visualizar = botao(

                    'Visualizar foto',

                    async () => {

                        const blob = await obterArquivoAnexo(

                            ambiente,

                            anexo.idAnexo
                        );

                        if (

                            versao !== versaoDetalhes ||

                            !card.isConnected

                        ) return;

                        const url = URL.createObjectURL(blob);

                        urlsImagens.add(url);

                        const img = elemento('img');

                        img.src = url;

                        img.alt = anexo.titulo ||
                            'Evidência fotográfica';

                        visualizar.replaceWith(img);
                    }
                );

                card.append(visualizar);
            }

            card.append(

                elemento(
                    'p',
                    '',
                    anexo.titulo || anexo.nomeArquivo
                ),

                elemento(
                    'p',
                    '',
                    anexo.statusArquivo
                )
            );

            if (disponivel) {

                card.append(

                    botao(
                        'Baixar',
                        () => baixarAnexo(
                            ambiente,
                            anexo
                        )
                    )
                );
            }

            container.append(card);
        }

    } catch (erro) {

        if (versao === versaoDetalhes &&
            container.isConnected) {

            container.append(

                elemento(
                    'p',
                    '',
                    erro.message
                )
            );
        }
    }
}

// =============================================
// EVENTOS
// =============================================

function configurarEventos() {

    $('#ocr-busca').addEventListener(

        'input',

        renderizarLista
    );

    [

        '#ocr-filtro-status',

        '#ocr-filtro-prioridade',

        '#ocr-filtro-especialidade'

    ].forEach(seletor => {

        $(seletor).addEventListener(

            'change',

            renderizarLista
        );
    });

    $('#nova-ocorrencia').addEventListener(

        'click',

        async () => {

            if (ocupado) return;

            const btn = $('#nova-ocorrencia');

            btn.disabled = true;

            try {

                await abrirFormulario();

            } catch (erro) {

                feedback(
                    '#ocr-feedback',
                    erro.message,
                    true
                );

            } finally {

                btn.disabled = false;
            }
        }
    );

    $('#ocr-atualizar').addEventListener(

        'click',

        async () => {

            if (ocupado) return;

            const btn = $('#ocr-atualizar');

            btn.disabled = true;

            try {

                feedback('#ocr-feedback');

                await carregarOcorrencias();

            } catch (erro) {

                feedback(
                    '#ocr-feedback',
                    erro.message,
                    true
                );

            } finally {

                btn.disabled = false;
            }
        }
    );

    document.querySelectorAll('[data-fechar]')
        .forEach(btn => {

            btn.addEventListener('click', () => {

                if (!ocupado) {

                    document.getElementById(
                        btn.dataset.fechar
                    ).close();
                }
            });
        });

    document.querySelectorAll('.ocr-dialog')
        .forEach(dialog => {

            dialog.addEventListener(
                'cancel',
                evento => {

                    if (ocupado) {

                        evento.preventDefault();
                    }
                }
            );
        });

    $('#ocr-detalhes-dialog').addEventListener(

        'close',

        () => {

            versaoDetalhes++;

            liberarImagens();

            atual = null;
        }
    );

    window.addEventListener(
        'pagehide',
        liberarImagens
    );
}

// =============================================
// INICIALIZAÇÃO
// =============================================

async function inicializar() {

    try {

        await window.prumogoReady;

        const ambienteAtual = obterAmbienteAtual();

        if (!ambienteAtual?.idAmbiente) {

            throw new Error(
                'Nenhum ambiente de trabalho selecionado.'
            );
        }

        ambiente = ambienteAtual.idAmbiente;

        if (!possuiPermissao('ocorrencia.visualizar')) {

            $('#nova-ocorrencia').hidden = true;

            throw new Error(
                'Você não possui permissão para visualizar ocorrências.'
            );
        }

        configurarEventos();

        configurarRetornoInspecao();

        $('#nova-ocorrencia').hidden =
            !possuiPermissao('ocorrencia.cadastrar');

        catalogos = await listarCatalogosOcorrencias(
            ambiente
        );

        if (!Array.isArray(catalogos?.tipos) ||
            !Array.isArray(catalogos?.prioridades)) {

            throw new Error(
                'Não foi possível carregar os catálogos de ocorrências.'
            );
        }

        carregarFiltros();

        await configurarContextoInspecao();

        await carregarOcorrencias();

        // Prioridade para abertura direta de ocorrência.

        if (idOcorrenciaInicial) {

            await abrirDetalhes(
                idOcorrenciaInicial
            );

        } else if (

            acaoInicial === 'nova' &&

            idInspecaoOrigem &&

            possuiPermissao('ocorrencia.cadastrar') &&

            !$('#nova-ocorrencia').hidden

        ) {

            // Abre automaticamente o formulário
            // quando solicitado pela página de inspeções.

            await abrirFormulario();

            // Evita reabrir o formulário automaticamente
            // após uma atualização normal da página.

            const url = new URL(window.location.href);

            url.searchParams.delete('acao');

            window.history.replaceState(
                null,
                '',
                url
            );
        }

    } catch (erro) {

        feedback(
            '#ocr-feedback',
            erro.message,
            true
        );
    }
}

inicializar();
