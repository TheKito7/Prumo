// =============================================
// PRUMOGO! - FOURBYTE
// Cadastro profissional e empresarial
// =============================================

import {
    cadastrarUsuario,
    listarProfissoes,
    listarConselhos
} from '../services/api.js';

import {
    consultarCnpj,
    validarCnpj,
    normalizarCnpj
} from '../services/consulta-cnpj.js';

const $ = seletor => document.querySelector(seletor);

const form = $('#cadastro');
const msg = $('#message');
const submit = $('#btnCadastro');

const btnVoltar = $('#btnVoltar');
const btnContinuar = $('#btnContinuar');

const senha = $('#senha');
const confirmarSenha = $('#confirmarSenha');

const campoCpf = $('#cpf');
const campoRnp = $('#rnp');
const campoCnpj = $('#cnpj');

const feedbackCpf = $('#cpf-feedback');
const feedbackRnp = $('#rnp-feedback');
const feedbackCnpj = $('#cnpj-feedback');

const btnConsultar = $('#btnConsultarCnpj');

let etapaAtual = 1;
let profissoes = [];
let conselhos = [];
let catalogosCarregados = false;
let conselhoAtual = null;
let enviando = false;
let consultandoCnpj = false;
let versaoConsulta = 0;

const valoresAutomaticos = new Map();

// =============================================
// FUNÇÕES AUXILIARES
// =============================================

function somenteNumeros(valor) {
    return String(valor ?? '').replace(/\D/g, '');
}

function obterTipoConta() {
    return $('input[name="tipoConta"]:checked')?.value;
}

function empresaSelecionada() {
    return obterTipoConta() === 'EMPRESA';
}

function exibirErro(mensagem) {
    msg.classList.add('error');
    msg.textContent = mensagem;
}

function limparMensagem() {
    msg.classList.remove('error');
    msg.textContent = '';
}

function definirEstadoCampo(campo, feedback, estado, texto) {

    campo.classList.toggle(
        'campo-valido',
        estado === 'valido'
    );

    campo.classList.toggle(
        'campo-invalido',
        estado === 'invalido'
    );

    feedback.classList.toggle(
        'valido',
        estado === 'valido'
    );

    feedback.classList.toggle(
        'invalido',
        estado === 'invalido'
    );

    feedback.textContent = texto;

    if (estado === 'neutro') {
        campo.removeAttribute('aria-invalid');
    } else {
        campo.setAttribute(
            'aria-invalid',
            String(estado === 'invalido')
        );
    }
}

function exibirCampo(seletor, visivel) {
    const campo = $(seletor);
    campo.hidden = !visivel;

    if (campo instanceof HTMLFieldSetElement) {
        campo.disabled = !visivel;
    }
}

// =============================================
// NAVEGAÇÃO ENTRE ETAPAS
// =============================================

const nomesEtapas = {
    1: 'Modalidade',
    2: 'Dados pessoais',
    3: 'Identificação',
    4: 'Segurança'
};

function atualizarBotoes() {

    btnVoltar.hidden = etapaAtual === 1;
    btnContinuar.hidden = etapaAtual === 4;
    submit.hidden = etapaAtual !== 4;

    btnVoltar.disabled = enviando;
    btnContinuar.disabled = enviando;
    submit.disabled = enviando;

    submit.textContent = enviando
        ? 'Criando conta...'
        : empresaSelecionada()
            ? 'Criar conta empresarial'
            : 'Criar conta profissional';
}

function atualizarProgresso() {

    const percentual = etapaAtual * 25;

    document.querySelectorAll('[data-progress]')
        .forEach(item => {

            const etapa = Number(item.dataset.progress);

            item.classList.toggle(
                'active',
                etapa === etapaAtual
            );

            item.classList.toggle(
                'completed',
                etapa < etapaAtual
            );

            if (etapa === etapaAtual) {
                item.setAttribute('aria-current', 'step');
            } else {
                item.removeAttribute('aria-current');
            }

            const numero = item.querySelector(
                '.cadastro-progress-number'
            );

            if (numero) {
                numero.textContent = etapa < etapaAtual
                    ? '✓'
                    : etapa;
            }
        });

    $('#etapa-atual').textContent =
        `Etapa ${etapaAtual} de 4 — ${nomesEtapas[etapaAtual]}`;

    $('#etapa-percentual').textContent =
        `${percentual}%`;

    $('#cadastro-progress-bar').style.width =
        `${percentual}%`;

    $('#cadastro-progress-bar')
        .closest('[role="progressbar"]')
        ?.setAttribute('aria-valuenow', String(percentual));
}

