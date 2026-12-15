
// =============================================
// PRUMOGO! - FOURBYTE
// Serviço central de comunicação com a API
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

    sessionStorage.removeItem('prumogo.ambienteAtivo');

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

    if (autenticado) {

        const sessao = obterSessao();

        if (!sessao) {

            const erro = new Error(
                'Sessão expirada. Entre novamente.'
            );

            erro.status = 401;

            throw erro;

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

            'Confira se o backend está executando.'

        );

    }

    const dados = await resposta.json()
        .catch(() => null);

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

        const mensagem =

            resposta.status === 429

                ? 'Muitas tentativas. Tente novamente em instantes.'

                : (

                    dados?.mensagem ||

                    validacao ||

                    `Erro HTTP ${resposta.status}.`

                );

        const erro = new Error(mensagem);

        erro.status = resposta.status;

        throw erro;

    }

    return dados;

}

// =============================================
// LOGIN
// =============================================

export async function login(email, senha) {

    encerrarSessao();

    const dados = await requisicao(

        '/auth/login',

        {

            method: 'POST',

            autenticado: false,

            body: {

                email: email.trim(),

                senha

            }

        }

    );

    if (

        !dados?.accessToken ||

        !(Date.parse(dados.expiraEm) > Date.now()) ||

        !dados.usuario?.idUsuario

    ) {

        throw new Error(
            'Resposta de autenticação inválida.'
        );

    }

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
// CADASTRO REAL
// =============================================

export async function cadastrarUsuario(usuario) {

    return requisicao('/auth/cadastro', {

        method: 'POST',

        autenticado: false,

        body: {

            nome: usuario.nome.trim(),

            email: usuario.email
                .trim()
                .toLowerCase(),

            cpf: usuario.cpf,

            telefone: usuario.telefone,

            senha: usuario.senha,

            confirmarSenha:
                usuario.confirmarSenha,

            tipoConta: usuario.tipoConta,

            nomeAmbiente:
                usuario.nomeAmbiente || null,

            idProfissao:
                usuario.idProfissao || null,

            idConselho:
                usuario.idConselho || null,

            numeroRegistro:
                usuario.numeroRegistro || null,

            regional:
                usuario.regional || null,

            ufRegistro:
                usuario.ufRegistro || null,

            rnp:
                usuario.rnp || null,

            declaracaoProfissional:
                usuario.declaracaoProfissional === true,

            razaoSocial:
                usuario.razaoSocial || null,

            nomeFantasia:
                usuario.nomeFantasia || null,

            cnpj:
                usuario.cnpj || null,

            telefoneEmpresa:
                usuario.telefoneEmpresa || null

        }

    });

}

// =============================================
// USUÁRIO AUTENTICADO
// =============================================

export function usuarioAtual() {

    return requisicao('/usuarios/me');

}

// =============================================
// AMBIENTES DO USUÁRIO
// =============================================

export function listarMeusAmbientes() {

    return requisicao('/ambientes/me');

}

// =============================================
// CATÁLOGOS PROFISSIONAIS
// =============================================

export function listarProfissoes() {

    return requisicao('/profissoes', {

        autenticado: false

    });

}

export function listarConselhos() {

    return requisicao('/conselhos', {

        autenticado: false

    });

}

// =============================================
// MÓDULO MEU PERFIL
// =============================================

// CONSULTAR PERFIL PESSOAL

export async function obterMeuPerfil() {

    return requisicao(
        '/usuarios/me/perfil'
    );

}

// ATUALIZAR DADOS PESSOAIS

export async function atualizarMeuPerfil(dados) {

    return requisicao(

        '/usuarios/me',

        {

            method: 'PUT',

            body: dados

        }

    );

}

// CONSULTAR PERFIL PROFISSIONAL

export async function obterMeuPerfilProfissional() {

    return requisicao(
        '/usuarios/me/profissional'
    );

}

// ATUALIZAR PERFIL PROFISSIONAL

export async function atualizarMeuPerfilProfissional(
    dados
) {

    return requisicao(

        '/usuarios/me/profissional',

        {

            method: 'PUT',

            body: dados

        }

    );

}

// ALTERAR SENHA

export async function alterarMinhaSenha(dados) {

    return requisicao(

        '/usuarios/me/senha',

        {

            method: 'PUT',

            body: dados

        }

    );

}

// =============================================
// GESTÃO DE AMBIENTES
// =============================================

export function listarAmbientesInativos() {

    return requisicao('/ambientes/inativos');

}

export function obterDetalhesAmbiente(id) {

    return requisicao(
        `/ambientes/${encodeURIComponent(id)}`
    );

}

export function criarAmbiente(dados) {

    return requisicao('/ambientes', {

        method: 'POST',

        body: dados

    });

}

export function atualizarAmbiente(id, dados) {

    return requisicao(

        `/ambientes/${encodeURIComponent(id)}`,

        {

            method: 'PUT',

            body: dados

        }

    );

}

// =============================================
// GESTÃO DE EMPRESAS
// =============================================

export function obterEmpresa(id) {

    return requisicao(
        `/ambientes/${encodeURIComponent(id)}/empresa`
    );

}

export function atualizarEmpresa(id, dados) {

    return requisicao(

        `/ambientes/${encodeURIComponent(id)}/empresa`,

        {

            method: 'PUT',

            body: dados

        }

    );

}

// =============================================
// DESATIVAR AMBIENTE
// =============================================

export function desativarAmbiente(id, versao) {

    return requisicao(

        `/ambientes/${encodeURIComponent(id)}/desativar`,

        {

            method: 'PATCH',

            body: { versao }

        }

    );

}

// =============================================
// REATIVAR AMBIENTE
// =============================================

export function reativarAmbiente(id, versao) {

    return requisicao(

        `/ambientes/${encodeURIComponent(id)}/reativar`,

        {

            method: 'PATCH',

            body: { versao }

        }

    );

}

// =============================================
// GESTÃO DE COLABORADORES
// =============================================

export function listarColaboradores(idAmbiente) {

    return requisicao(
        `/ambientes/${idAmbiente}/colaboradores`
    );

}

export function obterColaborador(
    idAmbiente,
    idUsuario
) {

    return requisicao(
        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}`
    );

}

// =============================================
// CATÁLOGO DE PERFIS DE ACESSO
// =============================================

export function listarPerfisAcesso(idAmbiente) {

    return requisicao(
        `/ambientes/${idAmbiente}/perfis-acesso`
    );

}

// =============================================
// GESTÃO DE CONVITES
// =============================================

// LISTAR CONVITES

export function listarConvites(idAmbiente) {

    return requisicao(
        `/ambientes/${idAmbiente}/convites`
    );

}

// CONSULTAR CONVITE

export function obterConvite(
    idAmbiente,
    idConvite
) {

    return requisicao(
        `/ambientes/${idAmbiente}/convites/${idConvite}`
    );

}

// CRIAR CONVITE

export function criarConvite(
    idAmbiente,
    dados
) {

    return requisicao(

        `/ambientes/${idAmbiente}/convites`,

        {

            method: 'POST',

            body: dados

        }

    );

}

// CANCELAR CONVITE

export function cancelarConvite(
    idAmbiente,
    idConvite
) {

    return requisicao(

        `/ambientes/${idAmbiente}/convites/${idConvite}/cancelar`,

        {

            method: 'PATCH'

        }

    );

}

// =============================================
// RECEBIMENTO DE CONVITES
// =============================================

// CONSULTAR CONVITE RECEBIDO

export function consultarConviteRecebido(token) {

    return requisicao(

        '/convites/consultar',

        {

            method: 'POST',

            body: { token }

        }

    );

}

// ACEITAR CONVITE

export function aceitarConvite(token) {

    return requisicao(

        '/convites/aceitar',

        {

            method: 'POST',

            body: { token }

        }

    );

}

// RECUSAR CONVITE

export function recusarConvite(token) {

    return requisicao(

        '/convites/recusar',

        {

            method: 'POST',

            body: { token }

        }

    );

}

// =============================================
// GERENCIAMENTO DE PERFIS
// =============================================

// LISTAR PERFIS DO COLABORADOR

export function listarPerfisColaborador(

    idAmbiente,

    idUsuario

) {

    return requisicao(
        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}/perfis`
    );

}

