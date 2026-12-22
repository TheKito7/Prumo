// =============================================
// PRUMOGO! - FOURBYTE
// PRUMOREPORT
// Serviço de comunicação com a API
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

    '/relatorios';

const rota = (
    ambiente,
    estrutura,
    relatorio,
    sufixo = ''
) =>

    base(ambiente, estrutura) +

    '/' +

    encodeURIComponent(relatorio) +

    sufixo;

// =============================================
// LISTAR RELATÓRIOS
// =============================================

export const listarRelatorios = (
    ambiente,
    estrutura
) => requisicao(
    base(ambiente, estrutura)
);

// =============================================
// CONSULTAR CATÁLOGOS
// =============================================

export const catalogosRelatorios = (
    ambiente,
    estrutura
) => requisicao(

    base(ambiente, estrutura) +
    '/catalogos'

);

// =============================================
// CRIAR RELATÓRIO
// =============================================

export const criarRelatorio = (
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
// OBTER DETALHES
// =============================================

export const obterRelatorio = (
    ambiente,
    estrutura,
    relatorio
) => requisicao(

    rota(ambiente, estrutura, relatorio)

);

// =============================================
// EDITAR RELATÓRIO
// =============================================

export const atualizarRelatorio = (
    ambiente,
    estrutura,
    relatorio,
    body
) => requisicao(

    rota(ambiente, estrutura, relatorio),

    {
        method: 'PUT',
        body
    }

);

// =============================================
// EDITAR SEÇÃO
// =============================================

export const atualizarSecaoRelatorio = (
    ambiente,
    estrutura,
    relatorio,
    secao,
    body
) => requisicao(

    rota(

        ambiente,

        estrutura,

        relatorio,

        `/secoes/${encodeURIComponent(secao)}`

    ),

    {
        method: 'PUT',
        body
    }

);

// =============================================
// ALTERAR STATUS
// =============================================

export const alterarStatusRelatorio = (
    ambiente,
    estrutura,
    relatorio,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        relatorio,
        '/status'
    ),

    {
        method: 'POST',
        body
    }

);

// =============================================
// CONSULTAR DADOS DA REVISÃO
// =============================================

export const catalogosRevisao = (
    ambiente,
    estrutura,
    relatorio
) => requisicao(

    rota(
        ambiente,
        estrutura,
        relatorio,
        '/revisao'
    )

);

// =============================================
// VINCULAR RESPONSÁVEL
// =============================================

export const vincularResponsavelRelatorio = (
    ambiente,
    estrutura,
    relatorio,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        relatorio,
        '/responsaveis'
    ),

    {
        method: 'POST',
        body
    }

);

// =============================================
// REGISTRAR APROVAÇÃO
// =============================================

export const aprovarRelatorio = (
    ambiente,
    estrutura,
    relatorio,
    body
) => requisicao(

    rota(
        ambiente,
        estrutura,
        relatorio,
        '/aprovacoes'
    ),

    {
        method: 'POST',
        body
    }

);

// =============================================
// HISTÓRICO DE APROVAÇÕES
// =============================================

export const listarAprovacoesRelatorio = (
    ambiente,
    estrutura,
    relatorio
) => requisicao(

    rota(
        ambiente,
        estrutura,
        relatorio,
        '/aprovacoes'
    )

);