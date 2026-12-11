
// =============================================
// PRUMOGO! - FOURBYTE
// Cadastro profissional e empresarial
// Validação em tempo real
// =============================================

import {
    cadastrarUsuario,
    listarProfissoes,
    listarConselhos
} from '../services/api.js';

// =============================================
// ELEMENTOS
// =============================================

const $ = seletor =>
    document.querySelector(seletor);

const form = $('#cadastro');
const msg = $('#message');
const submit = $('#btnCadastro');

const senha = $('#senha');
const confirmarSenha = $('#confirmarSenha');

const campoCpf = $('#cpf');
const feedbackCpf = $('#cpf-feedback');

const campoRnp = $('#rnp');
const feedbackRnp = $('#rnp-feedback');

let profissoes = [];
let conselhos = [];

let catalogosCarregados = false;
let conselhoAtual = null;
let enviando = false;

// =============================================
// FUNÇÕES AUXILIARES
// =============================================

function somenteNumeros(valor) {

    return String(valor ?? '')
        .replace(/\D/g, '');

}

function exibirErro(mensagem) {

    msg.classList.add('error');

    msg.textContent = mensagem;

}

function limparMensagem() {

    msg.classList.remove('error');

    msg.textContent = '';

}

// =============================================
// IDENTIFICAR CONSELHO
// =============================================

function obterConselhoProfissao(id) {

    if (id >= 1 && id <= 8) {
        return 'CREA';
    }

    if (id === 9) {
        return 'CAU';
    }

    if (id >= 10 && id <= 14) {
        return 'CRT';
    }

    return null;

}

// =============================================
// CARREGAR UFs
// =============================================

const ufs = [
    'AC', 'AL', 'AP', 'AM', 'BA',
    'CE', 'DF', 'ES', 'GO', 'MA',
    'MT', 'MS', 'MG', 'PA', 'PB',
    'PR', 'PE', 'PI', 'RJ', 'RN',
    'RS', 'RO', 'RR', 'SC', 'SP',
    'SE', 'TO'
];

for (const uf of ufs) {

    $('#ufRegistro').add(
        new Option(uf, uf)
    );

}

// =============================================
// CARREGAR CATÁLOGOS
// =============================================

async function carregarCatalogos() {

    try {

        [profissoes, conselhos] =
            await Promise.all([
                listarProfissoes(),
                listarConselhos()
            ]);

        if (!Array.isArray(profissoes) ||
            !Array.isArray(conselhos)) {

            throw new Error(
                'Catálogos inválidos.'
            );

        }

        $('#profissao').replaceChildren();

        $('#profissao').add(
            new Option(
                'Selecione sua profissão',
                ''
            )
        );

        for (const item of profissoes) {

            $('#profissao').add(

                new Option(
                    item.nome,
                    item.idProfissao
                )

            );

        }

        catalogosCarregados = true;

        atualizarTipoConta();

        atualizarProfissao();

    } catch (erro) {

        catalogosCarregados = false;

        $('#profissao').replaceChildren(

            new Option(
                'Catálogo indisponível',
                ''
            )

        );

        atualizarTipoConta();

        if (obterTipoConta() === 'AUTONOMO') {

            exibirErro(
                'Não foi possível carregar os catálogos ' +
                'profissionais. Confira se a API está executando.'
            );

        }

    }

}

// =============================================
// MODALIDADE DE CADASTRO
// =============================================

function obterTipoConta() {

    return $(
        'input[name="tipoConta"]:checked'
    ).value;

}

function atualizarTipoConta() {

    const empresa =
        obterTipoConta() === 'EMPRESA';

    $('#dados-autonomo').hidden = empresa;
    $('#dados-autonomo').disabled = empresa;

    $('#dados-empresa').hidden = !empresa;
    $('#dados-empresa').disabled = !empresa;

    $('#titulo-pessoal').textContent = empresa

        ? 'Dados do responsável pela empresa'

        : 'Dados pessoais';

    submit.textContent = enviando

        ? 'Criando conta...'

        : empresa

            ? 'Criar conta empresarial'

            : 'Criar conta profissional';

    submit.disabled = enviando ||
        (!empresa && !catalogosCarregados);

}

document.querySelectorAll(
    'input[name="tipoConta"]'
).forEach(input => {

    input.addEventListener('change', () => {

        limparMensagem();

        atualizarTipoConta();

    });

});

// =============================================
// VALIDAÇÃO VISUAL GENÉRICA
// =============================================

