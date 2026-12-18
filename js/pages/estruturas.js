// =============================================
// PRUMOGO! - FOURBYTE
// Gestão de estruturas, locais e componentes
// =============================================

import {

    listarEstruturas,
    listarCatalogosEstruturas,
    salvarEstrutura,
    listarLocais,
    salvarLocal,
    listarComponentes,
    salvarComponente

} from '../services/estruturas-api.js';

import {

    listarClientes

} from '../services/clientes-api.js';

import {

    possuiPermissao

} from '../core/session.js';

const $ = s => document.querySelector(s);

let ambiente;

let estruturas = [];

let clientes = [];

let locais = [];

let componentes = [];

let catalogos;

let selecionada = null;

let aba = 'locais';

let modoEditor;

let registroEditor;

// =========================================
// UTILITÁRIOS
// =========================================

function elemento(tag, texto, classe) {

    const el = document.createElement(tag);

    if (texto != null) el.textContent = texto;

    if (classe) el.className = classe;

    return el;

}

function botao(texto, acao, classe = 'icon-btn') {

    const el = elemento('button', texto, classe);

    el.type = 'button';

    el.onclick = async () => {

        el.disabled = true;

        try {

            await acao();

        } catch (erro) {

            feedback(erro.message, true);

        } finally {

            el.disabled = false;

        }

    };

    return el;

}

function feedback(texto, erro = false, formulario = false) {

    const el = formulario

        ? $('#form-feedback')

        : $('#feedback');

    el.textContent = texto;

    el.classList.toggle('error', erro);

}

function formatarStatus(status) {

    return (status || 'Não informado')
        .replaceAll('_', ' ');

}

function nomeCliente(id) {

    return clientes.find(c => c.idCliente === id)?.nome

        || (id ? 'Cliente vinculado' : 'Sem cliente');

}

function opcoes(lista, chave = 'id') {

    return lista.map(item => ({

        id: item[chave],

        nome: item.nome

    }));

}

function statusOpcoes(lista) {

    return lista.map(s => ({

        id: s,

        nome: formatarStatus(s)

    }));

}

function podeEditar() {

    return possuiPermissao('estrutura.editar');

}

// =========================================
// CARREGAMENTO
// =========================================

async function carregar() {

    estruturas = await listarEstruturas(ambiente);

    $('#total-estruturas').textContent =
        estruturas.length;

    $('#total-ativas').textContent =
        estruturas.filter(e => e.status === 'ATIVO').length;

    $('#total-locais').textContent =
        estruturas.reduce((n, e) => n + e.totalLocais, 0);

    $('#total-componentes').textContent =
        estruturas.reduce((n, e) => n + e.totalComponentes, 0);

    renderizar();

}

// =========================================
// RENDERIZAÇÃO
// =========================================

function renderizar() {

    const container = $('#estruturas');

    container.replaceChildren();

    const busca = $('#busca').value.toLowerCase();

    const filtro = $('#filtro').value;

    const lista = estruturas.filter(e =>

        `${e.nome} ${e.codigo || ''} ${e.tipo} ${nomeCliente(e.idCliente)}`

            .toLowerCase()

            .includes(busca)

        && (!filtro || e.status === filtro)

    );

    if (!lista.length) {

        container.append(

            elemento(
                'p',
                'Nenhuma estrutura encontrada.',
                'patrimonio-vazio'
            )

        );

        return;

    }

    for (const e of lista) {

        const card = elemento('article', null, 'estrutura-card');

        const topo = elemento('div', null, 'estrutura-card-top');

        topo.append(

            elemento('span', '▥', 'estrutura-simbolo'),

            elemento(
                'span',
                formatarStatus(e.status),
                'estrutura-status'
            )

        );

        const body = elemento('div', null, 'estrutura-card-body');

        body.append(

            elemento('small', e.tipo),

            elemento('h3', e.nome),

            elemento('p', nomeCliente(e.idCliente)),

            elemento('p', e.codigo || 'Sem código'),

            elemento(
                'p',
                e.areaConstruida != null
                    ? `${e.areaConstruida} m²`
                    : 'Área não informada'
            )

        );

        const metricas = elemento(
            'div', null, 'estrutura-dados'
        );

        for (const [titulo, numero] of [

            ['Locais', e.totalLocais],

            ['Componentes', e.totalComponentes]

        ]) {

            const item = elemento('div');

            item.append(

                elemento('strong', numero),

                elemento('small', titulo)

            );

            metricas.append(item);

        }

        const acoes = elemento(
            'div', null, 'estrutura-acoes'
        );

        acoes.append(

            botao(
                'Abrir prontuário',
                () => abrirProntuario(e.idEstrutura),
                'primary'
            )

        );

        if (podeEditar()) {

            acoes.append(

                botao('Editar', () => abrirEditor('estrutura', e))

            );

        }

        body.append(metricas, acoes);

        card.append(topo, body);

        container.append(card);

    }

}

