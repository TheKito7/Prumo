
// =============================================
// PRUMOGO! - FOURBYTE
// Cadastro profissional e empresarial
// Acesso imediato após cadastro
// =============================================

import {
    cadastrarUsuario,
    listarProfissoes,
    listarConselhos
} from '../services/api.js';

const $ = seletor =>
    document.querySelector(seletor);

const form = $('#cadastro');
const msg = $('#message');
const submit = $('#btnCadastro');
const senha = $('#senha');
const confirmarSenha = $('#confirmarSenha');

let profissoes = [];
let conselhos = [];
let catalogosCarregados = false;
let conselhoAtual = null;
let enviando = false;

// =============================================
// IDENTIFICAR CONSELHO PELA PROFISSÃO
// =============================================

function obterConselhoProfissao(id) {

    if (id >= 1 && id <= 8) return 'CREA';

    if (id === 9) return 'CAU';

    if (id >= 10 && id <= 14) return 'CRT';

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

    const option = document.createElement('option');

    option.value = uf;
    option.textContent = uf;

    $('#ufRegistro').append(option);

}

// =============================================
// CARREGAR CATÁLOGOS
// =============================================

async function carregarCatalogos() {

    try {

        [profissoes, conselhos] = await Promise.all([
            listarProfissoes(),
            listarConselhos()
        ]);

        if (!Array.isArray(profissoes) ||
            !Array.isArray(conselhos)) {

            throw new Error('Catálogos inválidos.');

        }

        $('#profissao').replaceChildren();

        $('#profissao').add(
            new Option('Selecione sua profissão', '')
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

    } catch (erro) {

        catalogosCarregados = false;

        $('#profissao').replaceChildren(
            new Option('Catálogo indisponível', '')
        );

        atualizarTipoConta();

        if (obterTipoConta() === 'AUTONOMO') {

            exibirErro(
                'Não foi possível carregar os catálogos profissionais. ' +
                'Confira se a API está executando.'
            );

        }

    }

}

// =============================================
// MODALIDADE
// =============================================

function obterTipoConta() {

    return $('input[name="tipoConta"]:checked').value;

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

        msg.textContent = '';

        atualizarTipoConta();

    });

});

// =============================================
// ALTERAR PROFISSÃO
// =============================================