function limparEstadoCampo(
    campo,
    feedback
) {

    campo.classList.remove(
        'campo-valido',
        'campo-invalido'
    );

    feedback.classList.remove(
        'valido',
        'invalido'
    );

    campo.removeAttribute(
        'aria-invalid'
    );

}

function definirEstadoCampo(
    campo,
    feedback,
    estado,
    mensagem
) {

    limparEstadoCampo(
        campo,
        feedback
    );

    feedback.textContent = mensagem;

    if (estado === 'valido') {

        campo.classList.add(
            'campo-valido'
        );

        feedback.classList.add(
            'valido'
        );

        campo.setAttribute(
            'aria-invalid',
            'false'
        );

    }

    if (estado === 'invalido') {

        campo.classList.add(
            'campo-invalido'
        );

        feedback.classList.add(
            'invalido'
        );

        campo.setAttribute(
            'aria-invalid',
            'true'
        );

    }

}

// =============================================
// FORMATAÇÃO DO CPF
// =============================================

function formatarCpf(valor) {

    const cpf = somenteNumeros(valor)
        .slice(0, 11);

    return cpf

        .replace(
            /^(\d{3})(\d)/,
            '$1.$2'
        )

        .replace(
            /^(\d{3})\.(\d{3})(\d)/,
            '$1.$2.$3'
        )

        .replace(
            /\.(\d{3})(\d{1,2})$/,
            '.$1-$2'
        );

}

// =============================================
// VALIDAÇÃO MATEMÁTICA DO CPF
// =============================================

function validarCpf(valor) {

    const cpf = somenteNumeros(valor);

    // Exatamente 11 dígitos

    if (!/^[0-9]{11}$/.test(cpf)) {

        return false;

    }

    // Impedir sequências repetidas

    if (/^(\d)\1{10}$/.test(cpf)) {

        return false;

    }

    // Primeiro dígito verificador

    let soma = 0;

    for (let i = 0; i < 9; i++) {

        soma += Number(cpf[i]) *
            (10 - i);

    }

    let resto = soma % 11;

    const primeiroDigito =

        resto < 2

            ? 0

            : 11 - resto;

    if (primeiroDigito !== Number(cpf[9])) {

        return false;

    }

    // Segundo dígito verificador

    soma = 0;

    for (let i = 0; i < 10; i++) {

        soma += Number(cpf[i]) *
            (11 - i);

    }

    resto = soma % 11;

    const segundoDigito =

        resto < 2

            ? 0

            : 11 - resto;

    return segundoDigito === Number(cpf[10]);

}

// =============================================
// VALIDAÇÃO VISUAL DO CPF
// =============================================

function atualizarValidacaoCpf(
    mostrarIncompleto = false
) {

    const cpf = somenteNumeros(
        campoCpf.value
    );

    // Campo vazio

    if (cpf.length === 0) {

        definirEstadoCampo(

            campoCpf,

            feedbackCpf,

            mostrarIncompleto
                ? 'invalido'
                : 'neutro',

            'Informe os 11 dígitos do CPF.'

        );

        return false;

    }

    // CPF incompleto

    if (cpf.length < 11) {

        definirEstadoCampo(

            campoCpf,

            feedbackCpf,

            mostrarIncompleto
                ? 'invalido'
                : 'neutro',

            mostrarIncompleto

                ? 'O CPF deve possuir 11 dígitos.'

                : `${cpf.length}/11 dígitos informados.`

        );

        return false;

    }

    // CPF inválido

    if (!validarCpf(cpf)) {

        definirEstadoCampo(

            campoCpf,

            feedbackCpf,

            'invalido',

            'CPF inválido. Confira os números informados.'

        );

        return false;

    }

    // CPF válido

    definirEstadoCampo(

        campoCpf,

        feedbackCpf,

        'valido',

        '✓ CPF válido matematicamente.'

    );

    return true;

}

// =============================================
// EVENTOS DO CPF
// =============================================

campoCpf.addEventListener('input', () => {

    campoCpf.value = formatarCpf(
        campoCpf.value
    );

    const cpf = somenteNumeros(
        campoCpf.value
    );

    // CRT utiliza o CPF como registro

    if (conselhoAtual === 'CRT') {

        $('#numeroRegistro').value = cpf;

    }

    atualizarValidacaoCpf();

});

campoCpf.addEventListener('blur', () => {

    atualizarValidacaoCpf(true);

});

// =============================================
// VALIDAÇÃO DO RNP
// =============================================