// =========================================
// PRONTUÁRIO
// =========================================

async function abrirProntuario(idEstrutura, novaAba = 'locais') {

    const registro = estruturas.find(
        e => e.idEstrutura === idEstrutura
    );

    if (!registro) return;

    const [novosLocais, novosComponentes] = await Promise.all([

        listarLocais(ambiente, idEstrutura),

        listarComponentes(ambiente, idEstrutura)

    ]);

    selecionada = registro;

    locais = novosLocais;

    componentes = novosComponentes;

    aba = novaAba;

    $('#estrutura-nome').textContent = selecionada.nome;

    $('#estrutura-descricao').textContent =
        selecionada.descricao || selecionada.tipo;

    $('#prontuario').hidden = false;

    $('#novo-item').hidden = !podeEditar();

    renderizarProntuario();

    $('#prontuario').scrollIntoView({

        behavior: 'smooth',

        block: 'start'

    });

}

function renderizarProntuario() {

    const container = $('#prontuario-registros');

    container.replaceChildren();

    const mostrandoLocais = aba === 'locais';

    $('#tab-locais').classList.toggle('active', mostrandoLocais);

    $('#tab-componentes').classList.toggle('active', !mostrandoLocais);

    $('#prontuario-titulo').textContent = mostrandoLocais

        ? 'Locais e pavimentos'

        : 'Componentes técnicos';

    $('#novo-item').textContent = mostrandoLocais

        ? '+ Novo local'

        : '+ Novo componente';

    const registros = mostrandoLocais

        ? locais

        : componentes;

    if (!registros.length) {

        container.append(

            elemento(
                'p',
                'Nenhum registro cadastrado.',
                'patrimonio-vazio'
            )

        );

        return;

    }

    for (const r of registros) {

        const card = elemento(
            'article', null, 'patrimonio-item'
        );

        const info = elemento('div');

        info.append(

            elemento('h4', r.nome),

            elemento('p', r.tipo)

        );

        if (mostrandoLocais) {

            info.append(

                elemento(
                    'p',
                    `${r.pavimento || 'Sem pavimento'} · ${r.area ?? '—'} m²`
                ),

                elemento('p', r.ativo ? 'Ativo' : 'Inativo')

            );

        } else {

            const local = locais.find(l => l.idLocal === r.idLocal);

            info.append(

                elemento('p', local?.nome || 'Sem local vinculado'),

                elemento('p', formatarStatus(r.status))

            );

        }

        card.append(info);

        const acoes = elemento('div', null, 'estrutura-acoes');

        acoes.append(

            botao('Visualizar', () => {

                abrirEditor(
                    mostrandoLocais ? 'local' : 'componente',
                    r,
                    true
                );

            })

        );

        if (podeEditar()) {

            acoes.append(

                botao('Editar', () => {

                    abrirEditor(

                        mostrandoLocais ? 'local' : 'componente',

                        r

                    );

                })

            );

        }

        card.append(acoes);

        container.append(card);

    }

}

// =========================================
// DEFINIÇÃO DOS FORMULÁRIOS
// =========================================