function irParaEtapa(etapa, focar = true) {

    etapaAtual = Math.min(4, Math.max(1, etapa));

    document.querySelectorAll('.cadastro-etapa')
        .forEach(secao => {

            const ativa =
                Number(secao.dataset.etapa) === etapaAtual;

            secao.hidden = !ativa;
        });

    atualizarProgresso();
    atualizarBotoes();
    limparMensagem();

    if (focar) {
        const secao = $(
            `.cadastro-etapa[data-etapa="${etapaAtual}"]`
        );

        const titulo = secao.querySelector('h2, h3');

        if (titulo) {
            titulo.tabIndex = -1;
            titulo.focus({ preventScroll: true });
        }
    }
}

btnVoltar.addEventListener('click', () => {

    if (!enviando) {
        irParaEtapa(etapaAtual - 1);
    }
});

btnContinuar.addEventListener('click', () => {

    if (!enviando && validarEtapa(etapaAtual)) {
        irParaEtapa(etapaAtual + 1);
    }
});

// =============================================
// MODALIDADE DE CADASTRO
// =============================================

function atualizarTipoConta() {

    const empresa = empresaSelecionada();

    exibirCampo('#dados-autonomo', !empresa);
    exibirCampo('#dados-empresa', empresa);

    $('#titulo-pessoal').textContent = empresa
        ? 'Dados do responsável pela empresa'
        : 'Dados pessoais';

    atualizarBotoes();
}

document.querySelectorAll(
    'input[name="tipoConta"]'
).forEach(input => {

    input.addEventListener('change', () => {

        versaoConsulta++;

        limparMensagem();
        atualizarTipoConta();
    });
});

// =============================================
// CPF
// =============================================

