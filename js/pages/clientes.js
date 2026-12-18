// =============================================
// PRUMOGO! - FOURBYTE
// Gestão real de clientes
// =============================================

import {

    listarClientes,

    obterCliente,

    criarCliente,

    atualizarCliente,

    alterarStatusCliente

} from '../services/clientes-api.js';

import {

    possuiPermissao

} from '../core/session.js';

const $ = seletor => document.querySelector(seletor);

const form = $('#cliente-form');

const dialog = $('#cliente-dialog');

let idAmbiente = null;

let clientes = [];

let clienteAtual = null;

let carregando = false;

// =============================================
// FEEDBACK
// =============================================

function mensagem(texto, erro = false, noForm = false) {

    const elemento = noForm
        ? $('#form-feedback')
        : $('#feedback');

    elemento.textContent = texto;

    elemento.classList.toggle('error', erro);

}

// =============================================
// ELEMENTOS SEGUROS DA INTERFACE
// =============================================

function elemento(tag, texto, classe) {

    const no = document.createElement(tag);

    if (texto !== undefined && texto !== null) {

        no.textContent = texto;

    }

    if (classe) {

        no.className = classe;

    }

    return no;

}

function botao(texto, acao) {

    const b = elemento(
        'button',
        texto,
        'icon-btn'
    );

    b.type = 'button';

    b.addEventListener('click', async () => {

        b.disabled = true;

        try {

            await acao();

        } catch (erro) {

            mensagem(erro.message, true);

        } finally {

            b.disabled = false;

        }

    });

    return b;

}

// =============================================
// CARREGAR CLIENTES
// =============================================

async function carregar() {

    if (carregando) return;

    carregando = true;

    try {

        const resultado = await listarClientes(idAmbiente);

        if (!Array.isArray(resultado)) {

            throw new Error(
                'Resposta inválida ao consultar clientes.'
            );

        }

        clientes = resultado;

        atualizarIndicadores();

        renderizar();

    } finally {

        carregando = false;

    }

}

// =============================================
// INDICADORES
// =============================================

function atualizarIndicadores() {

    $('#total').textContent =
        clientes.length;

    $('#ativos').textContent =
        clientes.filter(c => c.status === 'ATIVO').length;

    $('#fisicas').textContent =
        clientes.filter(c => c.tipo === 'PESSOA_FISICA').length;

    $('#juridicas').textContent =
        clientes.filter(c => c.tipo === 'PESSOA_JURIDICA').length;

}

// =============================================
// FILTROS
// =============================================

function filtrar() {

    const busca = $('#busca').value
        .trim()
        .toLowerCase();

    const tipo = $('#filtro-tipo').value;

    const status = $('#filtro-status').value;

    return clientes.filter(c => {

        const texto = [

            c.nome,

            c.nomeFantasia,

            c.cpf,

            c.cnpj,

            c.email,

            c.telefone,

            c.cidade

        ].filter(Boolean).join(' ').toLowerCase();

        return (

            (!busca || texto.includes(busca)) &&

            (!tipo || c.tipo === tipo) &&

            (!status || c.status === status)

        );

    });

}

// =============================================
// RENDERIZAR TABELA
// =============================================

function renderizar() {

    const tbody = $('#clientes');

    tbody.replaceChildren();

    const registros = filtrar();

    $('#quantidade').textContent =
        `${registros.length} cliente(s) encontrado(s)`;

    $('#vazio').hidden = registros.length > 0;

    for (const c of registros) {

        const tr = elemento('tr');

        const tdNome = elemento('td');

        const identificacao = elemento(
            'div',
            null,
            'cliente-nome'
        );

        const iniciais = c.nome
            .split(/\s+/)
            .slice(0, 2)
            .map(p => p[0])
            .join('')
            .toUpperCase();

        const avatar = elemento(
            'span',
            iniciais,
            'cliente-avatar'
        );

        const dados = elemento(
            'div',
            null,
            'cliente-identificacao'
        );

        dados.append(

            elemento('strong', c.nome),

            elemento('small', c.nomeFantasia || '')

        );

        identificacao.append(avatar, dados);

        tdNome.append(identificacao);

        tr.append(tdNome);

        tr.append(

            elemento(
                'td',
                c.tipo === 'PESSOA_JURIDICA'
                    ? 'Pessoa jurídica'
                    : 'Pessoa física'
            ),

            elemento('td', c.cpf || c.cnpj || '—'),

            elemento('td', c.telefone || c.email || '—'),

            elemento(
                'td',
                [c.cidade, c.uf].filter(Boolean).join(' / ') || '—'
            )

        );

        const tdStatus = elemento('td');

        tdStatus.append(

            elemento(
                'span',
                c.status === 'ATIVO' ? 'Ativo' : 'Inativo',
                `cliente-status ${c.status.toLowerCase()}`
            )

        );

        tr.append(tdStatus);

        const tdAcoes = elemento('td');

        const acoes = elemento(
            'div',
            null,
            'cliente-acoes'
        );

        acoes.append(

            botao('Visualizar', async () => {

                const dados = await obterCliente(
                    idAmbiente,
                    c.idCliente
                );

                abrirFormulario(dados, true);

            })

        );

        if (possuiPermissao('cliente.editar')) {

            acoes.append(

                botao('Editar', async () => {

                    const dados = await obterCliente(
                        idAmbiente,
                        c.idCliente
                    );

                    abrirFormulario(dados);

                })

            );

        }

        if (possuiPermissao('cliente.desativar')) {

            acoes.append(

                botao(

                    c.status === 'ATIVO'
                        ? 'Desativar'
                        : 'Ativar',

                    () => mudarStatus(c)

                )

            );

        }

        tdAcoes.append(acoes);

        tr.append(tdAcoes);

        tbody.append(tr);

    }

}