function atualizarValidacaoRnp(
    mostrarIncompleto = false
) {

    if (conselhoAtual !== 'CREA') {

        return true;

    }

    const rnp = somenteNumeros(
        campoRnp.value
    );

    if (rnp.length < 10) {

        definirEstadoCampo(

            campoRnp,

            feedbackRnp,

            mostrarIncompleto
                ? 'invalido'
                : 'neutro',

            mostrarIncompleto

                ? 'O RNP deve possuir 10 dígitos.'

                : `${rnp.length}/10 dígitos informados.`

        );

        return false;

    }

    if (!/^[0-9]{10}$/.test(rnp)) {

        definirEstadoCampo(

            campoRnp,

            feedbackRnp,

            'invalido',

            'Informe um RNP com 10 dígitos.'

        );

        return false;

    }

    definirEstadoCampo(

        campoRnp,

        feedbackRnp,

        'valido',

        '✓ Formato do RNP correto.'

    );

    return true;

}

campoRnp.addEventListener('input', () => {

    campoRnp.value = somenteNumeros(
        campoRnp.value
    ).slice(0, 10);

    atualizarValidacaoRnp();

});

campoRnp.addEventListener('blur', () => {

    atualizarValidacaoRnp(true);

});

// =============================================
// ALTERAR PROFISSÃO
// =============================================

function atualizarProfissao() {

    const id = Number(
        $('#profissao').value
    );

    const profissao = profissoes.find(

        p => Number(p.idProfissao) === id

    );

    const registro = $('#dados-registro');

    const numero = $('#numeroRegistro');

    conselhoAtual = null;

    numero.value = '';

    numero.setCustomValidity('');

    numero.removeAttribute('pattern');

    numero.readOnly = false;

    $('#ufRegistro').value = '';

    campoRnp.value = '';

    campoRnp.disabled = true;

    campoRnp.required = false;

    campoRnp.removeAttribute('pattern');

    definirEstadoCampo(

        campoRnp,

        feedbackRnp,

        'neutro',

        'Informe os 10 dígitos do RNP.'

    );

    $('#campo-rnp').hidden = true;

    $('#conselho').replaceChildren();

    registro.hidden = true;

    registro.disabled = true;

    $('#profissao').setCustomValidity('');

    if (!profissao ||
        !profissao.exigeRegistro) {

        return;

    }

    const sigla =
        obterConselhoProfissao(id);

    const conselho = conselhos.find(

        item => item.sigla === sigla

    );

    if (!conselho) {

        $('#profissao').setCustomValidity(

            'Conselho indisponível para esta profissão.'

        );

        return;

    }

    conselhoAtual = sigla;

    registro.hidden = false;

    registro.disabled = false;

    $('#conselho').add(

        new Option(

            conselho.sigla,

            conselho.idConselho

        )

    );

    numero.inputMode = 'text';

    // =========================================
    // CREA
    // =========================================

    if (sigla === 'CREA') {

        numero.maxLength = 50;

        numero.placeholder =
            'Registro regional';

        numero.pattern =
            '[A-Z0-9]+(?:[\\-\\.\\/][A-Z0-9]+)*';

        $('#label-registro').textContent =
            'Registro regional CREA *';

        $('#registro-ajuda').textContent =
            'Informe o registro conforme consta no conselho.';

        $('#campo-rnp').hidden = false;

        campoRnp.disabled = false;

        campoRnp.required = true;

        campoRnp.pattern = '[0-9]{10}';

    }

    // =========================================
    // CAU
    // =========================================

    if (sigla === 'CAU') {

        numero.maxLength = 9;

        numero.placeholder =
            'A000000-0';

        numero.pattern =
            'A[0-9]{6}-[0-9]';

        $('#label-registro').textContent =
            'Registro profissional CAU *';

        $('#registro-ajuda').textContent =
            'Formato inicial aceito: A000000-0.';

    }

    // =========================================
    // CRT
    // =========================================

    if (sigla === 'CRT') {

        numero.maxLength = 11;

        numero.inputMode = 'numeric';

        numero.pattern = '[0-9]{11}';

        numero.value = somenteNumeros(
            campoCpf.value
        );

        numero.readOnly = true;

        $('#label-registro').textContent =
            'Registro profissional CRT *';

        $('#registro-ajuda').textContent =
            'O registro utiliza o mesmo número do CPF.';

    }

}

$('#profissao').addEventListener(

    'change',

    atualizarProfissao

);

// =============================================
// MÁSCARA DO TELEFONE
// =============================================

function formatarTelefone(valor) {

    const telefone = somenteNumeros(valor)
        .slice(0, 11);

    if (telefone.length <= 2) {

        return telefone;

    }

    const ddd = telefone.slice(0, 2);

    const numero = telefone.slice(2);

    const corte =
        numero.length > 8 ? 5 : 4;

    return `(${ddd}) ${numero.slice(0, corte)}` +

        (

            numero.length > corte

                ? '-' + numero.slice(corte)

                : ''

        );

}