function formatarCpf(valor) {

    return somenteNumeros(valor)
        .slice(0, 11)
        .replace(/^(\d{3})(\d)/, '$1.$2')
        .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

function validarCpf(valor) {

    const cpf = somenteNumeros(valor);

    if (
        cpf.length !== 11 ||
        /^(\d)\1{10}$/.test(cpf)
    ) {
        return false;
    }

    for (let etapa = 9; etapa <= 10; etapa++) {

        let soma = 0;

        for (let i = 0; i < etapa; i++) {
            soma += Number(cpf[i]) * (etapa + 1 - i);
        }

        const resto = (soma * 10) % 11;
        const digito = resto === 10 ? 0 : resto;

        if (digito !== Number(cpf[etapa])) {
            return false;
        }
    }

    return true;
}

function atualizarValidacaoCpf(mostrarErro = false) {

    const cpf = somenteNumeros(campoCpf.value);

    if (cpf.length < 11) {

        definirEstadoCampo(
            campoCpf,
            feedbackCpf,
            mostrarErro ? 'invalido' : 'neutro',
            mostrarErro
                ? 'Informe os 11 dígitos do CPF.'
                : `${cpf.length}/11 dígitos informados.`
        );

        return false;
    }

    const valido = validarCpf(cpf);

    definirEstadoCampo(
        campoCpf,
        feedbackCpf,
        valido ? 'valido' : 'invalido',
        valido
            ? '✓ CPF válido matematicamente.'
            : 'CPF inválido. Confira os números.'
    );

    return valido;
}

campoCpf.addEventListener('input', () => {

    campoCpf.value = formatarCpf(campoCpf.value);

    atualizarValidacaoCpf();

    if (conselhoAtual === 'CRT') {
        $('#numeroRegistro').value =
            somenteNumeros(campoCpf.value);
    }
});

campoCpf.addEventListener('blur', () => {
    atualizarValidacaoCpf(true);
});

// =============================================
// TELEFONES
// =============================================

function formatarTelefone(valor) {

    const numero = somenteNumeros(valor).slice(0, 11);

    if (numero.length <= 2) {
        return numero;
    }

    const ddd = numero.slice(0, 2);
    const telefone = numero.slice(2);

    const corte = telefone.length > 8 ? 5 : 4;

    return `(${ddd}) ${telefone.slice(0, corte)}` +
        (telefone.length > corte
            ? '-' + telefone.slice(corte)
            : '');
}

['#telefone', '#telefoneEmpresa'].forEach(seletor => {

    $(seletor).addEventListener('input', e => {
        e.target.value = formatarTelefone(e.target.value);
    });
});

// =============================================
// CNPJ
// =============================================

function formatarCnpj(valor) {

    return normalizarCnpj(valor)
        .slice(0, 14)
        .replace(/^(.{2})(.)/, '$1.$2')
        .replace(/^(.{6})(.)/, '$1.$2')
        .replace(/^(.{10})(.)/, '$1/$2')
        .replace(/^(.{15})(.)/, '$1-$2');
}

function atualizarValidacaoCnpj(mostrarErro = false) {

    const cnpj = normalizarCnpj(campoCnpj.value);

    const valido = validarCnpj(cnpj);

    if (valido) {

        definirEstadoCampo(
            campoCnpj,
            feedbackCnpj,
            'valido',
            '✓ CNPJ válido matematicamente.'
        );

    } else {

        definirEstadoCampo(
            campoCnpj,
            feedbackCnpj,
            mostrarErro ? 'invalido' : 'neutro',
            mostrarErro
                ? 'Informe um CNPJ válido.'
                : `${cnpj.length}/14 caracteres informados.`
        );
    }

    return valido;
}

campoCnpj.addEventListener('input', () => {

    versaoConsulta++;

    campoCnpj.value = formatarCnpj(campoCnpj.value);

    // Remove somente valores inseridos pela consulta
    // que ainda não foram modificados pelo usuário.

    for (const [campo, valor] of valoresAutomaticos) {

        if (campo.value === valor) {
            campo.value = '';
        }
    }

    valoresAutomaticos.clear();

    atualizarValidacaoCnpj();
});

campoCnpj.addEventListener('blur', () => {
    atualizarValidacaoCnpj(true);
});

// =============================================
// CONSULTA AUTOMÁTICA DE EMPRESA
// =============================================

async function preencherDadosEmpresa() {

    if (
        consultandoCnpj ||
        enviando ||
        !empresaSelecionada()
    ) {
        return;
    }

    if (!atualizarValidacaoCnpj(true)) {
        campoCnpj.focus();
        return;
    }

    const cnpj = normalizarCnpj(campoCnpj.value);
    const versao = ++versaoConsulta;

    consultandoCnpj = true;

    btnConsultar.disabled = true;
    btnConsultar.textContent = 'Consultando...';

    feedbackCnpj.textContent =
        'Buscando informações empresariais...';

    function consultaValida() {

        return (
            versaoConsulta === versao &&
            empresaSelecionada() &&
            normalizarCnpj(campoCnpj.value) === cnpj &&
            etapaAtual === 3 &&
            !enviando &&
            !form.hidden
        );
    }

    try {

        const empresa = await consultarCnpj(cnpj);

        if (!consultaValida()) return;

        const campos = [
            ['#razaoSocial', empresa.razaoSocial],
            ['#nomeFantasia', empresa.nomeFantasia],
            ['#telefoneEmpresa', empresa.telefone]
        ];

        for (const [seletor, valor] of campos) {

            const campo = $(seletor);

            if (!valor || campo.value.trim()) {
                continue;
            }

            let texto = String(valor);

            if (seletor === '#telefoneEmpresa') {
                texto = formatarTelefone(texto);
            }

            campo.value = campo.maxLength > 0
                ? texto.slice(0, campo.maxLength)
                : texto;

            valoresAutomaticos.set(campo, campo.value);
        }

        definirEstadoCampo(
            campoCnpj,
            feedbackCnpj,
            'valido',
            'Dados encontrados. Confira antes de continuar.'
        );

        if (empresa.situacaoCadastral) {

            feedbackCnpj.textContent +=
                ` Situação: ${empresa.situacaoCadastral}.`;
        }

    } catch {

        if (consultaValida()) {

            definirEstadoCampo(
                campoCnpj,
                feedbackCnpj,
                'neutro',
                'Consulta indisponível. Preencha os dados manualmente.'
            );
        }

    } finally {

        consultandoCnpj = false;

        btnConsultar.disabled = enviando;
        btnConsultar.textContent = 'Consultar';

        if (versao === versaoConsulta && etapaAtual !== 3) {
            atualizarValidacaoCnpj();
        }
    }
}

btnConsultar.addEventListener(
    'click',
    preencherDadosEmpresa
);

// =============================================
// CATÁLOGOS PROFISSIONAIS
// =============================================

function obterConselhoProfissao(id) {

    if (id >= 1 && id <= 8) return 'CREA';
    if (id === 9) return 'CAU';
    if (id >= 10 && id <= 14) return 'CRT';

    return null;
}

const ufs = [
    'AC', 'AL', 'AP', 'AM', 'BA',
    'CE', 'DF', 'ES', 'GO', 'MA',
    'MT', 'MS', 'MG', 'PA', 'PB',
    'PR', 'PE', 'PI', 'RJ', 'RN',
    'RS', 'RO', 'RR', 'SC', 'SP',
    'SE', 'TO'
];

function carregarUfs() {

    $('#ufRegistro').replaceChildren(
        new Option('Selecione', '')
    );

    ufs.forEach(uf => {
        $('#ufRegistro').add(new Option(uf, uf));
    });
}

async function carregarCatalogos() {

    const select = $('#profissao');

    select.replaceChildren(
        new Option('Carregando profissões...', '')
    );

    select.disabled = true;

    try {

        [profissoes, conselhos] = await Promise.all([
            listarProfissoes(),
            listarConselhos()
        ]);

        if (
            !Array.isArray(profissoes) ||
            !Array.isArray(conselhos)
        ) {
            throw new Error('Catálogos inválidos.');
        }

        select.replaceChildren(
            new Option('Selecione sua profissão', '')
        );

        for (const item of profissoes) {

            select.add(
                new Option(item.nome, item.idProfissao)
            );
        }

        catalogosCarregados = true;

    } catch {

        catalogosCarregados = false;

        select.replaceChildren(
            new Option('Catálogo indisponível', '')
        );

    } finally {

        select.disabled = !catalogosCarregados;

        atualizarProfissao();
    }
}

// =============================================
// REGISTRO PROFISSIONAL
// =============================================

function atualizarProfissao() {

    const id = Number($('#profissao').value);

    const profissao = profissoes.find(
        p => Number(p.idProfissao) === id
    );

    const registro = $('#dados-registro');
    const numero = $('#numeroRegistro');
    const conselhoSelect = $('#conselho');

    conselhoAtual = null;

    registro.hidden = true;
    registro.disabled = true;

    numero.value = '';
    numero.readOnly = false;
    numero.removeAttribute('pattern');

    $('#ufRegistro').value = '';

    campoRnp.value = '';
    campoRnp.disabled = true;
    campoRnp.required = false;

    $('#campo-rnp').hidden = true;

    conselhoSelect.replaceChildren();

    $('#profissao').setCustomValidity('');

    definirEstadoCampo(
        campoRnp,
        feedbackRnp,
        'neutro',
        'Informe os 10 dígitos do RNP.'
    );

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

    conselhoSelect.add(
        new Option(conselho.sigla, conselho.idConselho)
    );

    numero.inputMode = 'text';

    switch (sigla) {

        case 'CREA':

            numero.maxLength = 50;
            numero.placeholder = 'Registro regional';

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

            break;

        case 'CAU':

            numero.maxLength = 9;
            numero.placeholder = 'A000000-0';
            numero.pattern = 'A[0-9]{6}-[0-9]';

            $('#label-registro').textContent =
                'Registro profissional CAU *';

            $('#registro-ajuda').textContent =
                'Formato aceito: A000000-0.';

            break;

        case 'CRT':

            numero.maxLength = 11;
            numero.inputMode = 'numeric';
            numero.pattern = '[0-9]{11}';

            numero.value = somenteNumeros(campoCpf.value);
            numero.readOnly = true;

            $('#label-registro').textContent =
                'Registro profissional CRT *';

            $('#registro-ajuda').textContent =
                'O registro utiliza o número do CPF.';

            break;
    }
}

$('#profissao').addEventListener(
    'change',
    atualizarProfissao
);

$('#numeroRegistro').addEventListener('input', e => {

    if (conselhoAtual === 'CAU') {

        const valor = somenteNumeros(e.target.value)
            .slice(0, 7);

        e.target.value = valor
            ? 'A' + valor.slice(0, 6) +
                (valor.length > 6
                    ? '-' + valor.slice(6)
                    : '')
            : '';

    } else {

        e.target.value = e.target.value.toUpperCase();
    }
});

// =============================================
// RNP
// =============================================

function atualizarValidacaoRnp(mostrarErro = false) {

    if (conselhoAtual !== 'CREA') {
        return true;
    }

    const valido = /^\d{10}$/.test(campoRnp.value);

    definirEstadoCampo(
        campoRnp,
        feedbackRnp,
        valido
            ? 'valido'
            : mostrarErro ? 'invalido' : 'neutro',
        valido
            ? '✓ Formato do RNP correto.'
            : mostrarErro
                ? 'Informe um RNP com 10 dígitos.'
                : `${campoRnp.value.length}/10 dígitos informados.`
    );

    return valido;
}

campoRnp.addEventListener('input', () => {

    campoRnp.value = somenteNumeros(campoRnp.value)
        .slice(0, 10);

    atualizarValidacaoRnp();
});

campoRnp.addEventListener('blur', () => {

    atualizarValidacaoRnp(true);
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

            const mostrar = input.type === 'password';

            input.type = mostrar ? 'text' : 'password';

            button.textContent =
                mostrar ? 'Ocultar' : 'Mostrar';

            button.setAttribute(
                'aria-pressed',
                String(mostrar)
            );
        });
    });

