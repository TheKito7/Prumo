// =============================================
// PRUMOGO! - FOURBYTE
// API de equipe vinculada à estrutura
// =============================================

import {
    requisicao
} from './api.js';

// =============================================
// ROTA BASE
// =============================================

const base = (ambiente, estrutura) =>

    `/ambientes/${encodeURIComponent(ambiente)}` +

    `/estruturas/${encodeURIComponent(estrutura)}` +

    '/equipe';

// =============================================
// LISTAR
// =============================================

export const listarEquipeEstrutura = (

    ambiente,

    estrutura

) => requisicao(

    base(ambiente, estrutura)

);

// =============================================
// CONCEDER OU ATUALIZAR ACESSO
// =============================================

export const vincularEquipeEstrutura = (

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
// REVOGAR ACESSO
// =============================================

export const revogarEquipeEstrutura = (

    ambiente,

    estrutura,

    idAcesso,

    body

) => requisicao(

    base(ambiente, estrutura) +

    '/' +

    encodeURIComponent(idAcesso) +

    '/revogar',

    {

        method: 'POST',

        body

    }

);