$('#telefone').addEventListener('input', e => {

    e.target.value = formatarTelefone(
        e.target.value
    );

});

// =============================================
// MÁSCARA DO CNPJ
// =============================================

$('#cnpj').addEventListener('input', e => {

    e.target.value = e.target.value

        .toUpperCase()

        .replace(/[^A-Z0-9]/g, '')

        .slice(0, 14)

        .replace(/^(.{2})(.)/, '$1.$2')

        .replace(/^(.{6})(.)/, '$1.$2')

        .replace(/^(.{10})(.)/, '$1/$2')

        .replace(/^(.{15})(.)/, '$1-$2');

});

// =============================================
// MÁSCARA DO REGISTRO PROFISSIONAL
// =============================================

$('#numeroRegistro').addEventListener(

    'input',

    e => {

        if (conselhoAtual === 'CAU') {

            const valor = somenteNumeros(
                e.target.value
            ).slice(0, 7);

            e.target.value = 'A' +

                valor.slice(0, 6) +

                (

                    valor.length > 6

                        ? '-' + valor.slice(6)

                        : ''

                );

        } else {

            e.target.value =
                e.target.value.toUpperCase();

        }

    }

);

// =============================================
// MOSTRAR E OCULTAR SENHAS
// =============================================

document.querySelectorAll('[data-toggle]')

    .forEach(button => {

        button.addEventListener('click', () => {

            const input =
                document.getElementById(
                    button.dataset.toggle
                );

            const mostrar =
                input.type === 'password';

            input.type = mostrar

                ? 'text'

                : 'password';

            button.textContent = mostrar

                ? 'Ocultar'

                : 'Mostrar';

            button.setAttribute(

                'aria-pressed',

                String(mostrar)

            );

        });

    });

// =============================================
// REQUISITOS DA SENHA
// =============================================

function atualizarRequisitos() {

    const tamanho =
        senha.value.length >= 4 &&
        senha.value.length <= 128;

    const iguais =

        senha.value.length > 0 &&

        senha.value === confirmarSenha.value;

    $('#req-length').classList.toggle(

        'valid',

        tamanho

    );

    $('#req-match').classList.toggle(

        'valid',

        iguais

    );

    $('#req-length').textContent =

        (tamanho ? '✓' : '○') +

        ' Pelo menos 4 caracteres';

    $('#req-match').textContent =

        (iguais ? '✓' : '○') +

        ' As senhas devem coincidir';

}

senha.addEventListener(

    'input',

    atualizarRequisitos

);

confirmarSenha.addEventListener(

    'input',

    atualizarRequisitos

);

// =============================================
// MENSAGENS DE ERRO
// =============================================

function traduzirErro(erro) {

    const mensagem =
        erro?.message ||
        'Não foi possível realizar o cadastro.';

    if (mensagem.includes(
        'The field Nome must be a string'
    )) {

        return 'O nome deve possuir entre 3 e 150 caracteres.';

    }

    if (mensagem.includes(
        'Failed to fetch'
    )) {

        return 'Não foi possível conectar à API. ' +
            'Verifique se o backend está executando.';

    }

    return mensagem;

}

// =============================================
// VALIDAÇÃO NATIVA DO FORMULÁRIO
// =============================================

form.addEventListener('invalid', e => {

    if (e.target === campoCpf) {

        atualizarValidacaoCpf(true);

    }

    if (e.target === campoRnp) {

        atualizarValidacaoRnp(true);

    }

}, true);

// =============================================
// ENVIAR CADASTRO
// =============================================

