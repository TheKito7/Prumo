// =============================================
// PRUMOGO! - FOURBYTE
// API de acessos às estruturas
// =============================================

import { requisicao } from './api.js';

// =============================================
// ROTA BASE
// =============================================

function rota(idAmbiente, idEstrutura) {

    return `/ambientes/${encodeURIComponent(idAmbiente)}` +
        `/estruturas/${encodeURIComponent(idEstrutura)}` +
        `/equipe`;
}

// =============================================
// LISTAR ACESSOS
// =============================================

export function listarAcessosEstrutura(
    idAmbiente,
    idEstrutura
) {

    return requisicao(
        rota(idAmbiente, idEstrutura)
    );
}

// =============================================
// CONCEDER OU ATUALIZAR ACESSO
// =============================================

export function concederAcessoEstrutura(
    idAmbiente,
    idEstrutura,
    body
) {

    return requisicao(
        rota(idAmbiente, idEstrutura),
        {
            method: 'POST',
            body
        }
    );
}

// =============================================
// REVOGAR ACESSO
// =============================================

export function revogarAcessoEstrutura(
    idAmbiente,
    idEstrutura,
    idAcesso,
    body
) {

    return requisicao(
        `${rota(idAmbiente, idEstrutura)}/${encodeURIComponent(idAcesso)}/revogar`,
        {
            method: 'POST',
            body
        }
    );
}