// =============================================
// PRUMOGO! - FOURBYTE
// Controle da foto de perfil
// =============================================

import { CONFIG } from "../core/config.js";

import {
    obterSessao,
    encerrarSessao,
    obterMeuPerfil
} from "../services/api.js";

const LIMITE = 5 * 1024 * 1024;

const TAMANHO = 512;

const ROTA = "/usuarios/me/foto";

const MIME = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

// =============================================
// COMUNICAÇÃO COM A API
// =============================================

async function requisicaoFoto(
    method,
    { body, versao, signal } = {}
) {

    if (CONFIG.modo === "demo") {
        throw new Error(
            "O envio de foto requer a API real."
        );
    }

    const sessao = obterSessao();

    if (!sessao) {

        const erro = new Error(
            "Sua sessão expirou. Entre novamente."
        );

        erro.status = 401;

        throw erro;
    }

    const url =
        CONFIG.apiBase.replace(/\/$/, "") +
        ROTA +
        (
            method === "DELETE"
                ? "?versao=" + encodeURIComponent(versao)
                : ""
        );

    let resposta;

    try {

        resposta = await fetch(url, {

            method,

            headers: {

                Authorization:
                    "Bearer " + sessao.accessToken,

                Accept:
                    method === "GET"
                        ? "image/*"
                        : "application/json"
            },

            body,
            signal,

            cache: "no-store",

            credentials: "omit"

        });

    } catch (erro) {

        if (erro.name === "AbortError")
            throw erro;

        throw new Error(
            "Não foi possível acessar a API."
        );
    }

    if (resposta.ok && method === "GET") {

        const imagem = await resposta.blob();

        if (
            MIME.includes(imagem.type) &&
            imagem.size > 0 &&
            imagem.size <= LIMITE
        ) {
            return imagem;
        }

        throw new Error(
            "A API não retornou uma foto válida."
        );
    }

    const dados = await resposta.json()
        .catch(() => null);

    if (resposta.ok && dados?.sucesso !== false) {
        return dados;
    }

    if (resposta.status === 401) {
        encerrarSessao();
    }

    const erros = Object.values(
        dados?.errors || {}
    ).flat().join(" ");

    const mensagem =
        resposta.status === 409
            ? "O perfil foi alterado. Recarregue os dados e tente novamente."
            : resposta.status === 413
                ? "A foto excede o limite permitido."
                : dados?.mensagem ||
                  dados?.detail ||
                  erros ||
                  "Não foi possível concluir a operação da foto.";

    const erro = new Error(mensagem);

    erro.status = resposta.status;

    throw erro;
}

// =============================================
// CONTROLE DA PÁGINA
// =============================================

