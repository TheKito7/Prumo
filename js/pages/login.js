// =============================================
// PRUMOGO! - FOURBYTE
// Autenticação e experiência de acesso
// =============================================

import {

    login,
    obterSessao,
    encerrarSessao,
    requisicao

} from '../services/api.js';

import { CONFIG } from '../core/config.js';

// =============================================
// ELEMENTOS
// =============================================

const $ = seletor =>
    document.querySelector(seletor);

const form = $('#login');

const email = $('#email');

const senha = $('#senha');

const mensagem = $('#message');

const botaoEntrar = $('#entrar');

const textoEntrar = $('#entrar-texto');

const spinner = $('#login-spinner');

const setaEntrar = $('#entrar-seta');

const toggleSenha = $('#toggle-senha');

const iconeMostrar = $('#icone-mostrar');

const iconeOcultar = $('#icone-ocultar');

const capsLock = $('#caps-lock');

let ocupado = false;

// =============================================
// MENSAGENS
// =============================================

function exibirMensagem(
    texto,
    erro = false
) {

    mensagem.textContent = texto;

    mensagem.hidden = !texto;

    mensagem.classList.toggle(
        'error',
        erro
    );

}

function limparMensagem() {

    exibirMensagem('');

}

// =============================================
// ERROS DOS CAMPOS
// =============================================

function erroCampo(campo, texto) {

    const wrapper = campo.closest(
        '.login-input-wrapper'
    );

    const aviso = document.getElementById(
        `${campo.id}-error`
    );

    wrapper.classList.toggle(
        'invalid',
        Boolean(texto)
    );

    campo.setAttribute(
        'aria-invalid',
        String(Boolean(texto))
    );

    aviso.textContent = texto || '';

    aviso.hidden = !texto;

}

function limparErros() {

    erroCampo(email, '');

    erroCampo(senha, '');

    limparMensagem();

}

// =============================================
// VALIDAR FORMULÁRIO
// =============================================

function validarFormulario() {

    limparErros();

    email.value = email.value.trim();

    let primeiroInvalido = null;

    if (!email.value) {

        erroCampo(
            email,
            'Informe seu e-mail.'
        );

        primeiroInvalido = email;

    } else if (
        !email.validity.valid
    ) {

        erroCampo(
            email,
            'Informe um endereço de e-mail válido.'
        );

        primeiroInvalido = email;

    }

    if (!senha.value) {

        erroCampo(
            senha,
            'Informe sua senha.'
        );

        primeiroInvalido ??= senha;

    }

    if (primeiroInvalido) {

        primeiroInvalido.focus();

        return false;

    }

    return true;

}

// =============================================
// MOSTRAR E OCULTAR SENHA
// =============================================

function alterarVisibilidadeSenha(
    mostrar
) {

    senha.type = mostrar
        ? 'text'
        : 'password';

    iconeMostrar.hidden = mostrar;

    iconeOcultar.hidden = !mostrar;

    toggleSenha.setAttribute(

        'aria-pressed',

        String(mostrar)

    );

    toggleSenha.setAttribute(

        'aria-label',

        mostrar
            ? 'Ocultar senha'
            : 'Mostrar senha'

    );

    toggleSenha.title = mostrar

        ? 'Ocultar senha'

        : 'Mostrar senha';

}

toggleSenha.addEventListener(
    'click',
    () => {

        alterarVisibilidadeSenha(
            senha.type === 'password'
        );

    }
);

// =============================================
// IDENTIFICAR CAPS LOCK
// =============================================

function verificarCapsLock(evento) {

    if (
        typeof evento.getModifierState
        !== 'function'
    ) {

        return;

    }

    capsLock.hidden =
        !evento.getModifierState('CapsLock');

}

senha.addEventListener(
    'keydown',
    verificarCapsLock
);

senha.addEventListener(
    'keyup',
    verificarCapsLock
);

senha.addEventListener(
    'blur',
    () => {

        capsLock.hidden = true;

    }
);

// =============================================
// ESTADO DE CARREGAMENTO
// =============================================