function atualizarProfissao() {

    const id = Number($('#profissao').value);

    const profissao = profissoes.find(
        p => p.idProfissao === id
    );

    const registro = $('#dados-registro');
    const rnp = $('#rnp');

    conselhoAtual = null;

    $('#numeroRegistro').value = '';

    $('#numeroRegistro').setCustomValidity('');

    $('#ufRegistro').value = '';

    rnp.value = '';
    rnp.disabled = true;
    rnp.required = false;

    $('#campo-rnp').hidden = true;

    $('#conselho').replaceChildren();

    registro.hidden = true;
    registro.disabled = true;

    $('#profissao').setCustomValidity('');

    if (!profissao || !profissao.exigeRegistro) {

        return;

    }

    const sigla = obterConselhoProfissao(id);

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

    const numero = $('#numeroRegistro');

    numero.readOnly = false;
    numero.inputMode = 'text';

    numero.removeAttribute('pattern');

    // CREA

    if (sigla === 'CREA') {

        numero.maxLength = 50;

        numero.placeholder = 'Registro regional';

        numero.pattern =
            '[A-Z0-9]+(?:[\\-./][A-Z0-9]+)*'
                .replace('/', '\\/');

        $('#label-registro').textContent =
            'Registro regional CREA *';

        $('#registro-ajuda').textContent =
            'Informe o registro conforme consta no conselho.';

        $('#campo-rnp').hidden = false;

        rnp.disabled = false;
        rnp.required = true;

        rnp.pattern = '[0-9]{10}';

    }

    // CAU

    if (sigla === 'CAU') {

        numero.maxLength = 9;

        numero.placeholder = 'A000000-0';

        numero.pattern = 'A[0-9]{6}-[0-9]';

        $('#label-registro').textContent =
            'Registro profissional CAU *';

        $('#registro-ajuda').textContent =
            'Formato inicial aceito: A000000-0.';

    }

    // CRT

    if (sigla === 'CRT') {

        numero.maxLength = 11;

        numero.inputMode = 'numeric';

        numero.pattern = '[0-9]{11}';

        numero.value =
            $('#cpf').value.replace(/\D/g, '');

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
// MÁSCARA CPF
// =============================================

$('#cpf').addEventListener('input', e => {

    const digitos = e.target.value
        .replace(/\D/g, '')
        .slice(0, 11);

    e.target.value = digitos
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

    if (conselhoAtual === 'CRT') {

        $('#numeroRegistro').value = digitos;

    }

});

// =============================================
// VALIDAR CPF
// =============================================

function validarCpf(cpf) {

    if (!/^[0-9]{11}$/.test(cpf))
        return false;

    if (/^(\d)\1{10}$/.test(cpf))
        return false;

    for (let tamanho = 9; tamanho <= 10; tamanho++) {

        let soma = 0;

        for (let i = 0; i < tamanho; i++) {

            soma += Number(cpf[i]) *
                (tamanho + 1 - i);

        }

        let digito = (soma * 10) % 11;

        if (digito === 10) digito = 0;

        if (digito !== Number(cpf[tamanho])) {

            return false;

        }

    }

    return true;

}

// =============================================
// MÁSCARA TELEFONE
// =============================================

$('#telefone').addEventListener('input', e => {

    const valor = e.target.value
        .replace(/\D/g, '')
        .slice(0, 11);

    if (valor.length <= 2) {

        e.target.value = valor;

        return;

    }

    const ddd = valor.slice(0, 2);
    const numero = valor.slice(2);

    const corte = numero.length > 8 ? 5 : 4;

    e.target.value =
        `(${ddd}) ${numero.slice(0, corte)}` +

        (numero.length > corte
            ? '-' + numero.slice(corte)
            : '');

});

// =============================================
// MÁSCARA CNPJ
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
// MÁSCARA RNP
// =============================================

$('#rnp').addEventListener('input', e => {

    e.target.value = e.target.value
        .replace(/\D/g, '')
        .slice(0, 10);

});

// =============================================
// MÁSCARA DO REGISTRO PROFISSIONAL
// =============================================

$('#numeroRegistro').addEventListener('input', e => {

    if (conselhoAtual === 'CAU') {

        const valor = e.target.value
            .toUpperCase()
            .replace(/[^0-9]/g, '')
            .slice(0, 7);

        e.target.value = 'A' +

            valor.slice(0, 6) +

            (valor.length > 6
                ? '-' + valor.slice(6)
                : '');

    } else {

        e.target.value =
            e.target.value.toUpperCase();

    }

});

// =============================================
// MOSTRAR E OCULTAR SENHAS
// =============================================

document.querySelectorAll('[data-toggle]')
    .forEach(button => {

        button.addEventListener('click', () => {

            const input = document.getElementById(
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
        senha.value.length >= 4;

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
// EXIBIR ERRO
// =============================================

function exibirErro(mensagem) {

    msg.classList.add('error');

    msg.textContent = mensagem;

}

// =============================================
// ENVIAR CADASTRO
// =============================================

form.addEventListener('submit', async e => {

    e.preventDefault();

    if (enviando) return;

    msg.classList.remove('error');
    msg.textContent = '';

    const empresa =
        obterTipoConta() === 'EMPRESA';

    if (!empresa && !catalogosCarregados) {

        exibirErro('Catálogos indisponíveis.');

        return;

    }

    const cpf =
        $('#cpf').value.replace(/\D/g, '');

    const telefone =
        $('#telefone').value.replace(/\D/g, '');

    if (!validarCpf(cpf)) {

        exibirErro('CPF inválido.');

        return;

    }

    if (!/^[0-9]{10,11}$/.test(telefone)) {

        exibirErro(
            'Informe um telefone válido com DDD.'
        );

        return;

    }

    if (senha.value.length < 4 ||
        senha.value.length > 128) {

        exibirErro(
            'A senha deve ter entre 4 e 128 caracteres.'
        );

        return;

    }

    if (senha.value !== confirmarSenha.value) {

        exibirErro('As senhas não coincidem.');

        return;

    }

    const possuiRegistro =
        !empresa && !$('#dados-registro').disabled;

    // =========================================
    // PREPARAR DADOS DO CADASTRO
    // =========================================

    const dados = {

        nome: $('#nome').value.trim(),

        email: $('#email').value.trim(),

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
                ? $('#rnp').value
                : null,

        regional: null,

        declaracaoProfissional: !empresa &&
            $('#declaracaoProfissional').checked,

        razaoSocial: empresa
            ? $('#razaoSocial').value.trim()
            : null,

        nomeFantasia: empresa
            ? $('#nomeFantasia').value.trim()
            : null,

        cnpj: empresa
            ? $('#cnpj').value
                .replace(/[^A-Z0-9]/g, '')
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

    msg.textContent = 'Realizando cadastro...';

    try {

        const resposta =
            await cadastrarUsuario(dados);

        if (!resposta?.usuario?.idUsuario) {

            throw new Error(
                'Resposta de cadastro inválida.'
            );

        }

        // Cadastro realizado com sucesso.

        $('#email-cadastrado').textContent =
            resposta.usuario.email;

        form.reset();

        form.hidden = true;

        $('#cadastro-sucesso').hidden = false;

        msg.textContent = '';

    } catch (erro) {

        exibirErro(erro.message);

    } finally {

        senha.value = '';

        confirmarSenha.value = '';

        enviando = false;

        atualizarRequisitos();

        atualizarTipoConta();

    }

});

// =============================================
// INICIALIZAÇÃO
// =============================================

atualizarTipoConta();

atualizarRequisitos();

carregarCatalogos();