export function criarControleFotoPerfil({

    obterPerfil,
    ocupado,
    executarOperacao,
    mostrarFeedback,
    atualizarPerfil,
    invalidarPerfil

}) {

    const $ = id => document.getElementById(id);

    const avatar = $("perfil-avatar");

    const editar = $("btn-editar-foto");

    const remover = $("btn-remover-foto");

    const dialog = $("perfil-foto-dialog");

    const form = $("form-foto");

    const arquivo = $("arquivo-foto");

    const ajustes = $("foto-ajustes");

    const canvas = $("foto-canvas");

    const zoom = $("foto-zoom");

    const horizontal = $("foto-x");

    const vertical = $("foto-y");

    const salvar = $("btn-salvar-foto");

    const feedback = $("foto-feedback");

    let imagemOriginal = null;

    let selecao = 0;

    let emEnvio = false;

    let chaveFoto = null;

    let urlFoto = null;

    let carregamento = null;

    // =========================================
    // MENSAGENS
    // =========================================

    function mensagem(texto = "") {

        feedback.textContent = texto;

        feedback.hidden = !texto;
    }

    // =========================================
    // RENDERIZAR FOTO
    // =========================================

    function renderizarImagem() {

        if (!urlFoto) return;

        const img =
            document.createElement("img");

        img.src = urlFoto;

        img.alt = "Foto de perfil";

        img.className = "perfil-avatar-imagem";

        avatar.replaceChildren(img);
    }

    function limparFotoAtual() {

        carregamento?.abort();

        carregamento = null;

        if (urlFoto) {
            URL.revokeObjectURL(urlFoto);
        }

        urlFoto = null;

        chaveFoto = null;
    }

    function renderizar(perfil) {

        const nome = String(
            perfil?.fotoPerfil || ""
        ).trim();

        const chave = nome
            ? String(perfil.idUsuario) + ":" + nome
            : null;

        editar.textContent = nome
            ? "Alterar foto"
            : "Adicionar foto";

        remover.hidden = !nome;

        avatar.title = "";

        if (!chave) {

            limparFotoAtual();

            return;
        }

        if (chaveFoto === chave && urlFoto) {

            renderizarImagem();

            return;
        }

        if (
            chaveFoto === chave &&
            carregamento
        ) {
            return;
        }

        limparFotoAtual();

        chaveFoto = chave;

        const controle = new AbortController();

        carregamento = controle;

        requisicaoFoto("GET", {

            signal: controle.signal

        }).then(blob => {

            if (
                chaveFoto !== chave ||
                controle.signal.aborted
            ) {
                return;
            }

            urlFoto = URL.createObjectURL(blob);

            renderizarImagem();

        }).catch(erro => {

            if (
                erro.name === "AbortError" ||
                chaveFoto !== chave
            ) {
                return;
            }

            avatar.title =
                "Foto não carregada. " + erro.message;

        }).finally(() => {

            if (carregamento === controle) {
                carregamento = null;
            }

        });
    }

    // =========================================
    // RESTAURAR EDITOR
    // =========================================

    function resetarEditor() {

        selecao++;

        imagemOriginal = null;

        arquivo.value = "";

        zoom.value = "1";

        horizontal.value = "50";

        vertical.value = "50";

        ajustes.hidden = true;

        salvar.disabled = true;

        mensagem();
    }

    // =========================================
    // RECORTE E PRÉ-VISUALIZAÇÃO
    // =========================================

    function desenhar() {

        if (!imagemOriginal) return;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            throw new Error(
                "Não foi possível preparar a imagem."
            );
        }

        const largura =
            imagemOriginal.naturalWidth;

        const altura =
            imagemOriginal.naturalHeight;

        const escala = Math.max(
            TAMANHO / largura,
            TAMANHO / altura
        ) * Number(zoom.value);

        const w = largura * escala;

        const h = altura * escala;

        const x =
            -(w - TAMANHO) *
            Number(horizontal.value) / 100;

        const y =
            -(h - TAMANHO) *
            Number(vertical.value) / 100;

        ctx.fillStyle = "#ffffff";

        ctx.fillRect(
            0,
            0,
            TAMANHO,
            TAMANHO
        );

        ctx.drawImage(
            imagemOriginal,
            x,
            y,
            w,
            h
        );
    }

    // =========================================
    // SELECIONAR ARQUIVO
    // =========================================

    arquivo.addEventListener("change", async () => {

        const selecionado = arquivo.files?.[0];

        const atual = ++selecao;

        imagemOriginal = null;

        salvar.disabled = true;

        ajustes.hidden = true;

        mensagem();

        if (!selecionado) return;

        const tipoValido =
            MIME.includes(selecionado.type) ||

            (
                !selecionado.type &&
                /\.(jpe?g|png|webp)$/i.test(
                    selecionado.name
                )
            );

        if (
            !tipoValido ||
            selecionado.size <= 0 ||
            selecionado.size > LIMITE
        ) {

            mensagem(
                "Selecione uma imagem JPG, PNG ou WebP de até 5 MB."
            );

            return;
        }

        const url = URL.createObjectURL(
            selecionado
        );

        const imagem = new Image();

        try {

            imagem.src = url;

            await imagem.decode();

            if (atual !== selecao) return;

            if (
                imagem.naturalWidth *
                imagem.naturalHeight > 16_000_000
            ) {
                throw new Error(
                    "A resolução da imagem excede o limite permitido."
                );
            }

            imagemOriginal = imagem;

            zoom.value = "1";

            horizontal.value = "50";

            vertical.value = "50";

            desenhar();

            ajustes.hidden = false;

            salvar.disabled = false;

        } catch (erro) {

            if (atual === selecao) {

                mensagem(
                    erro.message ||
                    "Não foi possível abrir a imagem."
                );
            }

        } finally {

            URL.revokeObjectURL(url);

        }
    });

    for (const controle of [
        zoom,
        horizontal,
        vertical
    ]) {

        controle.addEventListener(
            "input",
            desenhar
        );
    }

    // =========================================
    // COMPRIMIR IMAGEM
    // =========================================

    function obterRecorte() {

        return new Promise((resolve, reject) => {

            canvas.toBlob(blob => {

                if (!blob) {

                    reject(new Error(
                        "Não foi possível gerar a foto."
                    ));

                    return;
                }

                resolve(blob);

            }, "image/jpeg", 0.9);

        });
    }

    // =========================================
    // SINCRONIZAR CONTROLE DE VERSÃO
    // =========================================

    async function sincronizar(
        resposta,
        removendo = false
    ) {

        let novo =
            resposta?.perfil ?? resposta;

        if (
            !Number.isInteger(novo?.versao) ||

            (
                !removendo &&
                typeof novo?.fotoPerfil !== "string"
            )
        ) {

            try {

                novo = await obterMeuPerfil();

            } catch {

                invalidarPerfil();

                if (dialog.open) {
                    dialog.close();
                }

                throw new Error(
                    "A alteração foi enviada, mas o perfil não pôde ser " +
                    "sincronizado. Recarregue antes de continuar."
                );
            }
        }

        if (!Number.isInteger(novo?.versao)) {

            invalidarPerfil();

            if (dialog.open) {
                dialog.close();
            }

            throw new Error(
                "Recarregue o perfil para atualizar sua versão."
            );
        }

        atualizarPerfil({

            fotoPerfil:
                removendo
                    ? null
                    : novo.fotoPerfil,

            versao: novo.versao

        });
    }

    // =========================================
    // ABRIR EDITOR
    // =========================================

    editar.addEventListener("click", () => {

        if (ocupado() || !obterPerfil())
            return;

        resetarEditor();

        dialog.showModal();

    });

    function fechar() {

        if (!emEnvio) {
            dialog.close();
        }
    }

    $("btn-fechar-foto").addEventListener(
        "click",
        fechar
    );

    $("btn-cancelar-foto").addEventListener(
        "click",
        fechar
    );

    dialog.addEventListener(
        "close",
        resetarEditor
    );

    dialog.addEventListener("cancel", evento => {

        if (emEnvio) {
            evento.preventDefault();
        }

    });

    // =========================================
    // SALVAR FOTO
    // =========================================

    form.addEventListener("submit", async evento => {

        evento.preventDefault();

        const perfil = obterPerfil();

        if (
            !perfil ||
            ocupado() ||
            emEnvio ||
            !imagemOriginal
        ) {
            return;
        }

        mensagem();

        emEnvio = true;

        try {

            await executarOperacao(form, async () => {

                try {

                    const recorte =
                        await obterRecorte();

                    const dados = new FormData();

                    dados.append(
                        "Foto",
                        recorte,
                        "perfil.jpg"
                    );

                    dados.append(
                        "Versao",
                        String(perfil.versao)
                    );

                    const resposta =
                        await requisicaoFoto(
                            "PUT",
                            { body: dados }
                        );

                    await sincronizar(resposta);

                    dialog.close();

                    mostrarFeedback(

                        resposta?.mensagem ||
                        "Foto de perfil atualizada.",

                        "success"
                    );

                } catch (erro) {

                    mensagem(
                        erro.message ||
                        "Erro ao salvar foto."
                    );

                    throw erro;
                }

            });

        } finally {

            emEnvio = false;

        }

    });

    // =========================================
    // REMOVER FOTO
    // =========================================

    remover.addEventListener("click", async () => {

        const perfil = obterPerfil();

        if (
            !perfil?.fotoPerfil ||
            ocupado() ||
            emEnvio
        ) {
            return;
        }

        if (!window.confirm(
            "Deseja remover sua foto de perfil?"
        )) {
            return;
        }

        await executarOperacao(form, async () => {

            const resposta =
                await requisicaoFoto("DELETE", {

                    versao: perfil.versao

                });

            await sincronizar(
                resposta,
                true
            );

            mostrarFeedback(

                resposta?.mensagem ||
                "Foto de perfil removida.",

                "success"
            );

        });

    });

    return { renderizar };

}