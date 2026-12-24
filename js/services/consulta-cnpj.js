import { requisicao } from './api.js';

export function normalizarCnpj(valor) {
    return String(valor ?? '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
}

export function validarCnpj(valor) {

    const cnpj = normalizarCnpj(valor);

    if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) {
        return false;
    }

    if (/^(\d)\1{13}$/.test(cnpj)) {
        return false;
    }

    function calcularDigito(base, pesos) {

        const soma = [...base].reduce(
            (total, caractere, indice) => {
                return total +
                    (caractere.charCodeAt(0) - 48) *
                    pesos[indice];
            },
            0
        );

        const resto = soma % 11;

        return resto < 2 ? 0 : 11 - resto;
    }

    const base = cnpj.slice(0, 12);

    const primeiro = calcularDigito(
        base,
        [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    );

    const segundo = calcularDigito(
        base + primeiro,
        [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    );

    return cnpj.slice(12) ===
        `${primeiro}${segundo}`;
}

export async function consultarCnpj(valor) {

    const cnpj = normalizarCnpj(valor);

    if (!validarCnpj(cnpj)) {
        throw new Error('Informe um CNPJ válido.');
    }

    return await requisicao(
        `/consultas/cnpj/${cnpj}`,
        {
            method: 'GET',
            autenticado: false
        }
    );
}