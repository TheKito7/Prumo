// =============================================
// PRUMOGO! - FOURBYTE
// Comunicação e exibição da foto de perfil
// =============================================

import { CONFIG } from "../core/config.js";

import {
    obterSessao,
    encerrarSessao
} from "./api.js";

const ROTA = "/usuarios/me/foto";

const LIMITE = 5 * 1024 * 1024;

const formatos = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const avatares = new WeakMap();

export const modoFotoReal = CONFIG.modo === "real";

// =============================================
// VALIDAR ARQUIVO
// =============================================

export function validarFotoPerfil(arquivo) {

    if (!arquivo) {
        throw new Error("Selecione uma imagem.");
    }

    if (!formatos.includes(arquivo.type)) {
        throw new Error(
            "Selecione uma imagem JPG, PNG ou WebP."
        );
    }

    if (arquivo.size <= 0 || arquivo.size > LIMITE) {
        throw new Error(
            "A imagem deve possuir até 5 MB."
        );
    }
}

// =============================================
// COMUNICAÇÃO COM A API
// =============================================

async function requisicaoFoto(
    caminho = "",
    opcoes = {}
) {

    if (!modoFotoReal) {
        throw new Error(
            "O envio de fotos está disponível no modo real."
        );
    }

    const sessao = obterSessao();

    if (!sessao) {
        throw new Error(
            "Sessão expirada. Entre novamente."
        );
    }

    const resposta = await fetch(
        CONFIG.apiBase + ROTA + caminho,
        {
            ...opcoes,

            headers: {
                Authorization:
                    `Bearer ${sessao.accessToken}`
            },

            credentials: "omit",

            cache: "no-store"
        }
    );

    if (resposta.status === 401) {
        encerrarSessao();
    }

    return resposta;
}

async function processarResposta(resposta) {

    const dados = await resposta.json()
        .catch(() => null);

    if (!resposta.ok) {

        const validacao = Object.values(
            dados?.errors || {}
        ).flat().join(" ");

        const erro = new Error(
            dados?.mensagem ||
            validacao ||
            `Erro HTTP ${resposta.status}.`
        );

        erro.status = resposta.status;

        throw erro;
    }

    return dados;
}

// =============================================
// CONSULTAR FOTO
// =============================================

export async function obterFotoPerfil() {

    if (!modoFotoReal) {
        return null;
    }

    const resposta = await requisicaoFoto();

    if (resposta.status === 404) {
        return null;
    }

    if (!resposta.ok) {
        await processarResposta(resposta);
    }

    return resposta.blob();
}

// =============================================
// ATUALIZAR FOTO
// =============================================

export async function enviarFotoPerfil(
    arquivo,
    versao
) {

    validarFotoPerfil(arquivo);

    const dados = new FormData();

    dados.append("arquivo", arquivo);

    dados.append("versao", String(versao));

    const resposta = await requisicaoFoto("", {
        method: "PUT",

        body: dados
    });

    return processarResposta(resposta);
}

// =============================================
// REMOVER FOTO
// =============================================

export async function removerFotoPerfil(versao) {

    const resposta = await requisicaoFoto(
        `?versao=${encodeURIComponent(versao)}`,
        {
            method: "DELETE"
        }
    );

    return processarResposta(resposta);
}

// =============================================
// INICIAIS DO USUÁRIO
// =============================================

export function iniciais(nome) {

    return String(nome || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(parte => parte[0])
        .join("")
        .toUpperCase() || "--";
}

// =============================================
// RENDERIZAR AVATAR
// =============================================

export async function renderizarAvatar(
    elemento,
    nome,
    referencia,
    previa = null
) {

    if (!elemento) return;

    const anterior = avatares.get(elemento);

    if (
        anterior &&
        anterior.nome === nome &&
        anterior.referencia === referencia &&
        anterior.previa === previa
    ) {
        return;
    }

    if (anterior?.url) {
        URL.revokeObjectURL(anterior.url);
    }

    const estado = {
        nome,
        referencia,
        previa,
        url: null
    };

    avatares.set(elemento, estado);

    elemento.textContent = iniciais(nome);

    if (!previa && (!referencia || !modoFotoReal)) {

        return;
    }

    try {

        const blob = previa || await obterFotoPerfil();

        if (
            !blob ||
            avatares.get(elemento) !== estado
        ) {

            if (avatares.get(elemento) === estado) {
                avatares.delete(elemento);
            }

            return;
        }

        const url = URL.createObjectURL(blob);

        estado.url = url;

        const imagem = document.createElement("img");

        imagem.alt = "";

        imagem.src = url;

        imagem.addEventListener("error", () => {

            if (avatares.get(elemento) !== estado) {
                return;
            }

            URL.revokeObjectURL(url);

            avatares.delete(elemento);

            elemento.textContent = iniciais(nome);

        }, { once: true });

        elemento.replaceChildren(imagem);

    } catch {

        if (avatares.get(elemento) === estado) {

            avatares.delete(elemento);

            elemento.textContent = iniciais(nome);
        }
    }
}

// =============================================
// FOTO NA BARRA SUPERIOR
// =============================================

export function atualizarFotoTopo(
    nome,
    referencia
) {

    const topo = document.querySelector(
        "#profile-name"
    );

    if (!topo) return;

    let avatar = document.getElementById(
        "topbar-avatar"
    );

    let rotulo = document.getElementById(
        "topbar-usuario-nome"
    );

    if (!avatar || !rotulo) {

        avatar = document.createElement("span");

        avatar.id = "topbar-avatar";

        avatar.className = "topbar-avatar";

        avatar.setAttribute("aria-hidden", "true");

        rotulo = document.createElement("span");

        rotulo.id = "topbar-usuario-nome";

        topo.replaceChildren(avatar, rotulo);

        topo.classList.add("topbar-perfil-foto");
    }

    rotulo.textContent = nome || "Usuário";

    void renderizarAvatar(
        avatar,
        nome,
        referencia
    );
}