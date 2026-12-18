// =============================================
// PRUMOGO! - FOURBYTE
// Gestão de equipes de inspeção
// =============================================

import { requisicao } from '../services/api.js';

function elemento(tag, texto, classe) {

    const node = document.createElement(tag);

    if (texto != null) {
        node.textContent = texto;
    }

    if (classe) {
        node.className = classe;
    }

    return node;

}

function botao(texto, acao, classe = 'icon-btn') {

    const b = elemento('button', texto, classe);

    b.type = 'button';

    b.addEventListener('click', acao);

    return b;

}

function formatar(valor) {

    return (valor || '')
        .replace(/_/g, ' ');

}

function seletor(titulo, opcoes) {

    const label = elemento('label', titulo);

    const select = elemento('select');

    select.add(new Option('Selecione', ''));

    for (const opcao of opcoes) {

        select.add(
            new Option(opcao.nome, opcao.id)
        );

    }

    label.append(select);

    return { label, select };

}

// =============================================
// ABRIR EQUIPE
// =============================================

export async function abrirEquipeInspecao(
    idAmbiente,
    idInspecao,
    aoAtualizar
) {

    const caminho =
        `/ambientes/${idAmbiente}` +
        `/inspecoes/${idInspecao}/equipe`;

    let dados = await requisicao(caminho);

    let ocupado = false;

    let alterado = false;

    const dialog = elemento(
        'dialog',
        null,
        'inspecao-dialog equipe-inspecao-dialog'
    );

    const topo = elemento(
        'div',
        null,
        'dialog-topo'
    );

    const titulo = elemento(
        'h2',
        'Equipe de inspeção'
    );

    topo.append(
        titulo,

        botao('Fechar', () => {

            if (!ocupado) {
                dialog.close();
            }

        })
    );

    const subtitulo = elemento(
        'p',
        dados.titulo
    );

    const feedback = elemento('p');

    feedback.setAttribute('role', 'status');

    const conteudo = elemento('div');

    dialog.append(
        topo,
        subtitulo,
        feedback,
        conteudo
    );

    document.body.append(dialog);

    // =========================================
    // EXECUTAR REQUISIÇÕES
    // =========================================

    async function executar(acao) {

        if (ocupado) return;

        ocupado = true;

        dialog.setAttribute('aria-busy', 'true');

        const controles = [
            ...dialog.querySelectorAll(
                'button, input, select, textarea'
            )
        ];

        const estados = controles.map(
            controle => controle.disabled
        );

        controles.forEach(controle => {
            controle.disabled = true;
        });

        feedback.textContent = '';

        feedback.classList.remove('error');

        try {

            await acao();

            alterado = true;

            dados = await requisicao(caminho);

            renderizar();

            feedback.textContent =
                'Equipe atualizada com sucesso.';

        } catch (erro) {

            feedback.textContent =
                erro.message;

            feedback.classList.add('error');

        } finally {

            ocupado = false;

            dialog.removeAttribute('aria-busy');

            controles.forEach((controle, indice) => {

                if (controle.isConnected) {

                    controle.disabled =
                        estados[indice];

                }

            });

        }

    }

    // =========================================
    // ALTERAR STATUS
    // =========================================

    async function alterarStatus(
        integrante,
        status
    ) {

        await executar(() =>

            requisicao(
                `${caminho}/${integrante.idEquipe}/status`,

                {
                    method: 'PUT',

                    body: {

                        status,

                        versao: integrante.versao,

                        versaoInspecao:
                            dados.versaoInspecao

                    }
                }
            )
        );

    }

    // =========================================
    // RENDERIZAR EQUIPE
    // =========================================

    function renderizar() {

        conteudo.replaceChildren();

        const lista = elemento(
            'div',
            null,
            'equipe-inspecao-lista'
        );

        const ativos = dados.equipe.filter(

            e => e.status !== 'REMOVIDO'

        );

        lista.append(

            elemento(
                'h3',
                `Integrantes da inspeção (${ativos.length})`
            )

        );

        if (!dados.equipe.length) {

            lista.append(

                elemento(
                    'p',
                    'Nenhum integrante vinculado.'
                )

            );

        }

        for (const integrante of dados.equipe) {

            const card = elemento(
                'article',
                null,
                'equipe-inspecao-card'
            );

            card.append(

                elemento(
                    'strong',
                    integrante.nome
                ),

                elemento(
                    'p',
                    `${formatar(integrante.funcao)} · ` +
                    integrante.especialidade
                ),

                elemento(
                    'small',
                    formatar(integrante.status)
                )
            );

            if (integrante.observacao) {

                card.append(

                    elemento(
                        'p',
                        integrante.observacao
                    )

                );

            }

            const acoes = elemento(
                'div',
                null,
                'inspecoes-acoes'
            );

            if (

                !dados.encerrada &&

                integrante.meuVinculo &&

                integrante.status === 'CONVIDADO'

            ) {

                acoes.append(

                    botao(
                        'Confirmar participação',

                        () => alterarStatus(
                            integrante,
                            'CONFIRMADO'
                        ),

                        'primary'
                    )
                );

            }

            if (

                !dados.encerrada &&

                integrante.status !== 'REMOVIDO' &&

                (
                    dados.podeGerenciar ||

                    integrante.meuVinculo
                )

            ) {

                acoes.append(

                    botao(
                        'Remover vínculo',

                        () => {

                            if (!confirm(
                                'Deseja remover este vínculo?'
                            )) {
                                return;
                            }

                            alterarStatus(
                                integrante,
                                'REMOVIDO'
                            );

                        }
                    )
                );

            }

            card.append(acoes);

            lista.append(card);

        }

        conteudo.append(lista);

        if (dados.podeGerenciar) {

            renderizarFormulario();

        }

    }

    // =========================================
    // FORMULÁRIO DE VINCULAÇÃO
    // =========================================

    function renderizarFormulario() {

        const form = elemento(
            'form',
            null,
            'equipe-inspecao-form'
        );

        form.append(

            elemento('h3', 'Adicionar integrante')

        );

        const campos = elemento(
            'div',
            null,
            'inspecoes-campos'
        );

        const usuario = seletor(

            'Colaborador',

            dados.candidatos.map(c => ({

                id: c.idUsuario,

                nome: c.nome

            }))

        );

        const especialidade = seletor(

            'Especialidade',

            dados.especialidades.map(e => ({

                id: e.idEspecialidade,

                nome: e.nome

            }))

        );

        const funcao = seletor(

            'Função',

            dados.funcoes.map(f => ({

                id: f,

                nome: formatar(f)

            }))

        );

        const registro = seletor(
            'Registro profissional',
            []
        );

        usuario.select.required = true;

        especialidade.select.required = true;

        funcao.select.required = true;

        const tecnicas = [

            'RESPONSAVEL_TECNICO',

            'INSPETOR',

            'ESPECIALISTA',

            'REVISOR'

        ];

        function atualizarRegistros() {

            registro.select.replaceChildren(

                new Option('Sem registro selecionado', '')

            );

            const registros = dados.registros.filter(

                r => r.idUsuario === usuario.select.value

            );

            for (const r of registros) {

                registro.select.add(

                    new Option(

                        `${r.conselho} ${r.numero} — ` +
                        formatar(r.verificacao),

                        r.idRegistro
                    )
                );

            }

            registro.select.required =
                tecnicas.includes(funcao.select.value);

        }

        usuario.select.onchange =
            atualizarRegistros;

        funcao.select.onchange =
            atualizarRegistros;

        const observacao = elemento(
            'label',
            'Observações'
        );

        observacao.classList.add('campo-completo');

        const texto = elemento('textarea');

        texto.rows = 3;

        texto.maxLength = 2000;

        observacao.append(texto);

        campos.append(

            usuario.label,

            especialidade.label,

            funcao.label,

            registro.label,

            observacao

        );

        form.append(campos);

        const salvar = elemento(

            'button',

            'Convidar integrante',

            'primary'

        );

        salvar.type = 'submit';

        salvar.disabled =
            !dados.candidatos.length;

        form.append(salvar);

        if (!dados.candidatos.length) {

            form.append(

                elemento(
                    'p',
                    'Não há colaboradores com acesso à inspeção.'
                )

            );

        }

        form.onsubmit = async evento => {

            evento.preventDefault();

            await executar(() =>

                requisicao(caminho, {

                    method: 'POST',

                    body: {

                        idUsuario:
                            usuario.select.value,

                        idEspecialidade:
                            Number(
                                especialidade.select.value
                            ),

                        funcao:
                            funcao.select.value,

                        idRegistroProfissional:
                            registro.select.value || null,

                        observacao:
                            texto.value.trim() || null,

                        versaoInspecao:
                            dados.versaoInspecao

                    }

                })
            );

        };

        conteudo.append(form);

    }

    dialog.addEventListener('cancel', evento => {

        if (ocupado) {
            evento.preventDefault();
        }

    });

    dialog.addEventListener('close', async () => {

        dialog.remove();

        if (alterado && aoAtualizar) {

            try {

                await aoAtualizar();

            } catch (erro) {

                console.error(erro);

                const status =
                    document.querySelector('#feedback');

                if (status) {

                    status.textContent =
                        'Equipe salva. Recarregue a inspeção.';

                }

            }

        }

    });

    renderizar();

    dialog.showModal();

}