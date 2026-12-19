
// =============================================
// PRUMOGO! - FOURBYTE
// Serviço de evidências técnicas
// =============================================

import { CONFIG } from '../core/config.js';

import {
    requisicao,
    obterSessao,
    encerrarSessao
} from './api.js';

export const LIMITE_ANEXO = 20 * 1024 * 1024;

function rota(idAmbiente) {
    return `/ambientes/${idAmbiente}/anexos`;
}

// REQUISIÇÃO AUTENTICADA DE ARQUIVOS

async function requisicaoArquivo(
    caminho,
    { method = 'GET', body } = {}
) {
    const sessao = obterSessao();

    if (!sessao) {
        const erro = new Error(
            'Sessão expirada. Entre novamente.'
        );

        erro.status = 401;
        throw erro;
    }

    let resposta;

    try {
        resposta = await fetch(
            CONFIG.apiBase + caminho,
            {
                method,
                headers: {
                    Authorization:
                        `Bearer ${sessao.accessToken}`
                },
                body,
                cache: 'no-store',
                credentials: 'omit'
            }
        );
    } catch {
        throw new Error(
            'Não foi possível acessar o servidor.'
        );
    }

    if (!resposta.ok) {

        if (resposta.status === 401) {
            encerrarSessao();
        }

        const dados = await resposta.json()
            .catch(() => null);

        const validacao = Object.values(
            dados?.errors || {}
        ).flat().join(' ');

        const erro = new Error(
            dados?.mensagem ||
            validacao ||
            `Erro HTTP ${resposta.status}.`
        );

        erro.status = resposta.status;

        throw erro;
    }

    return resposta;
}

// LISTAR ANEXOS

export function listarAnexos(
    idAmbiente,
    idInspecao,
    filtros = {}
) {
    const parametros = new URLSearchParams({
        idInspecao
    });

    Object.entries(filtros).forEach(([chave, valor]) => {
        if (valor !== null && valor !== undefined && valor !== '') {
            parametros.set(chave, valor);
        }
    });

    return requisicao(
        `${rota(idAmbiente)}?${parametros}`
    );
}

// OBTER METADADOS

export function obterAnexo(idAmbiente, idAnexo) {
    return requisicao(
        `${rota(idAmbiente)}/${idAnexo}`
    );
}

// ENVIAR ARQUIVO

export async function enviarAnexo(
    idAmbiente,
    arquivo,
    dados
) {
    if (!(arquivo instanceof File) || arquivo.size === 0) {
        throw new Error('Selecione um arquivo válido.');
    }

    if (arquivo.size > LIMITE_ANEXO) {
        throw new Error(
            'O arquivo excede o limite de 20 MB.'
        );
    }

    const formData = new FormData();

    formData.append('arquivo', arquivo);

    Object.entries(dados).forEach(([chave, valor]) => {
        if (valor !== null && valor !== undefined && valor !== '') {
            formData.append(chave, String(valor));
        }
    });

    const resposta = await requisicaoArquivo(
        rota(idAmbiente),
        {
            method: 'POST',
            body: formData
        }
    );

    return resposta.json();
}

// OBTER CONTEÚDO DO ARQUIVO

export async function obterArquivoAnexo(
    idAmbiente,
    idAnexo
) {
    const resposta = await requisicaoArquivo(
        `${rota(idAmbiente)}/${idAnexo}/arquivo`
    );

    return resposta.blob();
}

// DOWNLOAD

export async function baixarAnexo(
    idAmbiente,
    anexo
) {
    const blob = await obterArquivoAnexo(
        idAmbiente,
        anexo.idAnexo
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = anexo.nomeArquivo || 'evidencia';

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 30000);
}