// ATRIBUIR NOVO PERFIL

export function atribuirPerfilColaborador(

    idAmbiente,

    idUsuario,

    idPerfilAcesso

) {

    return requisicao(

        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}/perfis`,

        {

            method: 'POST',

            body: {

                idPerfilAcesso:
                    Number(idPerfilAcesso)

            }

        }

    );

}

// REMOVER PERFIL

export function removerPerfilColaborador(

    idAmbiente,

    idUsuario,

    idPerfil,

    versao

) {

    return requisicao(

        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}/perfis/${idPerfil}/remover`,

        {

            method: 'PATCH',

            body: {

                versao: Number(versao)

            }

        }

    );

}

// =============================================
// GERENCIAMENTO DE VÍNCULOS
// =============================================

// CONSULTAR VÍNCULO

export function obterVinculo(

    idAmbiente,

    idMembro

) {

    return requisicao(
        `/ambientes/${idAmbiente}/vinculos/${idMembro}`
    );

}

// ATUALIZAR CARGO E SETOR

export function atualizarVinculo(

    idAmbiente,

    idMembro,

    dados

) {

    return requisicao(

        `/ambientes/${idAmbiente}/vinculos/${idMembro}`,

        {

            method: 'PUT',

            body: {

                cargo:
                    dados.cargo?.trim() || null,

                setor:
                    dados.setor?.trim() || null,

                versao:
                    Number(dados.versao)

            }

        }

    );

}

// =============================================
// STATUS DOS COLABORADORES
// =============================================

// DESATIVAR COLABORADOR

export function desativarColaborador(

    idAmbiente,

    idUsuario,

    vinculos

) {

    return requisicao(

        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}/desativar`,

        {

            method: 'PATCH',

            body: {

                vinculos: vinculos.map(v => ({

                    idMembro: v.idMembro,

                    versao: Number(v.versao)

                }))

            }

        }

    );

}

// REATIVAR COLABORADOR

export function reativarColaborador(

    idAmbiente,

    idUsuario,

    vinculos

) {

    return requisicao(

        `/ambientes/${idAmbiente}/colaboradores/${idUsuario}/reativar`,

        {

            method: 'PATCH',

            body: {

                vinculos: vinculos.map(v => ({

                    idMembro: v.idMembro,

                    versao: Number(v.versao)

                }))

            }

        }

    );

}
