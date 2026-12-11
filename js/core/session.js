// =============================================
// PRUMOGO! - FOURBYTE
// Gerenciamento dos ambientes de trabalho
// =============================================

import {
    usuarioAtual,
    listarMeusAmbientes,
    encerrarSessao
} from '../services/api.js';

const KEY = 'prumogo.ambienteAtivo';

let usuario = null;
let ambientes = [];
let ambienteAtual = null;

// =============================================
// INICIALIZAR SESSÃO
// =============================================

export async function inicializarSessao() {

    usuario = await usuarioAtual();

    const resultado = await listarMeusAmbientes();

    if (!Array.isArray(resultado)) {

        throw new Error(
            'Resposta de ambientes inválida.'
        );

    }

    // Um usuário pode possuir vários perfis
    // dentro do mesmo ambiente.

    const mapa = new Map();

    for (const item of resultado) {

        if (item.status !== 'ATIVO') continue;

        if (!mapa.has(item.idAmbiente)) {

            mapa.set(item.idAmbiente, {

                ...item,

                perfis: [],

                permissoes: []

            });

        }

        const ambiente = mapa.get(item.idAmbiente);

        ambiente.perfis = [...new Set([

            ...ambiente.perfis,

            item.perfil

        ])];

        ambiente.permissoes = [...new Set([

            ...ambiente.permissoes,

            ...(item.permissoes || [])

        ])];

    }

    ambientes = [...mapa.values()];

    // Recuperar ambiente anteriormente selecionado

    const idSalvo = sessionStorage.getItem(KEY);

    ambienteAtual = ambientes.find(

        item => item.idAmbiente === idSalvo

    ) || ambientes[0] || null;

    if (ambienteAtual) {

        sessionStorage.setItem(
            KEY,
            ambienteAtual.idAmbiente
        );

    } else {

        sessionStorage.removeItem(KEY);

    }

    return {

        usuario,

        ambientes,

        ambiente: ambienteAtual

    };

}

// =============================================
// OBTER USUÁRIO
// =============================================

export function obterUsuario() {

    return usuario;

}

// =============================================
// OBTER AMBIENTES
// =============================================

export function obterAmbientes() {

    return ambientes;

}

// =============================================
// OBTER AMBIENTE ATUAL
// =============================================

export function obterAmbienteAtual() {

    return ambienteAtual;

}

// =============================================
// SELECIONAR AMBIENTE
// =============================================

export function selecionarAmbiente(id) {

    const ambiente = ambientes.find(

        item => item.idAmbiente === id

    );

    if (!ambiente) {

        throw new Error(
            'Ambiente de trabalho indisponível.'
        );

    }

    ambienteAtual = ambiente;

    sessionStorage.setItem(KEY, id);

    return ambienteAtual;

}

// =============================================
// VERIFICAR MODALIDADE
// =============================================

export function isEmpresa() {

    return ambienteAtual?.tipo === 'EMPRESA';

}

export function isAutonomo() {

    return ambienteAtual?.tipo === 'AUTONOMO';

}

// =============================================
// VERIFICAR PERFIL
// =============================================

export function possuiPerfil(perfil) {

    return ambienteAtual?.perfis
        ?.includes(perfil) ?? false;

}

// =============================================
// VERIFICAR PERMISSÃO
// =============================================

export function possuiPermissao(codigo) {

    return ambienteAtual?.permissoes
        ?.includes(codigo) ?? false;

}

// =============================================
// VERIFICAR MÚLTIPLAS PERMISSÕES
// =============================================

export function possuiAlgumaPermissao(codigos) {

    return codigos.some(

        codigo => possuiPermissao(codigo)

    );

}

// =============================================
// LOGOUT
// =============================================

export function logout() {

    sessionStorage.removeItem(KEY);

    encerrarSessao();

    usuario = null;

    ambientes = [];

    ambienteAtual = null;

    location.replace('login.html');

}