// =============================================
// PRUMOGO! - FOURBYTE
// Comunicação com a API de modelos
// =============================================

import { requisicao } from './api.js';

function base(idAmbiente) {

    return `/ambientes/${encodeURIComponent(idAmbiente)}/modelos`;

}

export function listarModelos(idAmbiente) {

    return requisicao(base(idAmbiente));

}

export function listarCatalogosModelos(idAmbiente) {

    return requisicao(
        `${base(idAmbiente)}/catalogos`
    );

}

export function obterModelo(
    idAmbiente,
    idModelo,
    idVersao = null
) {

    const query = idVersao

        ? `?idVersao=${encodeURIComponent(idVersao)}`

        : '';

    return requisicao(

        `${base(idAmbiente)}/${idModelo}${query}`

    );

}

export function salvarModelo(idAmbiente, idModelo, dados) {

    return requisicao(

        idModelo

            ? `${base(idAmbiente)}/${idModelo}`

            : base(idAmbiente),

        {

            method: idModelo ? 'PUT' : 'POST',

            body: dados

        }

    );

}

export function publicarModelo(
    idAmbiente,
    idModelo,
    idVersaoModelo,
    versao
) {

    return requisicao(

        `${base(idAmbiente)}/${idModelo}/publicar`,

        {

            method: 'POST',

            body: {

                idVersaoModelo,

                versao

            }

        }

    );

}