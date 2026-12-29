// =============================================
// PRUMOGO! - FOURBYTE
// Gerenciamento da página Meu Perfil
// =============================================

import {
    obterMeuPerfil,
    atualizarMeuPerfil,
    obterMeuPerfilProfissional,
    atualizarMeuPerfilProfissional,
    alterarMinhaSenha
} from "../services/api.js";

import {
    criarControleFotoPerfil
} from "./perfil-foto.js";

// =============================================
// ESTADO DA PÁGINA
// =============================================

let perfilPessoal = null;

let perfilProfissional = null;

let operacaoEmAndamento = false;

let controleFoto = null;

const $ = id => document.getElementById(id);

// =============================================
// ESTADOS BRASILEIROS
// =============================================

const estados = {

    AC: "Acre",
    AL: "Alagoas",
    AP: "Amapá",
    AM: "Amazonas",
    BA: "Bahia",
    CE: "Ceará",
    DF: "Distrito Federal",
    ES: "Espírito Santo",
    GO: "Goiás",
    MA: "Maranhão",
    MT: "Mato Grosso",
    MS: "Mato Grosso do Sul",
    MG: "Minas Gerais",
    PA: "Pará",
    PB: "Paraíba",
    PR: "Paraná",
    PE: "Pernambuco",
    PI: "Piauí",
    RJ: "Rio de Janeiro",
    RN: "Rio Grande do Norte",
    RS: "Rio Grande do Sul",
    RO: "Rondônia",
    RR: "Roraima",
    SC: "Santa Catarina",
    SP: "São Paulo",
    SE: "Sergipe",
    TO: "Tocantins"

};

// =============================================
// INICIALIZAÇÃO
// =============================================

async function iniciar() {

    preencherEstados();

    // INICIALIZAR CONTROLE DA FOTO

    controleFoto = criarControleFotoPerfil({

        obterPerfil: () => perfilPessoal,

        ocupado: () => operacaoEmAndamento,

        executarOperacao,

        mostrarFeedback,

        atualizarPerfil: novo => {

            perfilPessoal = {

                ...perfilPessoal,

                fotoPerfil: novo.fotoPerfil,

                versao: novo.versao

            };

            atualizarBanner();

        },

        invalidarPerfil: () => {

            perfilPessoal = null;

            $("btn-recarregar").hidden = false;

        }

    });

    configurarEventos();

    $("ano-formacao").max =
        new Date().getFullYear();

    try {

        if (window.prumogoReady) {

            await window.prumogoReady;

        }

        await carregarPerfil();

    } catch (erro) {

        mostrarFeedback(
            obterMensagemErro(erro),
            "error"
        );

        $("perfil-loading").hidden = true;

        $("btn-recarregar").hidden = false;

    }
}

// =============================================
// CARREGAR PERFIL
// =============================================

async function carregarPerfil() {

    if (operacaoEmAndamento) return;

    operacaoEmAndamento = true;

    $("perfil-loading").hidden = false;

    $("perfil-conteudo").hidden = true;

    $("btn-recarregar").hidden = true;

    limparFeedback();

    try {

        perfilPessoal = await obterMeuPerfil();

        perfilProfissional = null;

        if (perfilPessoal.possuiPerfilProfissional) {

            perfilProfissional =
                await obterMeuPerfilProfissional();

        }

        preencherDadosPessoais();

        preencherDadosProfissionais();

        atualizarBanner();

        $("perfil-conteudo").hidden = false;

    } catch (erro) {

        mostrarFeedback(
            obterMensagemErro(erro),
            "error"
        );

        $("btn-recarregar").hidden = false;

    } finally {

        $("perfil-loading").hidden = true;

        operacaoEmAndamento = false;

    }
}

// =============================================
// PREENCHER DADOS PESSOAIS
// =============================================

function preencherDadosPessoais() {

    if (!perfilPessoal) return;

    $("nome").value =
        perfilPessoal.nome || "";

    $("telefone").value =
        formatarTelefone(
            perfilPessoal.telefone
        );

    $("email").value =
        perfilPessoal.email || "";

    $("cpf").value =
        perfilPessoal.cpfMascarado ||
        "Não informado";

    $("data-cadastro").value =
        formatarData(
            perfilPessoal.dataCriacao
        );

    $("status-conta").value =
        traduzirStatus(
            perfilPessoal.status
        );
}