// =============================================
// INDICADOR E REQUISITOS DA SENHA
// =============================================

function atualizarRequisitos() {

    const valor = senha.value;

    const tamanho =
        valor.length >= 8 && valor.length <= 128;

    const iguais =
        valor.length > 0 &&
        valor === confirmarSenha.value;

    $('#req-length').classList.toggle('valid', tamanho);
    $('#req-match').classList.toggle('valid', iguais);

    $('#req-length').textContent =
        `${tamanho ? '✓' : '○'} Pelo menos 8 caracteres`;

    $('#req-match').textContent =
        `${iguais ? '✓' : '○'} As senhas devem coincidir`;

    let nivel = 0;

    if (valor.length > 0) nivel = 1;

    if (valor.length >= 8) {

        nivel = 2;

        const variedade = [
            /[a-z]/.test(valor),
            /[A-Z]/.test(valor),
            /\d/.test(valor),
            /[^a-zA-Z0-9]/.test(valor)
        ].filter(Boolean).length;

        if (variedade >= 3 || valor.length >= 12) {
            nivel = 3;
        }

        if (valor.length >= 16 && variedade >= 3) {
            nivel = 4;
        }
    }

    const niveis = [
        'Não informada',
        'Muito curta',
        'Básica',
        'Melhor',
        'Bom comprimento e variedade'
    ];

    const cores = [
        '#CBD5E1',
        '#DC2626',
        '#D97706',
        '#0D9488',
        '#15803D'
    ];

    $('#strength-label').textContent = niveis[nivel];

    $('#strength-bar').style.width =
        `${nivel * 25}%`;

    $('#strength-bar').style.backgroundColor =
        cores[nivel];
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
// VALIDAÇÃO DAS ETAPAS
// =============================================

function falha(etapa, campo, mensagem) {

    if (etapaAtual !== etapa) {
        irParaEtapa(etapa, false);
    }

    exibirErro(mensagem);

    campo?.focus();

    return false;
}

function validarEtapa(etapa) {

    limparMensagem();

    if (etapa === 1 && !obterTipoConta()) {

        return falha(
            etapa,
            null,
            'Selecione a modalidade de cadastro.'
        );
    }

    if (etapa === 2) {

        const nome = $('#nome').value.trim();
        const telefone = somenteNumeros(
            $('#telefone').value
        );

        if (nome.length < 3 || nome.length > 150) {

            return falha(
                etapa,
                $('#nome'),
                'O nome deve ter entre 3 e 150 caracteres.'
            );
        }

        if (!atualizarValidacaoCpf(true)) {

            return falha(
                etapa,
                campoCpf,
                'Confira o CPF informado.'
            );
        }

        if (!/^\d{10,11}$/.test(telefone)) {

            return falha(
                etapa,
                $('#telefone'),
                'Informe um telefone válido com DDD.'
            );
        }
    }

    if (etapa === 3) {

        if (empresaSelecionada()) {

            if (!atualizarValidacaoCnpj(true)) {

                return falha(
                    etapa,
                    campoCnpj,
                    'Confira o CNPJ informado.'
                );
            }

            if (!$('#razaoSocial').value.trim()) {

                return falha(
                    etapa,
                    $('#razaoSocial'),
                    'Informe a razão social da empresa.'
                );
            }

        } else {

            if (!catalogosCarregados) {

                return falha(
                    etapa,
                    null,
                    'Catálogos profissionais indisponíveis. Verifique a API e recarregue a página.'
                );
            }

            if (!$('#nomeAmbiente').value.trim()) {

                return falha(
                    etapa,
                    $('#nomeAmbiente'),
                    'Informe o nome do ambiente de trabalho.'
                );
            }

            if (!$('#declaracaoProfissional').checked) {

                return falha(
                    etapa,
                    $('#declaracaoProfissional'),
                    'Confirme a declaração profissional.'
                );
            }

            if (!$('#dados-registro').disabled) {

                if (!$('#numeroRegistro').value.trim()) {

                    return falha(
                        etapa,
                        $('#numeroRegistro'),
                        'Informe o registro profissional.'
                    );
                }

                if (!atualizarValidacaoRnp(true)) {

                    return falha(
                        etapa,
                        campoRnp,
                        'Confira o RNP informado.'
                    );
                }
            }
        }
    }

    if (etapa === 4) {

        if (
            senha.value.length < 8 ||
            senha.value.length > 128
        ) {
            return falha(
                etapa,
                senha,
                'A senha deve ter entre 8 e 128 caracteres.'
            );
        }

        if (senha.value !== confirmarSenha.value) {

            return falha(
                etapa,
                confirmarSenha,
                'As senhas não coincidem.'
            );
        }
    }

    // Complementa a validação com os atributos do HTML.

    const secao = $(
        `.cadastro-etapa[data-etapa="${etapa}"]`
    );

    const campos = secao.querySelectorAll(
        'input, select, textarea'
    );

    for (const campo of campos) {

        if (campo.matches(':disabled') || !campo.willValidate) {
            continue;
        }

        if (!campo.validity.valid) {

            return falha(
                etapa,
                campo,
                campo.validationMessage ||
                'Confira os campos obrigatórios.'
            );
        }
    }

    return true;
}

// =============================================
// TRATAMENTO DE ERROS DA API
// =============================================

function traduzirErro(erro) {

    const status = erro?.status ?? erro?.statusCode;

    if (status === 409) {

        return 'Não foi possível criar a conta com os dados informados. Confira os dados ou acesse a recuperação de senha.';
    }

    if (status === 429) {

        return 'Muitas tentativas. Aguarde alguns instantes.';
    }

    if (
        status === 0 ||
        erro instanceof TypeError ||
        erro?.message?.includes('Failed to fetch')
    ) {

        return 'Não foi possível conectar à API. Verifique sua conexão e se o backend está executando.';
    }

    if (status === 400 || status === 422) {

        return 'Confira os dados informados e tente novamente.';
    }

    return 'Não foi possível realizar o cadastro. Tente novamente.';
}

// =============================================
// PREPARAR OBJETO PARA O BACKEND
// =============================================

function prepararDados() {

    const empresa = empresaSelecionada();

    const possuiRegistro =
        !empresa && !$('#dados-registro').disabled;

    return {

        nome: $('#nome').value.trim(),

        email: $('#email').value.trim().toLowerCase(),

        cpf: somenteNumeros(campoCpf.value),

        telefone: somenteNumeros($('#telefone').value),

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

        rnp: possuiRegistro && conselhoAtual === 'CREA'
            ? campoRnp.value
            : null,

        regional: null,

        declaracaoProfissional:
            !empresa && $('#declaracaoProfissional').checked,

        razaoSocial: empresa
            ? $('#razaoSocial').value.trim()
            : null,

        nomeFantasia: empresa
            ? $('#nomeFantasia').value.trim()
            : null,

        cnpj: empresa
            ? normalizarCnpj(campoCnpj.value)
            : null,

        telefoneEmpresa: empresa
            ? $('#telefoneEmpresa').value.trim()
            : null
    };
}

// =============================================
// ENVIO DO CADASTRO
// =============================================

form.addEventListener('submit', async evento => {

    evento.preventDefault();

    if (enviando) return;

    if (etapaAtual < 4) {

        if (validarEtapa(etapaAtual)) {
            irParaEtapa(etapaAtual + 1);
        }

        return;
    }

    // Valida novamente todas as etapas.

    for (let etapa = 1; etapa <= 4; etapa++) {

        if (!validarEtapa(etapa)) return;
    }

    const dados = prepararDados();

    enviando = true;
    versaoConsulta++;

    atualizarBotoes();

    form.setAttribute('aria-busy', 'true');

    const controles = Array.from(
        form.querySelectorAll('input, select, button')
    );

    const estados = controles.map(campo => ({
        campo,
        disabled: campo.disabled
    }));

    controles.forEach(campo => {
        campo.disabled = true;
    });

    msg.textContent = 'Realizando cadastro...';

    try {

        const resposta = await cadastrarUsuario(dados);

        if (!resposta?.usuario?.idUsuario) {

            throw new Error(
                'Resposta de cadastro inválida.'
            );
        }

        $('#email-cadastrado').textContent =
            resposta.usuario.email || dados.email;

        form.reset();

        form.hidden = true;

        $('#cadastro-progress').hidden = true;
        $('#cadastro-progress-info').hidden = true;

        $('#cadastro-sucesso').hidden = false;

        limparMensagem();

        window.scrollTo({
            top: 0,
            behavior: 'auto'
        });

        const titulo = $('#cadastro-sucesso')
            .querySelector('h2');

        if (titulo) {
            titulo.tabIndex = -1;
            titulo.focus();
        }

    } catch (erro) {

        exibirErro(traduzirErro(erro));

    } finally {

        for (const { campo, disabled } of estados) {
            campo.disabled = disabled;
        }

        senha.value = '';
        confirmarSenha.value = '';

        senha.type = 'password';
        confirmarSenha.type = 'password';

        document.querySelectorAll('[data-toggle]')
            .forEach(btn => {
                btn.textContent = 'Mostrar';
                btn.setAttribute('aria-pressed', 'false');
            });

        enviando = false;

        form.removeAttribute('aria-busy');

        btnConsultar.disabled = consultandoCnpj;

        atualizarRequisitos();
        atualizarBotoes();
    }
});

// =============================================
// RESET DO FORMULÁRIO
// =============================================

form.addEventListener('reset', () => {

    versaoConsulta++;
    valoresAutomaticos.clear();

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
            campoCnpj,
            feedbackCnpj,
            'neutro',
            ''
        );

        if (!form.hidden) {

            irParaEtapa(1, false);
        }
    });
});

// =============================================
// INICIALIZAÇÃO
// =============================================

function inicializar() {

    // A validação é realizada individualmente
    // para evitar erros em campos de etapas ocultas.

    form.noValidate = true;

    $('#cadastro-progress').hidden = false;
    $('#cadastro-progress-info').hidden = false;

    senha.minLength = 8;
    senha.maxLength = 128;

    confirmarSenha.minLength = 8;
    confirmarSenha.maxLength = 128;

    carregarUfs();

    atualizarTipoConta();
    atualizarRequisitos();

    irParaEtapa(1, false);

    carregarCatalogos();
}

inicializar();