form.addEventListener('submit', async e => {

    e.preventDefault();

    if (enviando) {

        return;

    }

    limparMensagem();

    const empresa =
        obterTipoConta() === 'EMPRESA';

    // =========================================
    // VALIDAR CATÁLOGOS
    // =========================================

    if (!empresa && !catalogosCarregados) {

        exibirErro(
            'Catálogos profissionais indisponíveis.'
        );

        return;

    }

    // =========================================
    // VALIDAR NOME
    // =========================================

    const nome = $('#nome').value.trim();

    if (nome.length < 3 ||
        nome.length > 150) {

        exibirErro(

            'O nome deve possuir entre 3 e 150 caracteres.'

        );

        $('#nome').focus();

        return;

    }

    // =========================================
    // VALIDAR CPF
    // =========================================

    const cpf = somenteNumeros(
        campoCpf.value
    );

    if (!atualizarValidacaoCpf(true)) {

        exibirErro(

            'Confira o CPF informado nos dados pessoais.'

        );

        campoCpf.focus();

        return;

    }

    // =========================================
    // VALIDAR TELEFONE
    // =========================================

    const telefone = somenteNumeros(

        $('#telefone').value

    );

    if (!/^[0-9]{10,11}$/.test(telefone)) {

        exibirErro(

            'Informe um telefone válido com DDD.'

        );

        $('#telefone').focus();

        return;

    }

    // =========================================
    // VALIDAR REGISTRO PROFISSIONAL
    // =========================================

    const possuiRegistro =

        !empresa &&

        !$('#dados-registro').disabled;

    if (possuiRegistro &&
        conselhoAtual === 'CREA') {

        if (!atualizarValidacaoRnp(true)) {

            exibirErro(

                'Confira o RNP informado.'

            );

            campoRnp.focus();

            return;

        }

    }

    // =========================================
    // VALIDAR SENHA
    // =========================================

    if (senha.value.length < 4 ||
        senha.value.length > 128) {

        exibirErro(

            'A senha deve ter entre 4 e 128 caracteres.'

        );

        senha.focus();

        return;

    }

    if (senha.value !== confirmarSenha.value) {

        exibirErro(

            'As senhas não coincidem.'

        );

        confirmarSenha.focus();

        return;

    }

    // =========================================
    // PREPARAR DADOS DO CADASTRO
    // =========================================

    const dados = {

        nome,

        email: $('#email').value
            .trim()
            .toLowerCase(),

        cpf,

        telefone,

        senha: senha.value,

        confirmarSenha: confirmarSenha.value,

        tipoConta: obterTipoConta(),

        nomeAmbiente: empresa

            ? null

            : $('#nomeAmbiente').value.trim(),

        idProfissao: empresa

            ? null

            : Number($('#profissao').value),

        idConselho: possuiRegistro

            ? Number($('#conselho').value)

            : null,

        numeroRegistro: possuiRegistro

            ? $('#numeroRegistro').value.trim()

            : null,

        ufRegistro: possuiRegistro

            ? $('#ufRegistro').value

            : null,

        rnp: possuiRegistro &&
            conselhoAtual === 'CREA'

                ? campoRnp.value

                : null,

        regional: null,

        declaracaoProfissional:

            !empresa &&

            $('#declaracaoProfissional').checked,

        razaoSocial: empresa

            ? $('#razaoSocial').value.trim()

            : null,

        nomeFantasia: empresa

            ? $('#nomeFantasia').value.trim()

            : null,

        cnpj: empresa

            ? $('#cnpj').value.replace(
                /[^A-Z0-9]/g,
                ''
            )

            : null,

        telefoneEmpresa: empresa

            ? $('#telefoneEmpresa').value.trim()

            : null

    };

    // =========================================
    // REALIZAR CADASTRO
    // =========================================

    enviando = true;

    atualizarTipoConta();

    msg.textContent =
        'Realizando cadastro...';

    try {

        const resposta =
            await cadastrarUsuario(dados);

        if (!resposta?.usuario?.idUsuario) {

            throw new Error(

                'Resposta de cadastro inválida.'

            );

        }

        // =====================================
        // CADASTRO REALIZADO COM SUCESSO
        // =====================================

        $('#email-cadastrado').textContent =
            resposta.usuario.email;

        form.reset();

        form.hidden = true;

        $('#cadastro-sucesso').hidden = false;

        limparMensagem();

        window.scrollTo({

            top: 0,

            behavior: 'smooth'

        });

    } catch (erro) {

        exibirErro(
            traduzirErro(erro)
        );

    } finally {

        senha.value = '';

        confirmarSenha.value = '';

        enviando = false;

        atualizarRequisitos();

        atualizarTipoConta();

    }

});

// =============================================
// RESET DO FORMULÁRIO
// =============================================

form.addEventListener('reset', () => {

    queueMicrotask(() => {

        atualizarTipoConta();

        atualizarProfissao();

        atualizarRequisitos();

        definirEstadoCampo(

            campoCpf,

            feedbackCpf,

            'neutro',

            'Informe os 11 dígitos do CPF.'

        );

        definirEstadoCampo(

            campoRnp,

            feedbackRnp,

            'neutro',

            'Informe os 10 dígitos do RNP.'

        );

    });

});

// =============================================
// INICIALIZAÇÃO
// =============================================

atualizarTipoConta();

atualizarRequisitos();

atualizarValidacaoCpf();

carregarCatalogos();