// =============================================
// PREENCHER DADOS PROFISSIONAIS
// =============================================

function preencherDadosProfissionais() {

    const possuiPerfil =
        Boolean(perfilProfissional);

    $("sem-perfil-profissional").hidden =
        possuiPerfil;

    $("dados-profissionais").hidden =
        !possuiPerfil;

    if (!possuiPerfil) return;

    const perfil = perfilProfissional;

    $("profissao").value =
        perfil.profissao || "";

    $("instituicao").value =
        perfil.instituicaoFormacao || "";

    $("ano-formacao").value =
        perfil.anoFormacao ?? "";

    $("cidade").value =
        perfil.cidade || "";

    $("uf").value =
        perfil.uf || "";

    $("apresentacao").value =
        perfil.apresentacao || "";

    $("atende-autonomo").checked =
        Boolean(perfil.atendeAutonomo);

    $("visibilidade").value =
        perfil.perfilPublico
            ? "Público"
            : "Privado";

    atualizarContador();

    renderizarRegistros();

}

// =============================================
// ATUALIZAR BANNER
// =============================================

function atualizarBanner() {

    if (!perfilPessoal) return;

    $("perfil-nome").textContent =
        perfilPessoal.nome;

    $("perfil-avatar").textContent =
        obterIniciais(perfilPessoal.nome);

    $("perfil-profissao").textContent =
        perfilProfissional?.profissao ||
        "Usuário PrumoGo!";

    $("perfil-local").textContent = [

        perfilProfissional?.cidade,

        perfilProfissional?.uf

    ].filter(Boolean).join(" — ");

    $("perfil-status").textContent =
        traduzirStatus(perfilPessoal.status);

    // CARREGAR FOTO DE PERFIL

    controleFoto?.renderizar(perfilPessoal);

}

// =============================================
// SALVAR DADOS PESSOAIS
// =============================================

async function salvarDadosPessoais(evento) {

    evento.preventDefault();

    if (
        operacaoEmAndamento ||
        !perfilPessoal
    ) {
        return;
    }

    const nome =
        $("nome").value.trim();

    const telefone =
        somenteNumeros(
            $("telefone").value
        );

    if (nome.length < 3) {

        mostrarFeedback(
            "Informe um nome válido.",
            "error"
        );

        return;
    }

    if (!/^\d{10,11}$/.test(telefone)) {

        mostrarFeedback(
            "Informe um telefone válido com DDD.",
            "error"
        );

        return;
    }

    const dados = {

        nome,

        telefone,

        versao: perfilPessoal.versao

    };

    await executarOperacao(

        evento.currentTarget,

        async () => {

            const resposta =
                await atualizarMeuPerfil(dados);

            perfilPessoal = resposta.perfil;

            preencherDadosPessoais();

            atualizarBanner();

            mostrarFeedback(

                resposta.mensagem ||
                "Dados pessoais atualizados.",

                "success"
            );

        }

    );
}

// =============================================
// SALVAR PERFIL PROFISSIONAL
// =============================================

async function salvarDadosProfissionais(evento) {

    evento.preventDefault();

    if (
        operacaoEmAndamento ||
        !perfilProfissional
    ) {
        return;
    }

    const ano =
        $("ano-formacao").value.trim();

    const anoFormacao =
        ano === ""
            ? null
            : Number(ano);

    if (

        anoFormacao !== null &&

        (
            !Number.isInteger(anoFormacao) ||
            anoFormacao < 1900 ||
            anoFormacao > new Date().getFullYear()
        )

    ) {

        mostrarFeedback(
            "Informe um ano de formação válido.",
            "error"
        );

        return;
    }

    const dados = {

        apresentacao:
            textoOpcional(
                $("apresentacao").value
            ),

        instituicaoFormacao:
            textoOpcional(
                $("instituicao").value
            ),

        anoFormacao,

        cidade:
            textoOpcional(
                $("cidade").value
            ),

        uf:
            textoOpcional(
                $("uf").value
            ),

        atendeAutonomo:
            $("atende-autonomo").checked,

        versao:
            perfilProfissional.versao

    };

    await executarOperacao(

        evento.currentTarget,

        async () => {

            const resposta =
                await atualizarMeuPerfilProfissional(
                    dados
                );

            perfilProfissional =
                resposta.perfil;

            preencherDadosProfissionais();

            atualizarBanner();

            mostrarFeedback(

                resposta.mensagem ||
                "Perfil profissional atualizado.",

                "success"
            );

        }
    );
}