// =============================================
// MODALIDADE DE CLIENTE
// =============================================

function atualizarTipo() {

    const juridica =
        form.elements.tipo.value === 'PESSOA_JURIDICA';

    $('#campo-cpf').hidden = juridica;

    $('#campo-cnpj').hidden = !juridica;

    $('#campo-fantasia').hidden = !juridica;

}

// =============================================
// ABRIR FORMULÁRIO
// =============================================

function abrirFormulario(
    cliente = null,
    somenteLeitura = false
) {

    clienteAtual = cliente;

    form.reset();

    mensagem('', false, true);

    for (const campo of form.elements) {

        if (campo.name) {

            campo.disabled = false;

        }

    }

    if (cliente) {

        for (const [chave, valor] of Object.entries(cliente)) {

            const campo = form.elements.namedItem(chave);

            if (campo) {

                campo.value = valor ?? '';

            }

        }

    }

    $('#dialog-titulo').textContent =
        somenteLeitura
            ? 'Dados do cliente'
            : cliente
                ? 'Editar cliente'
                : 'Novo cliente';

    atualizarTipo();

    for (const campo of form.elements) {

        if (campo.name) {

            campo.disabled = somenteLeitura;

        }

    }

    $('#salvar').hidden = somenteLeitura;

    dialog.showModal();

}

// =============================================
// SALVAR CLIENTE
// =============================================

form.addEventListener('submit', async evento => {

    evento.preventDefault();

    const salvar = $('#salvar');

    salvar.disabled = true;

    mensagem('Salvando cliente...', false, true);

    try {

        const dados = Object.fromEntries(
            new FormData(form)
        );

        for (const chave of Object.keys(dados)) {

            if (typeof dados[chave] === 'string') {

                dados[chave] = dados[chave].trim() || null;

            }

        }

        if (dados.tipo === 'PESSOA_FISICA') {

            dados.cnpj = null;

            dados.nomeFantasia = null;

        } else {

            dados.cpf = null;

        }

        dados.versao = clienteAtual?.versao ?? 0;

        if (clienteAtual) {

            await atualizarCliente(

                idAmbiente,

                clienteAtual.idCliente,

                dados

            );

        } else {

            await criarCliente(
                idAmbiente,
                dados
            );

        }

        dialog.close();

        mensagem('Cliente salvo com sucesso!');

        try {

            await carregar();

        } catch (erro) {

            mensagem(
                'Cliente salvo, mas a lista não pôde ser atualizada.',
                true
            );

        }

    } catch (erro) {

        mensagem(erro.message, true, true);

    } finally {

        salvar.disabled = false;

    }

});

// =============================================
// ATIVAR / DESATIVAR
// =============================================

async function mudarStatus(cliente) {

    const status = cliente.status === 'ATIVO'
        ? 'INATIVO'
        : 'ATIVO';

    const acao = status === 'ATIVO'
        ? 'ativar'
        : 'desativar';

    if (!confirm(
        `Deseja ${acao} o cliente ${cliente.nome}?`
    )) {

        return;

    }

    await alterarStatusCliente(

        idAmbiente,

        cliente.idCliente,

        status,

        cliente.versao

    );

    mensagem('Situação do cliente atualizada.');

    await carregar();

}

// =============================================
// EVENTOS
// =============================================

form.elements.tipo.addEventListener(
    'change',
    atualizarTipo
);

$('#busca').addEventListener(
    'input',
    renderizar
);

$('#filtro-tipo').addEventListener(
    'change',
    renderizar
);

$('#filtro-status').addEventListener(
    'change',
    renderizar
);

$('#novo-cliente').addEventListener(
    'click',
    () => abrirFormulario()
);

$('#fechar-dialog').addEventListener(
    'click',
    () => dialog.close()
);

$('#cancelar').addEventListener(
    'click',
    () => dialog.close()
);

// =============================================
// INICIALIZAR
// =============================================

async function inicializar() {

    try {

        const dados = await window.prumogoReady;

        if (!dados) return;

        if (!dados.ambiente) {

            throw new Error(
                'Selecione um ambiente de trabalho.'
            );

        }

        if (!possuiPermissao('cliente.visualizar')) {

            throw new Error(
                'Você não possui acesso ao módulo de clientes.'
            );

        }

        idAmbiente = dados.ambiente.idAmbiente;

        $('#novo-cliente').hidden =
            !possuiPermissao('cliente.cadastrar');

        await carregar();

    } catch (erro) {

        mensagem(erro.message, true);

    }

}

inicializar(); 