function campos(modo) {

    if (modo === 'estrutura') {

        return [

            ['nome', 'Nome da estrutura', 'text', true, 200],

            ['idTipoEstrutura', 'Tipo', 'select', true,
                opcoes(catalogos.tiposEstrutura)],

            ['idCliente', 'Cliente', 'select', false,
                opcoes(clientes, 'idCliente')],

            ['codigo', 'Código', 'text', false, 50],

            ['finalidade', 'Finalidade', 'text', false, 150],

            ['areaConstruida', 'Área construída (m²)', 'decimal'],

            ['areaTerreno', 'Área do terreno (m²)', 'decimal'],

            ['quantidadePavimentos', 'Pavimentos', 'number'],

            ['anoConstrucao', 'Ano de construção', 'number'],

            ['status', 'Situação', 'select', true,
                statusOpcoes([
                    'ATIVO',
                    'INATIVO',
                    'EM_MANUTENCAO',
                    'DESATIVADO'
                ])],

            ['descricao', 'Descrição', 'textarea', false, 10000],

            ['observacao', 'Observações', 'textarea', false, 10000]

        ];

    }

    if (modo === 'local') {

        return [

            ['nome', 'Nome do local', 'text', true, 150],

            ['idTipoLocal', 'Tipo de local', 'select', true,
                opcoes(catalogos.tiposLocal)],

            ['codigo', 'Código', 'text', false, 50],

            ['pavimento', 'Pavimento', 'text', false, 50],

            ['area', 'Área (m²)', 'decimal'],

            ['pontoReferencia', 'Ponto de referência', 'text', false, 250],

            ['ativo', 'Situação', 'select', true, [

                { id: 'true', nome: 'Ativo' },

                { id: 'false', nome: 'Inativo' }

            ]],

            ['descricao', 'Descrição', 'textarea', false, 10000]

        ];

    }

    return [

        ['nome', 'Nome do componente', 'text', true, 150],

        ['idTipoComponente', 'Tipo', 'select', true,
            opcoes(catalogos.tiposComponente)],

        ['idLocal', 'Local', 'select', false,
            opcoes(locais, 'idLocal')],

        ['codigo', 'Código', 'text', false, 50],

        ['material', 'Material', 'text', false, 150],

        ['fabricante', 'Fabricante', 'text', false, 150],

        ['modelo', 'Modelo', 'text', false, 150],

        ['numeroSerie', 'Número de série', 'text', false, 100],

        ['patrimonio', 'Patrimônio', 'text', false, 100],

        ['status', 'Situação', 'select', true,
            statusOpcoes([

                'NAO_APLICAVEL',

                'EM_OPERACAO',

                'FORA_DE_OPERACAO',

                'EM_MANUTENCAO',

                'DESATIVADO'

            ])],

        ['descricao', 'Descrição', 'textarea', false, 10000],

        ['localizacaoDetalhada', 'Localização detalhada',
            'textarea', false, 10000],

        ['observacao', 'Observações', 'textarea', false, 10000]

    ];

}

// =========================================
// EDITOR DINÂMICO
// =========================================

function abrirEditor(modo, registro = null, somenteLeitura = false) {

    modoEditor = modo;

    registroEditor = registro;

    const titulo = {

        estrutura: 'estrutura',

        local: 'local',

        componente: 'componente'

    }[modo];

    $('#editor-titulo').textContent =

        somenteLeitura

            ? `Detalhes do ${titulo}`

            : registro

                ? `Editar ${titulo}`

                : `Cadastrar ${titulo}`;

    const container = $('#editor-campos');

    container.replaceChildren();

    for (const [nome, rotulo, tipo, obrigatorio, configuracao]
        of campos(modo)) {

        const label = elemento(

            'label',

            rotulo + (obrigatorio ? ' *' : '')

        );

        let input;

        if (tipo === 'select') {

            input = elemento('select');

            if (!obrigatorio || nome.startsWith('id')) {

                input.add(new Option('Selecione', ''));

            }

            for (const op of configuracao) {

                input.add(new Option(op.nome, op.id));

            }

        } else if (tipo === 'textarea') {

            input = elemento('textarea');

            input.rows = 3;

            input.maxLength = configuracao;

            label.classList.add('campo-completo');

        } else {

            input = elemento('input');

            input.type = tipo === 'decimal'
                ? 'number'
                : tipo;

            if (input.type === 'number') {

                input.min = 0;

                input.step = tipo === 'decimal'
                    ? '0.01'
                    : '1';

                if (nome === 'anoConstrucao') {

                    input.min = 1000;

                    input.max = 2100;

                }

            } else if (configuracao) {

                input.maxLength = configuracao;

            }

        }

        input.name = nome;

        input.required = Boolean(obrigatorio);

        if (registro?.[nome] != null) {

            if (tipo === 'select' &&
                !Array.from(input.options).some(
                    o => o.value === String(registro[nome])
                )) {

                input.add(new Option(
                    'Vínculo atual',
                    registro[nome]
                ));

            }

            input.value = registro[nome];

        }

        input.disabled = somenteLeitura;

        label.append(input);

        container.append(label);

    }

    $('#salvar-editor').hidden = somenteLeitura;

    feedback('', false, true);

    $('#editor').showModal();

}