// =============================================
// ALTERAR SENHA
// =============================================

async function salvarSenha(evento) {

    evento.preventDefault();

    if (operacaoEmAndamento) return;

    const senhaAtual =
        $("senha-atual").value;

    const novaSenha =
        $("nova-senha").value;

    const confirmarNovaSenha =
        $("confirmar-senha").value;

    if (!senhaAtual) {

        mostrarFeedback(
            "Informe a senha atual.",
            "error"
        );

        return;
    }

    if (
        novaSenha.length < 4 ||
        novaSenha.length > 128
    ) {

        mostrarFeedback(
            "A nova senha deve possuir entre 4 e 128 caracteres.",
            "error"
        );

        return;
    }

    if (senhaAtual === novaSenha) {

        mostrarFeedback(
            "A nova senha deve ser diferente da atual.",
            "error"
        );

        return;
    }

    if (novaSenha !== confirmarNovaSenha) {

        mostrarFeedback(
            "As novas senhas não coincidem.",
            "error"
        );

        return;
    }

    await executarOperacao(

        evento.currentTarget,

        async () => {

            const resposta =
                await alterarMinhaSenha({

                    senhaAtual,

                    novaSenha,

                    confirmarNovaSenha

                });

            $("form-senha").reset();

            restaurarCamposSenha();

            // ATUALIZAR VERSÃO DO USUÁRIO

            try {

                perfilPessoal =
                    await obterMeuPerfil();

                preencherDadosPessoais();

                atualizarBanner();

                mostrarFeedback(

                    resposta.mensagem ||
                    "Senha alterada com sucesso.",

                    "success"
                );

            } catch {

                perfilPessoal = null;

                mostrarFeedback(

                    "Senha alterada com sucesso. " +
                    "Recarregue o perfil antes de editar outros dados.",

                    "success"
                );

                $("btn-recarregar").hidden = false;

            }
        }
    );
}

// =============================================
// CONTROLE DAS OPERAÇÕES
// =============================================

async function executarOperacao(formulario, acao) {

    if (operacaoEmAndamento) return;

    operacaoEmAndamento = true;

    limparFeedback();

    const controles = [

        ...document.querySelectorAll(

            "#perfil-conteudo input, " +

            "#perfil-conteudo select, " +

            "#perfil-conteudo textarea, " +

            "#perfil-conteudo button"

        )
    ];

    const estadosAnteriores =
        controles.map(elemento => ({

            elemento,

            disabled: elemento.disabled

        }));

    const botao =
        formulario.querySelector(
            'button[type="submit"]'
        );

    const textoOriginal =
        botao?.textContent;

    controles.forEach(elemento => {

        elemento.disabled = true;

    });

    if (botao) {

        botao.textContent = "Salvando...";

    }

    try {

        await acao();

    } catch (erro) {

        mostrarFeedback(
            obterMensagemErro(erro),
            "error"
        );

        if (
            erro?.status === 409 ||
            erro?.statusCode === 409
        ) {

            $("btn-recarregar").hidden = false;

        }

    } finally {

        estadosAnteriores.forEach(item => {

            item.elemento.disabled =
                item.disabled;

        });

        if (botao) {

            botao.textContent =
                textoOriginal;

        }

        operacaoEmAndamento = false;

    }
}

// =============================================
// REGISTROS PROFISSIONAIS
// =============================================

