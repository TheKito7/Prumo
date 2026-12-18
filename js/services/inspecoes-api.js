// =============================================
// PRUMOGO! - FOURBYTE
// API de inspeções
// =============================================

import { requisicao } from './api.js';

function base(idAmbiente) {

    return `/ambientes/${encodeURIComponent(idAmbiente)}/inspecoes`;

}

export function listarInspecoes(idAmbiente) {

    return requisicao(base(idAmbiente));

}

export function listarCatalogosInspecoes(idAmbiente) {

    return requisicao(

        `${base(idAmbiente)}/catalogos`

    );

}

export function obterInspecao(idAmbiente, idInspecao) {

    return requisicao(

        `${base(idAmbiente)}/${idInspecao}`

    );

}

export function criarInspecao(idAmbiente, dados) {

    return requisicao(base(idAmbiente), {

        method: 'POST',

        body: dados

    });

}

export function atualizarInspecao(
    idAmbiente,
    idInspecao,
    dados
) {

    return requisicao(

        `${base(idAmbiente)}/${idInspecao}`,

        {

            method: 'PUT',

            body: dados

        }

    );

}

export function salvarResposta(

    idAmbiente,

    idInspecao,

    idPergunta,

    dados

) {

    return requisicao(

        `${base(idAmbiente)}/${idInspecao}/respostas/${idPergunta}`,

        {

            method: 'PUT',

            body: dados

        }

    );

}

export function alterarStatusInspecao(

    idAmbiente,

    idInspecao,

    status,

    motivo,

    versao

) {

    return requisicao(

        `${base(idAmbiente)}/${idInspecao}/status`,

        {

            method: 'PUT',

            body: {

                status,

                motivo,

                versao

            }

        }

    );

}