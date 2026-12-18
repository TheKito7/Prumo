// =============================================
// PRUMOGO! - FOURBYTE
// Serviço de gerenciamento de clientes
// =============================================

import { requisicao } from './api.js';

function rota(idAmbiente) {

    return `/ambientes/${encodeURIComponent(idAmbiente)}/clientes`;

}

export function listarClientes(idAmbiente) {

    return requisicao(
        rota(idAmbiente)
    );

}

export function obterCliente(idAmbiente, idCliente) {

    return requisicao(
        `${rota(idAmbiente)}/${encodeURIComponent(idCliente)}`
    );

}

export function criarCliente(idAmbiente, dados) {

    return requisicao(
        rota(idAmbiente),
        {
            method: 'POST',
            body: dados
        }
    );

}

export function atualizarCliente(
    idAmbiente,
    idCliente,
    dados
) {

    return requisicao(
        `${rota(idAmbiente)}/${encodeURIComponent(idCliente)}`,
        {
            method: 'PUT',
            body: dados
        }
    );

}

export function alterarStatusCliente(
    idAmbiente,
    idCliente,
    status,
    versao
) {

    return requisicao(
        `${rota(idAmbiente)}/${encodeURIComponent(idCliente)}/status`,
        {
            method: 'PUT',
            body: {
                status,
                versao
            }
        }
    );

}