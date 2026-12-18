// =============================================
// PRUMOGO! - FOURBYTE
// API do patrimônio técnico
// =============================================

import { requisicao } from './api.js';

function base(idAmbiente) {

    return `/ambientes/${encodeURIComponent(idAmbiente)}/estruturas`;

}

export function listarEstruturas(idAmbiente) {

    return requisicao(base(idAmbiente));

}

export function listarCatalogosEstruturas(idAmbiente) {

    return requisicao(`${base(idAmbiente)}/catalogos`);

}

export function salvarEstrutura(idAmbiente, idEstrutura, dados) {

    return requisicao(

        idEstrutura
            ? `${base(idAmbiente)}/${idEstrutura}`
            : base(idAmbiente),

        {
            method: idEstrutura ? 'PUT' : 'POST',
            body: dados
        }

    );

}

export function listarLocais(idAmbiente, idEstrutura) {

    return requisicao(
        `${base(idAmbiente)}/${idEstrutura}/locais`
    );

}

export function salvarLocal(
    idAmbiente,
    idEstrutura,
    idLocal,
    dados
) {

    const rota =
        `${base(idAmbiente)}/${idEstrutura}/locais`;

    return requisicao(

        idLocal ? `${rota}/${idLocal}` : rota,

        {
            method: idLocal ? 'PUT' : 'POST',
            body: dados
        }

    );

}

export function listarComponentes(idAmbiente, idEstrutura) {

    return requisicao(
        `${base(idAmbiente)}/${idEstrutura}/componentes`
    );

}

export function salvarComponente(
    idAmbiente,
    idEstrutura,
    idComponente,
    dados
) {

    const rota =
        `${base(idAmbiente)}/${idEstrutura}/componentes`;

    return requisicao(

        idComponente
            ? `${rota}/${idComponente}`
            : rota,

        {
            method: idComponente ? 'PUT' : 'POST',
            body: dados
        }

    );

}