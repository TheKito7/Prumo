
// =============================================
// PRUMOGO! - FOURBYTE
// Serviço de comunicação com a API
// =============================================

import { CONFIG } from '../core/config.js';

const KEY = 'prumogo.auth';

// =============================================
// ENCERRAR SESSÃO
// =============================================

export function encerrarSessao() {

    sessionStorage.removeItem(KEY);

    sessionStorage.removeItem('prumogo.demo');

    sessionStorage.removeItem('prumogo.environment');

}

// =============================================
// OBTER SESSÃO
// =============================================

export function obterSessao() {

    try {

        const sessao = JSON.parse(
            sessionStorage.getItem(KEY) || 'null'
        );

        if (
            typeof sessao?.accessToken === 'string' &&
            sessao.accessToken &&
            Date.parse(sessao.expiraEm) > Date.now()
        ) {
            return sessao;
        }

    } catch {

        // Sessão inválida

    }

    encerrarSessao();

    return null;

}

// =============================================
// REQUISIÇÕES HTTP
// =============================================

export async function requisicao(
    caminho,
    {
        method = 'GET',
        body,
        autenticado = true
    } = {}
) {

    const headers = {
        Accept: 'application/json'
    };

    if (body !== undefined) {

        headers['Content-Type'] = 'application/json';

    }

    // Adicionar token JWT

    if (autenticado) {

        const sessao = obterSessao();

        if (!sessao) {

            throw new Error(
                'Sessão expirada. Entre novamente.'
            );

        }

        headers.Authorization =
            `Bearer ${sessao.accessToken}`;

    }

    let resposta;

    try {

        resposta = await fetch(
            CONFIG.apiBase + caminho,
            {
                method,

                headers,

                body: body === undefined
                    ? undefined
                    : JSON.stringify(body),

                cache: 'no-store',

                credentials: 'omit'
            }
        );

    } catch {

        throw new Error(
            'Não foi possível acessar a API. ' +
            'Confira o Visual Studio, HTTPS e CORS.'
        );

    }

    const dados = await resposta.json()
        .catch(() => null);

    // Tratamento de erros

    if (!resposta.ok) {

        if (
            autenticado &&
            resposta.status === 401
        ) {

            encerrarSessao();

        }

        const validacao = Object.values(
            dados?.errors || {}
        ).flat().join(' ');

        const mensagem = resposta.status === 429
            ? 'Muitas tentativas. Tente novamente em instantes.'
            : (
                dados?.mensagem ||
                validacao ||
                `Erro HTTP ${resposta.status}.`
            );

        throw new Error(mensagem);

    }

    return dados;

}

// =============================================
// LOGIN REAL
// =============================================

export async function login(email, senha) {

    encerrarSessao();

    const dados = await requisicao(
        '/auth/login',
        {
            method: 'POST',

            body: {
                email: email.trim(),
                senha
            },

            autenticado: false
        }
    );

    // Validar resposta da API

    if (
        typeof dados?.accessToken !== 'string' ||
        !dados.accessToken ||
        !(Date.parse(dados.expiraEm) > Date.now()) ||
        !dados.usuario?.idUsuario
    ) {

        throw new Error(
            'Resposta de autenticação inválida.'
        );

    }

    // Armazenar sessão temporária

    sessionStorage.setItem(
        KEY,
        JSON.stringify({
            accessToken: dados.accessToken,
            expiraEm: dados.expiraEm
        })
    );

    try {

        return await usuarioAtual();

    } catch (erro) {

        encerrarSessao();

        throw erro;

    }

}

// =============================================
// OBTER USUÁRIO AUTENTICADO
// =============================================

export function usuarioAtual() {

    return requisicao('/usuarios/me');

}

// =============================================
// CADASTRO REAL DE USUÁRIOS
// =============================================

export async function cadastrarUsuario(usuario) {

  return await requisicao(
      '/auth/cadastro',
      {
          method: 'POST',

          autenticado: false,

          body: {
              nome: usuario.nome.trim(),

              email: usuario.email
                  .trim()
                  .toLowerCase(),

              senha: usuario.senha,

              confirmarSenha:
                  usuario.confirmarSenha,

              cpf: usuario.cpf || null,

              telefone: usuario.telefone || null
          }
      }
  );

}
