// =============================================
// PRUMOGO! - FOURBYTE
// Equipe e acessos do prontuário técnico
// =============================================

import {

    listarAcessosEstrutura,
    concederAcessoEstrutura,
    revogarAcessoEstrutura

} from '../services/acessos-estrutura-api.js';

// =============================================
// CONSTANTES
// =============================================

const TIPOS = {

    CONSULTA: 'Consulta',

    COLABORACAO: 'Colaboração',

    GESTAO: 'Gestão'

};

const STATUS = {

    ATIVO: 'Ativo',

    REVOGADO: 'Revogado',

    EXPIRADO: 'Expirado'

};

const PERFIS = {

    PROPRIETARIO: 'Proprietário',

    ADMINISTRADOR: 'Administrador',

    GESTOR_TECNICO: 'Gestor técnico',

    RESPONSAVEL_TECNICO: 'Responsável técnico',

    INSPETOR: 'Inspetor',

    AUXILIAR: 'Auxiliar',

    PRESTADOR: 'Prestador de serviços',

    CLIENTE: 'Cliente'

};

// =============================================
// UTILITÁRIOS
// =============================================

function elemento(tag, texto = '', classe = '') {

    const el = document.createElement(tag);

    el.textContent = texto ?? '';

    if (classe) {
        el.className = classe;
    }

    return el;
}

function botao(texto, acao, principal = false) {

    const btn = elemento(
        'button',
        texto,
        principal ? 'primary' : 'icon-btn'
    );

    btn.type = 'button';

    btn.addEventListener('click', acao);

    return btn;
}

function formatarData(valor) {

    if (!valor) return 'Sem validade definida';

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) {
        return 'Data indisponível';
    }

    return data.toLocaleString('pt-BR');
}

function dataInput(valor) {

    if (!valor) return '';

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) return '';

    const local = new Date(
        data.getTime() -
        data.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 16);
}

function mesmoId(a, b) {

    return Boolean(a && b) &&

        String(a).toLowerCase() ===
        String(b).toLowerCase();
}

function campo(container, rotulo, input) {

    const label = elemento(
        'label',
        '',
        'int-campo'
    );

    label.append(
        elemento('span', rotulo),
        input
    );

    container.append(label);

    return input;
}

function preencherSelect(
    select,
    opcoes,
    placeholder = 'Selecione'
) {

    select.replaceChildren(
        new Option(placeholder, '')
    );

    opcoes.forEach(opcao => {

        select.append(
            new Option(
                opcao.label,
                opcao.value
            )
        );
    });
}

// =============================================
// RENDERIZAR EQUIPE
// =============================================

