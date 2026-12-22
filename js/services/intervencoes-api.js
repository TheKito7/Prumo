// =============================================
// PRUMOGO! - FOURBYTE
// API de intervenções do prontuário técnico
// =============================================

import {
    requisicao
} from './api.js';

// =============================================
// ROTAS
// =============================================

const base = (ambiente, estrutura) =>

    `/ambientes/${encodeURIComponent(ambiente)}` +
    `/estruturas/${encodeURIComponent(estrutura)}` +
    '/intervencoes';

const rota = (
    ambiente,
    estrutura,
    intervencao,
    sufixo = ''
) =>

    base(ambiente, estrutura) +
    '/' +
    encodeURIComponent(intervencao) +
    sufixo;

// =============================================
// LISTAR INTERVENÇÕES
// =============================================

export const listarIntervencoes = (
    ambiente,
    estrutura
) => requisicao(
    base(ambiente, estrutura)
);

// =============================================
// CONSULTAR CATÁLOGOS
// =============================================

export const catalogosIntervencao = (
    ambiente,
    estrutura
) => requisicao(
    base(ambiente, estrutura) + '/catalogos'
);

// =============================================
// CONSULTAR INTERVENÇÃO
// =============================================

export const obterIntervencao = (
    ambiente,
    estrutura,
    intervencao
) => requisicao(
    rota(ambiente, estrutura, intervencao)
);

// =============================================
// CADASTRAR INTERVENÇÃO
// =============================================

export const criarIntervencao = (
    ambiente,
    estrutura,
    body
) => requisicao(

    base(ambiente, estrutura),

    {
        method: 'POST',
        body
    }

);

// =============================================
// EDITAR PLANEJAMENTO
// =============================================

export const editarIntervencao = (
    ambiente,
    estrutura,
    intervencao,
    body
) => requisicao(

    rota(ambiente, estrutura, intervencao),

    {
        method: 'PUT',
        body
    }

);

// =============================================
// ALTERAR STATUS
// =============================================

export const mudarStatusIntervencao = (
    ambiente,
    estrutura,
    intervencao,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        intervencao,
        '/status'
    ),

    {
        method: 'POST',
        body
    }

);

// =============================================
// REGISTRAR ACOMPANHAMENTO
// =============================================

export const registrarIntervencao = (
    ambiente,
    estrutura,
    intervencao,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        intervencao,
        '/registros'
    ),

    {
        method: 'POST',
        body
    }

);

// =============================================
// VERIFICAR EFICÁCIA
// =============================================

export const verificarIntervencao = (
    ambiente,
    estrutura,
    intervencao,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        intervencao,
        '/verificacoes'
    ),

    {
        method: 'POST',
        body
    }

);