function renderizarRegistros() {

    const container =
        $("registros-profissionais");

    container.replaceChildren();

    const registros =
        perfilProfissional?.registros || [];

    if (registros.length === 0) {

        const mensagem =
            document.createElement("p");

        mensagem.textContent =
            "Nenhum registro profissional cadastrado.";

        container.appendChild(mensagem);

        return;
    }

    registros.forEach(registro => {

        const card =
            document.createElement("article");

        card.className =
            "perfil-registro";

        const titulo =
            document.createElement("h3");

        titulo.textContent =

            registro.regional ||

            registro.conselho ||

            "Registro profissional";

        card.appendChild(titulo);

        const grid =
            document.createElement("div");

        grid.className =
            "perfil-registro-grid";

        const campos = [

            [
                "Conselho",
                registro.conselho
            ],

            [
                "Profissão",
                registro.profissao
            ],

            [
                "Número do registro",
                registro.numeroRegistro
            ],

            [
                "Regional",
                registro.regional
            ],

            [
                "UF",
                registro.uf
            ],

            [
                "RNP",
                registro.rnp
            ],

            [

                "Verificação",

                traduzirStatus(
                    registro.statusVerificacao
                )

            ],

            [

                "Situação no conselho",

                traduzirStatus(
                    registro.situacao
                )

            ],

            [

                "Data do registro",

                formatarData(
                    registro.dataRegistro
                )

            ],

            [

                "Validade",

                formatarData(
                    registro.dataValidade
                )

            ]

        ];

        campos.forEach(([rotulo, valor]) => {

            const item =
                document.createElement("div");

            item.className =
                "perfil-registro-item";

            const label =
                document.createElement("span");

            label.textContent = rotulo;

            const conteudo =
                document.createElement("strong");

            conteudo.textContent =
                valor || "Não informado";

            item.append(
                label,
                conteudo
            );

            grid.appendChild(item);

        });

        card.appendChild(grid);

        container.appendChild(card);

    });
}

// =============================================
// CONTROLE DAS ABAS
// =============================================

function abrirAba(nome) {

    document
        .querySelectorAll(".perfil-tab")
        .forEach(botao => {

            const ativa =
                botao.dataset.tab === nome;

            botao.classList.toggle(
                "active",
                ativa
            );

            botao.setAttribute(
                "aria-pressed",
                String(ativa)
            );

        });

    document
        .querySelectorAll(".perfil-tab-panel")
        .forEach(painel => {

            painel.hidden =
                painel.id !== `tab-${nome}`;

        });
}

// =============================================
// CONFIGURAR EVENTOS
// =============================================

function configurarEventos() {

    document
        .querySelectorAll(".perfil-tab")
        .forEach(botao => {

            botao.addEventListener(

                "click",

                () => abrirAba(
                    botao.dataset.tab
                )

            );

        });

    $("form-pessoal").addEventListener(

        "submit",

        salvarDadosPessoais

    );

    $("form-profissional").addEventListener(

        "submit",

        salvarDadosProfissionais

    );

    $("form-senha").addEventListener(

        "submit",

        salvarSenha

    );

    $("form-senha").addEventListener(

        "reset",

        restaurarCamposSenha

    );

    $("cancelar-pessoal").addEventListener(

        "click",

        preencherDadosPessoais

    );

    $("cancelar-profissional").addEventListener(

        "click",

        preencherDadosProfissionais

    );

    $("btn-recarregar").addEventListener(

        "click",

        carregarPerfil

    );

    $("telefone").addEventListener(

        "input",

        evento => {

            evento.target.value =
                formatarTelefone(
                    evento.target.value
                );

        }
    );

    $("apresentacao").addEventListener(

        "input",

        atualizarContador

    );

    // MOSTRAR OU OCULTAR SENHAS

    document
        .querySelectorAll(".toggle-password")
        .forEach(botao => {

            botao.addEventListener(

                "click",

                () => {

                    const input =
                        $(botao.dataset.target);

                    const mostrar =
                        input.type === "password";

                    input.type =
                        mostrar
                            ? "text"
                            : "password";

                    botao.textContent =
                        mostrar
                            ? "Ocultar"
                            : "Mostrar";

                }
            );

        });
}

// =============================================
// PREENCHER ESTADOS
// =============================================

function preencherEstados() {

    const select = $("uf");

    Object.entries(estados)

        .sort((a, b) =>
            a[1].localeCompare(b[1], "pt-BR")
        )

        .forEach(([sigla, nome]) => {

            const option =
                document.createElement("option");

            option.value = sigla;

            option.textContent =
                `${sigla} — ${nome}`;

            select.appendChild(option);

        });
}

// =============================================
// OBTER INICIAIS DO USUÁRIO
// =============================================

