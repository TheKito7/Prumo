
// =============================================
// PRUMOGO! - FOURBYTE
// Serviço de ocorrências técnicas
// =============================================

import { requisicao } from './api.js';

function rota(idAmbiente) {
    return `/ambientes/${idAmbiente}/ocorrencias`;
}

// CATÁLOGOS

export function listarCatalogosOcorrencias(idAmbiente) {
    return requisicao(`${rota(idAmbiente)}/catalogos`);
}

// LISTAGEM

export function listarOcorrencias(idAmbiente, filtros = {}) {

    const parametros = new URLSearchParams();

    Object.entries(filtros).forEach(([chave, valor]) => {
        if (valor !== null && valor !== undefined && valor !== '') {
            parametros.set(chave, valor);
        }
    });

    const query = parametros.toString();

    return requisicao(
        rota(idAmbiente) + (query ? `?${query}` : '')
    );
}

// DETALHES

export function obterOcorrencia(idAmbiente, idOcorrencia) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}`
    );
}

// CADASTRAR

export function criarOcorrencia(idAmbiente, dados) {
    return requisicao(rota(idAmbiente), {
        method: 'POST',
        body: dados
    });
}

// ATUALIZAR

export function atualizarOcorrencia(
    idAmbiente,
    idOcorrencia,
    dados
) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}`,
        {
            method: 'PUT',
            body: dados
        }
    );
}

// STATUS

export function alterarStatusOcorrencia(
    idAmbiente,
    idOcorrencia,
    dados
) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}/status`,
        {
            method: 'PATCH',
            body: dados
        }
    );
}

// REGISTROS EVOLUTIVOS

export function listarRegistrosOcorrencia(
    idAmbiente,
    idOcorrencia
) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}/registros`
    );
}

export function criarRegistroOcorrencia(
    idAmbiente,
    idOcorrencia,
    dados
) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}/registros`,
        {
            method: 'POST',
            body: dados
        }
    );
}

// HISTÓRICO

export function listarHistoricoOcorrencia(
    idAmbiente,
    idOcorrencia
) {
    return requisicao(
        `${rota(idAmbiente)}/${idOcorrencia}/historico`
    );
}

// INSPEÇÕES DISPONÍVEIS

export function listarInspecoesOcorrencias(idAmbiente) {
    return requisicao(
        `/ambientes/${idAmbiente}/inspecoes`
    );
}