export async function renderizarEquipe(
    container,
    {
        ambiente,
        idEstrutura,
        valido = () => true
    }
) {

    let ocupado = false;

    let revisao = 0;

    let acessos = [];

    let candidatos = [];

    let feedback;

    // =========================================
    // MENSAGENS
    // =========================================

    function mensagem(texto = '', erro = false) {

        if (!valido() || !feedback) return;

        feedback.textContent = texto;

        feedback.style.color = erro

            ? '#b91c1c'

            : '#087e77';
    }

    // =========================================
    // CARREGAR DADOS
    // =========================================

    async function carregar(mensagemSucesso = '') {

        const versao = ++revisao;

        if (!valido()) return;

        container.replaceChildren(
            elemento(
                'p',
                'Carregando equipe...',
                'patrimonio-vazio'
            )
        );

        try {

            const dados =
                await listarAcessosEstrutura(
                    ambiente,
                    idEstrutura
                );

            if (
                !valido() ||
                versao !== revisao
            ) return;

            if (
                !Array.isArray(dados.acessos) ||
                !Array.isArray(dados.candidatos)
            ) {

                throw new Error(
                    'Formato inesperado na consulta de equipe.'
                );
            }

            acessos = dados.acessos;

            candidatos = dados.candidatos;

            renderizar(dados.podeGerenciar);

            if (mensagemSucesso) {

                mensagem(mensagemSucesso);
            }

        } catch (erro) {

            if (
                !valido() ||
                versao !== revisao
            ) return;

            container.replaceChildren(

                elemento(
                    'p',
                    erro.message ||
                        'Não foi possível carregar a equipe.',
                    'patrimonio-erro'
                ),

                botao(
                    'Tentar novamente',
                    () => carregar()
                )
            );
        }
    }

    // =========================================
    // RENDERIZAÇÃO
    // =========================================

    function renderizar(podeGerenciar) {

        container.replaceChildren();

        feedback = elemento(
            'p',
            '',
            'int-feedback'
        );

        feedback.setAttribute(
            'role',
            'status'
        );

        const ativos = acessos.filter(a =>

            a.status === 'ATIVO' &&

            a.membroAtivo
        );

        const metricas = elemento(
            'div',
            '',
            'int-metricas'
        );

        const indicadores = [

            ['Vínculos registrados', acessos.length],

            ['Acessos ativos', ativos.length],

            [
                'Revogados',
                acessos.filter(a =>
                    a.status === 'REVOGADO'
                ).length
            ],

            [
                'Expirados',
                acessos.filter(a =>
                    a.status === 'EXPIRADO'
                ).length
            ]
        ];

        indicadores.forEach(([rotulo, total]) => {

            const card = elemento(
                'article',
                '',
                'metrica'
            );

            card.append(

                elemento('span', rotulo),

                elemento('strong', String(total))
            );

            metricas.append(card);
        });

        container.append(

            metricas,

            feedback,

            elemento(
                'h3',
                'Colaboradores vinculados'
            )
        );

        // =====================================
        // FORMULÁRIO
        // =====================================

        let formulario = null;

        let editar = null;

        if (podeGerenciar) {

            const resultado = criarFormulario();

            formulario = resultado.form;

            editar = resultado.editar;
        }

        // =====================================
        // LISTA DE ACESSOS
        // =====================================

        if (!acessos.length) {

            container.append(

                elemento(

                    'p',

                    'Nenhum colaborador vinculado à estrutura.',

                    'patrimonio-vazio'
                )
            );
        }

        acessos.forEach(acesso => {

            const card = elemento(
                'article',
                '',
                'patrimonio-item'
            );

            const info = elemento('div');

            const candidato = candidatos.find(c =>

                mesmoId(
                    c.idUsuario,
                    acesso.idUsuario
                )
            );

            const perfis = candidato?.perfis

                ?.map(p => PERFIS[p] || p)

                .join(' · ');

            info.append(

                elemento('h4', acesso.nome),

                elemento(
                    'p',
                    perfis || 'Colaborador'
                ),

                elemento(
                    'p',
                    `Acesso: ${TIPOS[acesso.tipoAcesso] || acesso.tipoAcesso}`
                ),

                elemento(
                    'p',
                    `Situação: ${STATUS[acesso.status] || acesso.status}`
                ),

                elemento(
                    'p',
                    `Validade: ${formatarData(acesso.dataExpiracao)}`
                )
            );

            if (!acesso.membroAtivo) {

                info.append(
                    elemento(
                        'p',
                        'Colaborador sem vínculo ativo no ambiente.'
                    )
                );
            }

            if (acesso.motivo) {

                info.append(
                    elemento(
                        'p',
                        `Observação: ${acesso.motivo}`
                    )
                );
            }

            const acoes = elemento(
                'div',
                '',
                'int-acoes'
            );

            if (podeGerenciar && candidato) {

                acoes.append(

                    botao(

                        acesso.status === 'ATIVO'

                            ? 'Editar acesso'

                            : 'Reativar acesso',

                        () => {

                            if (ocupado) return;

                            editar(acesso);

                            formulario.scrollIntoView({
                                behavior: 'smooth',
                                block: 'nearest'
                            });
                        }
                    )
                );
            }

            if (
                podeGerenciar &&
                acesso.status !== 'REVOGADO'
            ) {

                acoes.append(

                    botao(

                        'Revogar acesso',

                        () => revogar(acesso)
                    )
                );
            }

            card.append(info, acoes);

            container.append(card);
        });

        if (formulario) {

            container.append(

                elemento('hr'),

                elemento(
                    'h3',
                    'Vincular colaborador'
                ),

                formulario
            );
        }
    }

    // =========================================
    // FORMULÁRIO DE VÍNCULO
    // =========================================

    function criarFormulario() {

        const form = elemento(
            'form',
            '',
            'int-form'
        );

        const campos = elemento(
            'div',
            '',
            'int-campos'
        );

        const colaborador =
            document.createElement('select');

        colaborador.required = true;

        preencherSelect(

            colaborador,

            candidatos.map(c => ({

                value: c.idUsuario,

                label:
                    `${c.nome} — ${c.perfis.map(p =>
                        PERFIS[p] || p
                    ).join(', ')}`
            })),

            'Selecione o colaborador'
        );

        campo(
            campos,
            'Colaborador *',
            colaborador
        );

        const tipo =
            document.createElement('select');

        tipo.required = true;

        preencherSelect(tipo, []);

        campo(
            campos,
            'Nível de acesso *',
            tipo
        );

        const expiracao =
            document.createElement('input');

        expiracao.type = 'datetime-local';

        campo(
            campos,
            'Validade do acesso (opcional)',
            expiracao
        );

        const motivo =
            document.createElement('textarea');

        motivo.rows = 3;

        motivo.maxLength = 10000;

        motivo.placeholder =
            'Informe o motivo ou a função do colaborador nesta estrutura.';

        campo(
            campos,
            'Observações',
            motivo
        );

        let versao = 0;

        function selecionarColaborador(
            acessoSelecionado = undefined
        ) {

            const candidato = candidatos.find(c =>

                mesmoId(
                    c.idUsuario,
                    colaborador.value
                )
            );

            preencherSelect(

                tipo,

                (candidato?.tiposPermitidos || [])
                    .map(t => ({

                        value: t,

                        label: TIPOS[t] || t
                    }))
            );

            const acesso = acessoSelecionado ??
                acessos.find(a =>

                    mesmoId(
                        a.idUsuario,
                        colaborador.value
                    )
                );

            versao = acesso?.versao ?? 0;

            tipo.value =
                acesso?.tipoAcesso || '';

            expiracao.value =
                dataInput(acesso?.dataExpiracao);

            motivo.value =
                acesso?.motivo || '';
        }

        colaborador.addEventListener(
            'change',
            () => selecionarColaborador()
        );

        const salvar = elemento(
            'button',
            'Salvar vínculo',
            'primary'
        );

        salvar.type = 'submit';

        salvar.disabled =
            candidatos.length === 0;

        const cancelar = botao(
            'Limpar',
            () => {

                if (ocupado) return;

                form.reset();

                versao = 0;

                selecionarColaborador();

                mensagem();
            }
        );

        const acoes = elemento(
            'div',
            '',
            'int-acoes'
        );

        acoes.append(cancelar, salvar);

        form.append(campos, acoes);

        if (!candidatos.length) {

            form.append(

                elemento(

                    'p',

                    'Nenhum colaborador ativo e elegível foi encontrado. Cadastre um colaborador com permissão para visualizar estruturas.',

                    'int-subtitulo'
                )
            );
        }

        // =====================================
        // SALVAR
        // =====================================

        form.addEventListener(
            'submit',
            async evento => {

                evento.preventDefault();

                if (
                    ocupado ||
                    !valido()
                ) return;

                ocupado = true;

                salvar.disabled = true;

                colaborador.disabled = true;

                tipo.disabled = true;

                expiracao.disabled = true;

                motivo.disabled = true;

                cancelar.disabled = true;

                mensagem();

                try {

                    const body = {

                        idUsuario:
                            colaborador.value,

                        tipoAcesso:
                            tipo.value,

                        dataExpiracao:
                            expiracao.value

                                ? new Date(
                                    expiracao.value
                                ).toISOString()

                                : null,

                        motivo:
                            motivo.value.trim() ||
                                null,

                        versao
                    };

                    const resultado =
                        await concederAcessoEstrutura(

                            ambiente,

                            idEstrutura,

                            body
                        );

                    if (!valido()) return;

                    await carregar(

                        resultado?.mensagem ||

                        'Vínculo salvo com sucesso.'
                    );

                } catch (erro) {

                    mensagem(
                        erro.message ||
                            'Não foi possível salvar o vínculo.',
                        true
                    );

                } finally {

                    ocupado = false;

                    salvar.disabled =
                        candidatos.length === 0;

                    colaborador.disabled = false;

                    tipo.disabled = false;

                    expiracao.disabled = false;

                    motivo.disabled = false;

                    cancelar.disabled = false;
                }
            }
        );

        return {

            form,

            editar(acesso) {

                colaborador.value =
                    acesso.idUsuario;

                selecionarColaborador(acesso);

                colaborador.focus();
            }
        };
    }

    // =========================================
    // REVOGAR ACESSO
    // =========================================

    async function revogar(acesso) {

        if (
            ocupado ||
            !valido()
        ) return;

        const motivo = window.prompt(

            `Informe o motivo para revogar o acesso de ${acesso.nome}:`
        );

        if (motivo === null) return;

        if (!motivo.trim()) {

            mensagem(
                'Informe o motivo da revogação.',
                true
            );

            return;
        }

        if (

            !window.confirm(
                `Revogar o acesso de ${acesso.nome} a esta estrutura?`
            )

        ) return;

        ocupado = true;

        mensagem();

        try {

            const resultado =
                await revogarAcessoEstrutura(

                    ambiente,

                    idEstrutura,

                    acesso.idAcesso,

                    {

                        motivo: motivo.trim(),

                        versao: acesso.versao
                    }
                );

            if (!valido()) return;

            await carregar(

                resultado?.mensagem ||

                'Acesso revogado com sucesso.'
            );

        } catch (erro) {

            mensagem(
                erro.message ||
                    'Não foi possível revogar o acesso.',
                true
            );

        } finally {

            ocupado = false;
        }
    }

    await carregar();
}