function definirCarregamento(
    ativo,
    texto = 'Autenticando...'
) {

    ocupado = ativo;

    botaoEntrar.disabled = ativo;

    email.readOnly = ativo;

    senha.readOnly = ativo;

    toggleSenha.disabled = ativo;

    spinner.hidden = !ativo;

    setaEntrar.hidden = ativo;

    textoEntrar.textContent = ativo

        ? texto

        : 'Entrar na plataforma';

    form.setAttribute(
        'aria-busy',
        String(ativo)
    );

}

// =============================================
// TRATAMENTO DE ERROS
// =============================================

function mensagemAutenticacao(erro) {

    switch (erro?.status) {

        case 400:

            return (
                'Confira os dados informados ' +
                'e tente novamente.'
            );

        case 401:

        case 403:

            return (
                'Não foi possível entrar com ' +
                'as credenciais informadas.'
            );

        case 429:

            return (
                'Muitas tentativas de acesso. ' +
                'Aguarde alguns instantes ' +
                'antes de tentar novamente.'
            );

        case 500:

        case 502:

        case 503:

        case 504:

            return (
                'A plataforma está temporariamente ' +
                'indisponível. Tente novamente.'
            );

        default:

            if (!erro?.status) {

                return (
                    'Não foi possível concluir o acesso. ' +
                    'Verifique sua conexão e tente novamente.'
                );

            }

            return (
                'Não foi possível acessar a plataforma. ' +
                'Tente novamente.'
            );

    }

}

// =============================================
// REALIZAR AUTENTICAÇÃO
// =============================================

form.addEventListener(
    'submit',
    async evento => {

        evento.preventDefault();

        if (ocupado) {

            return;

        }

        if (!validarFormulario()) {

            return;

        }

        const emailInformado =
            email.value.trim();

        const senhaInformada =
            senha.value;

        definirCarregamento(true);

        let autenticado = false;

        try {

            // Utiliza o serviço de autenticação
            // já existente no projeto.

            await login(
                emailInformado,
                senhaInformada
            );

            autenticado = true;

            senha.value = '';

            alterarVisibilidadeSenha(false);

            exibirMensagem(
                'Acesso autorizado. Redirecionando...'
            );

            textoEntrar.textContent =
                'Acesso autorizado';

            location.replace(
                'dashboard.html'
            );

        } catch (erro) {

            exibirMensagem(

                mensagemAutenticacao(erro),

                true

            );

            senha.value = '';

            alterarVisibilidadeSenha(false);

        } finally {

            if (!autenticado) {

                definirCarregamento(false);

                senha.focus();

            }

        }

    }
);

// =============================================
// LIMPAR ERROS DURANTE A DIGITAÇÃO
// =============================================

email.addEventListener(
    'input',
    () => {

        erroCampo(email, '');

        limparMensagem();

    }
);

senha.addEventListener(
    'input',
    () => {

        erroCampo(senha, '');

        limparMensagem();

    }
);

// =============================================
// VERIFICAR SESSÃO EXISTENTE
// =============================================

async function verificarSessao() {

    if (!obterSessao()) {

        return false;

    }

    definirCarregamento(

        true,

        'Verificando sessão...'

    );

    try {

        // A existência do token não garante
        // que a sessão continue autorizada.
        // Validamos a sessão junto ao backend.

        await requisicao('/usuarios/me');

        location.replace('dashboard.html');

        return true;

    } catch (erro) {

        if (

            erro?.status === 401 ||

            erro?.status === 403

        ) {

            encerrarSessao();

            exibirMensagem(
                'Sua sessão expirou. Entre novamente.'
            );

        } else {

            exibirMensagem(

                'Não foi possível verificar a sessão. ' +
                'Tente acessar novamente.',

                true

            );

        }

        return false;

    }

}

// =============================================
// INICIALIZAÇÃO
// =============================================

async function inicializar() {

    $('#ano-atual').textContent =
        new Date().getFullYear();

    // O aviso só aparece quando o ambiente
    // de desenvolvimento for explicitamente
    // configurado.

    $('#aviso-desenvolvimento').hidden =

        CONFIG.desenvolvimento !== true;

    const sessaoValida =
        await verificarSessao();

    if (!sessaoValida) {

        definirCarregamento(false);

    }

}

inicializar();