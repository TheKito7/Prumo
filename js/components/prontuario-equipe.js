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
    EXPIRADO: 'Expirado',
    PROGRAMADO: 'Programado',
    SEM_MEMBRO_ATIVO: 'Sem vínculo ativo'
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

    if (!valor) {
        return 'Sem validade definida';
    }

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

function formatarPerfis(perfis) {

    if (!Array.isArray(perfis)) return '';

    return perfis
        .map(p => PERFIS[p] || p)
        .join(' · ');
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
    let colaboradores = [];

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

        const versaoConsulta = ++revisao;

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
                versaoConsulta !== revisao
            ) {
                return;
            }

            // Contrato real do backend:
            // { idEstrutura, acessos, colaboradores }

            if (
                !Array.isArray(dados?.acessos) ||
                !Array.isArray(dados?.colaboradores)
            ) {

                throw new Error(
                    'Formato inesperado na consulta de equipe.'
                );
            }

            acessos = dados.acessos;

            colaboradores = dados.colaboradores;

            // O controller autoriza a consulta somente
            // para administradores habilitados.

            renderizar(true);

            if (mensagemSucesso) {
                mensagem(mensagemSucesso);
            }

        } catch (erro) {

            if (
                !valido() ||
                versaoConsulta !== revisao
            ) {
                return;
            }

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

        feedback.setAttribute('role', 'status');

        feedback.setAttribute('aria-live', 'polite');

        // =====================================
        // INDICADORES
        // =====================================

        const ativos = acessos.filter(
            a => a.status === 'ATIVO'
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
                acessos.filter(
                    a => a.status === 'REVOGADO'
                ).length
            ],

            [
                'Expirados',
                acessos.filter(
                    a => a.status === 'EXPIRADO'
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
        // LISTAGEM DE ACESSOS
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

            const colaborador = colaboradores.find(c =>
                mesmoId(c.idUsuario, acesso.idUsuario)
            );

            // Os perfis são retornados pelo próprio
            // controller em cada acesso.

            const perfis = formatarPerfis(
                acesso.perfis ??
                colaborador?.perfis
            );

            info.append(

                elemento(
                    'h4',
                    acesso.nome || 'Colaborador'
                ),

                elemento(
                    'p',
                    perfis || 'Sem perfil ativo'
                ),

                elemento(
                    'p',
                    `Acesso: ${
                        TIPOS[acesso.tipoAcesso] ||
                        acesso.tipoAcesso
                    }`
                ),

                elemento(
                    'p',
                    `Situação: ${
                        STATUS[acesso.status] ||
                        acesso.status
                    }`
                ),

                elemento(
                    'p',
                    `Validade: ${
                        formatarData(acesso.dataExpiracao)
                    }`
                )
            );

            // =================================
            // MEMBRO SEM VÍNCULO ATIVO
            // =================================

            if (
                acesso.status === 'SEM_MEMBRO_ATIVO' ||
                (
                    Array.isArray(acesso.perfis) &&
                    acesso.perfis.length === 0
                )
            ) {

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

            // =================================
            // AÇÕES
            // =================================

            const acoes = elemento(
                'div',
                '',
                'int-acoes'
            );

            if (
                podeGerenciar &&
                acesso.podeEditar === true &&
                colaborador
            ) {

                const rotulo =
                    acesso.status === 'ATIVO' ||
                    acesso.status === 'PROGRAMADO'

                        ? 'Editar acesso'

                        : 'Reativar acesso';

                acoes.append(

                    botao(rotulo, () => {

                        if (
                            ocupado ||
                            !valido()
                        ) return;

                        editar(acesso);

                        formulario.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest'
                        });
                    })
                );
            }

            // Respeita a permissão calculada
            // pelo controller.

            if (
                podeGerenciar &&
                acesso.podeRevogar === true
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

        // =====================================
        // VINCULAR COLABORADORES
        // =====================================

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

        // =====================================
        // COLABORADOR
        // =====================================

        const colaborador =
            document.createElement('select');

        colaborador.required = true;

        preencherSelect(

            colaborador,

            colaboradores.map(c => ({

                value: c.idUsuario,

                label:
                    `${c.nome} — ${
                        formatarPerfis(c.perfis)
                    }`
            })),

            'Selecione o colaborador'
        );

        campo(
            campos,
            'Colaborador *',
            colaborador
        );

        // =====================================
        // NÍVEL DE ACESSO
        // =====================================

        const tipo =
            document.createElement('select');

        tipo.required = true;
        tipo.disabled = true;

        preencherSelect(tipo, []);

        campo(
            campos,
            'Nível de acesso *',
            tipo
        );

        // =====================================
        // DATA DE EXPIRAÇÃO
        // =====================================

        const expiracao =
            document.createElement('input');

        expiracao.type = 'datetime-local';

        campo(
            campos,
            'Validade do acesso (opcional)',
            expiracao
        );

        // =====================================
        // OBSERVAÇÕES
        // =====================================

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

        // Controle de concorrência.
        // Versão 0 representa um novo vínculo.

        let versao = 0;

        // =====================================
        // SELECIONAR COLABORADOR
        // =====================================

        function selecionarColaborador(
            acessoSelecionado = undefined
        ) {

            const selecionado = colaboradores.find(c =>

                mesmoId(
                    c.idUsuario,
                    colaborador.value
                )
            );

            const tiposPermitidos =
                selecionado?.tiposPermitidos || [];

            preencherSelect(

                tipo,

                tiposPermitidos.map(t => ({

                    value: t,

                    label: TIPOS[t] || t
                }))
            );

            tipo.disabled =
                tiposPermitidos.length === 0;

            const acesso = acessoSelecionado ??
                acessos.find(a =>

                    mesmoId(
                        a.idUsuario,
                        colaborador.value
                    )
                );

            versao = acesso?.versao ?? 0;

            // Não seleciona automaticamente um tipo
            // de acesso que deixou de ser permitido.

            tipo.value =
                tiposPermitidos.includes(acesso?.tipoAcesso)

                    ? acesso.tipoAcesso

                    : '';

            expiracao.value =
                dataInput(acesso?.dataExpiracao);

            motivo.value =
                acesso?.motivo || '';
        }

        colaborador.addEventListener(
            'change',
            () => selecionarColaborador()
        );

        // =====================================
        // BOTÕES
        // =====================================

        const salvar = elemento(
            'button',
            'Salvar vínculo',
            'primary'
        );

        salvar.type = 'submit';

        salvar.disabled =
            colaboradores.length === 0;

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

        // =====================================
        // SEM COLABORADORES DISPONÍVEIS
        // =====================================

        if (!colaboradores.length) {

            colaborador.disabled = true;

            expiracao.disabled = true;

            motivo.disabled = true;

            form.append(

                elemento(
                    'p',
                    'Nenhum colaborador ativo e elegível foi encontrado. Cadastre um colaborador na página Equipe e permissões.',
                    'int-subtitulo'
                )
            );
        }

        // =====================================
        // SALVAR VÍNCULO
        // =====================================

        form.addEventListener(
            'submit',
            async evento => {

                evento.preventDefault();

                if (
                    ocupado ||
                    !valido()
                ) return;

                mensagem();

                // ==============================
                // VALIDAR COLABORADOR
                // ==============================

                const selecionado =
                    colaboradores.find(c =>

                        mesmoId(
                            c.idUsuario,
                            colaborador.value
                        )
                    );

                if (!selecionado) {

                    mensagem(
                        'Selecione um colaborador.',
                        true
                    );

                    return;
                }

                // ==============================
                // VALIDAR NÍVEL DE ACESSO
                // ==============================

                if (
                    !selecionado.tiposPermitidos
                        ?.includes(tipo.value)
                ) {

                    mensagem(
                        'Selecione um nível de acesso permitido.',
                        true
                    );

                    return;
                }

                // ==============================
                // VALIDAR EXPIRAÇÃO
                // ==============================

                let dataExpiracao = null;

                if (expiracao.value) {

                    const data =
                        new Date(expiracao.value);

                    if (
                        Number.isNaN(data.getTime()) ||
                        data.getTime() <= Date.now()
                    ) {

                        mensagem(
                            'A data de expiração deve ser futura.',
                            true
                        );

                        expiracao.focus();

                        return;
                    }

                    dataExpiracao =
                        data.toISOString();
                }

                // ==============================
                // PREPARAR ENVIO
                // ==============================

                const body = {

                    idUsuario:
                        colaborador.value,

                    tipoAcesso:
                        tipo.value,

                    dataExpiracao,

                    motivo:
                        motivo.value.trim() || null,

                    versao
                };

                ocupado = true;

                salvar.disabled = true;
                salvar.textContent = 'Salvando...';

                colaborador.disabled = true;
                tipo.disabled = true;
                expiracao.disabled = true;
                motivo.disabled = true;
                cancelar.disabled = true;

                try {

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

                    salvar.textContent = 'Salvar vínculo';

                    salvar.disabled =
                        colaboradores.length === 0;

                    colaborador.disabled =
                        colaboradores.length === 0;

                    tipo.disabled =
                        !colaborador.value;

                    expiracao.disabled =
                        colaboradores.length === 0;

                    motivo.disabled =
                        colaboradores.length === 0;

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
            !valido() ||
            acesso.podeRevogar !== true
        ) {
            return;
        }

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
        ) {
            return;
        }

        ocupado = true;

        mensagem('Revogando acesso...');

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

    // =========================================
    // INICIALIZAÇÃO
    // =========================================

    await carregar();
}