function obterIniciais(nome) {

    const partes = String(nome || "")

        .trim()

        .split(/\s+/)

        .filter(Boolean);

    return partes

        .slice(0, 2)

        .map(parte => parte[0])

        .join("")

        .toUpperCase() || "--";

}

// =============================================
// NORMALIZAR NÚMEROS
// =============================================

function somenteNumeros(valor) {

    return String(valor || "")

        .replace(/\D/g, "");

}

// =============================================
// FORMATAR TELEFONE
// =============================================

function formatarTelefone(valor) {

    const numero =
        somenteNumeros(valor).slice(0, 11);

    if (numero.length <= 2) {

        return numero;

    }

    const ddd =
        numero.slice(0, 2);

    const restante =
        numero.slice(2);

    const tamanhoPrefixo =
        numero.length === 11
            ? 5
            : 4;

    if (restante.length <= tamanhoPrefixo) {

        return `(${ddd}) ${restante}`;

    }

    return `(${ddd}) ` +

        restante.slice(0, tamanhoPrefixo) +

        "-" +

        restante.slice(tamanhoPrefixo);

}

// =============================================
// FORMATAR DATA
// =============================================

function formatarData(valor) {

    if (!valor) {
        return "Não informado";
    }

    const resultado = String(valor).match(
        /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (!resultado) {

        return "Data indisponível";

    }

    return `${resultado[3]}/${resultado[2]}/${resultado[1]}`;

}

// =============================================
// TEXTO OPCIONAL
// =============================================

function textoOpcional(valor) {

    return String(valor || "").trim() || null;

}

// =============================================
// TRADUZIR STATUS
// =============================================

function traduzirStatus(status) {

    const mapa = {

        ATIVO: "Conta ativa",

        INATIVO: "Conta inativa",

        PENDENTE: "Pendente",

        BLOQUEADO: "Bloqueado",

        NAO_VERIFICADO: "Não verificado",

        VERIFICADO: "Verificado",

        REPROVADO: "Reprovado",

        REVALIDACAO_NECESSARIA:
            "Revalidação necessária",

        DESCONHECIDA: "Desconhecida",

        REGULAR: "Regular",

        IRREGULAR: "Irregular",

        SUSPENSO: "Suspenso",

        CANCELADO: "Cancelado"

    };

    return mapa[status] ||

        status ||

        "Não informado";

}

// =============================================
// CONTADOR DE CARACTERES
// =============================================

function atualizarContador() {

    const tamanho =
        $("apresentacao").value.length;

    $("contador-apresentacao").textContent =
        `${tamanho} / 2000 caracteres`;

}

// =============================================
// RESTAURAR CAMPOS DE SENHA
// =============================================

function restaurarCamposSenha() {

    document
        .querySelectorAll(".toggle-password")
        .forEach(botao => {

            $(botao.dataset.target).type =
                "password";

            botao.textContent = "Mostrar";

        });
}

// =============================================
// TRATAR MENSAGENS DE ERRO
// =============================================

function obterMensagemErro(erro) {

    if (
        erro?.status === 429 ||
        erro?.statusCode === 429
    ) {

        return "Muitas tentativas. Aguarde um minuto.";

    }

    if (
        erro?.status === 409 ||
        erro?.statusCode === 409
    ) {

        return "O perfil foi alterado em outra operação. " +

            "Recarregue os dados antes de salvar novamente.";

    }

    return erro?.message ||

        "Não foi possível concluir a operação.";

}

// =============================================
// MOSTRAR FEEDBACK
// =============================================

function mostrarFeedback(mensagem, tipo = "info") {

    const feedback = $("feedback");

    if (!feedback) {

        console.error(mensagem);

        return;

    }

    feedback.className =
        `perfil-feedback ${tipo}`;

    feedback.textContent = mensagem;

    feedback.hidden = false;

    feedback.scrollIntoView({

        behavior: "smooth",

        block: "nearest"

    });

}

// =============================================
// LIMPAR FEEDBACK
// =============================================

function limparFeedback() {

    $("feedback").hidden = true;

    $("feedback").textContent = "";

}

// =============================================
// EXECUTAR
// =============================================

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        iniciar

    );

} else {

    iniciar();

}