// =========================================
// SALVAR
// =========================================

$('#editor-form').onsubmit = async evento => {

    evento.preventDefault();

    $('#salvar-editor').disabled = true;

    try {

        const dados = Object.fromEntries(

            new FormData($('#editor-form'))

        );

        const numeros = [

            'idTipoEstrutura',

            'idTipoLocal',

            'idTipoComponente',

            'areaConstruida',

            'areaTerreno',

            'quantidadePavimentos',

            'anoConstrucao',

            'area'

        ];

        for (const chave of Object.keys(dados)) {

            dados[chave] = dados[chave].trim() || null;

            if (numeros.includes(chave) &&
                dados[chave] !== null) {

                dados[chave] = Number(dados[chave]);

            }

            if (chave === 'ativo') {

                dados[chave] = dados[chave] === 'true';

            }

        }

        dados.versao = registroEditor?.versao || 0;

        if (modoEditor === 'estrutura') {

            await salvarEstrutura(

                ambiente,

                registroEditor?.idEstrutura,

                dados

            );

        } else if (modoEditor === 'local') {

            await salvarLocal(

                ambiente,

                selecionada.idEstrutura,

                registroEditor?.idLocal,

                dados

            );

        } else {

            await salvarComponente(

                ambiente,

                selecionada.idEstrutura,

                registroEditor?.idComponente,

                dados

            );

        }

        $('#editor').close();

        feedback('Registro salvo com sucesso.');

        try {

            await carregar();

            if (selecionada) {

                await abrirProntuario(

                    selecionada.idEstrutura,

                    aba

                );

            }

        } catch (erro) {

            feedback(

                'Registro salvo, mas a tela não pôde ser atualizada.',

                true

            );

        }

    } catch (erro) {

        feedback(erro.message, true, true);

    } finally {

        $('#salvar-editor').disabled = false;

    }

};

// =========================================
// EVENTOS
// =========================================

$('#nova-estrutura').onclick = () =>

    abrirEditor('estrutura');

$('#novo-item').onclick = () =>

    abrirEditor(

        aba === 'locais'

            ? 'local'

            : 'componente'

    );

$('#tab-locais').onclick = () => {

    aba = 'locais';

    renderizarProntuario();

};

$('#tab-componentes').onclick = () => {

    aba = 'componentes';

    renderizarProntuario();

};

$('#fechar-prontuario').onclick = () => {

    selecionada = null;

    $('#prontuario').hidden = true;

};

$('#fechar-editor').onclick = () => $('#editor').close();

$('#cancelar-editor').onclick = () => $('#editor').close();

$('#busca').oninput = renderizar;

$('#filtro').onchange = renderizar;

// =========================================
// INICIALIZAÇÃO
// =========================================

async function inicializar() {

    try {

        const dados = await window.prumogoReady;

        if (!dados) return;

        if (!dados.ambiente) {

            throw new Error('Selecione um ambiente de trabalho.');

        }

        if (!possuiPermissao('estrutura.visualizar')) {

            throw new Error('Você não possui acesso a este módulo.');

        }

        ambiente = dados.ambiente.idAmbiente;

        catalogos = await listarCatalogosEstruturas(ambiente);

        if (possuiPermissao('cliente.visualizar')) {

            clientes = await listarClientes(ambiente);

        }

        $('#nova-estrutura').hidden = !catalogos.podeCadastrar;

        await carregar();

    } catch (erro) {

        feedback(erro.message, true);

    }

}

inicializar();