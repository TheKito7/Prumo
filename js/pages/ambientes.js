
// =============================================
// PRUMOGO! - FOURBYTE
// Gestão completa de ambientes de trabalho
// Etapa 06.6
// =============================================

(async () => {

    'use strict';

    const dados = await window.prumogoReady;

    if (!dados) return;

    const api = await import('../services/api.js');

    const session = await import('../core/session.js');

    const $ = seletor => document.querySelector(seletor);

    const ambientes = dados.ambientes;

    const ambienteAtual = dados.ambiente;

    const FLASH_KEY = 'prumogo.ambientes.flash';

    const TAB_KEY = 'prumogo.ambientes.tab';

    let inativos = [];

    let inativosCarregados = false;

    let erroInativos = null;

    let abaAtual = 'ativos';

    let ambienteGerenciado = null;

    let detalhesAmbiente = null;

    let empresaAtual = null;

    let modoFormulario = 'criar';

    let contextoEdicao = null;

    let operacaoStatus = null;

    let ocupado = false;

    let carregandoGerenciamento = false;

    // =========================================
    // FUSOS HORÁRIOS
    // =========================================

    const fusos = [

        ['America/Maceio', 'Maceió / Aracaju'],

        ['America/Sao_Paulo', 'São Paulo / Brasília'],

        ['America/Bahia', 'Bahia'],

        ['America/Fortaleza', 'Fortaleza'],

        ['America/Recife', 'Recife'],

        ['America/Araguaina', 'Araguaína'],

        ['America/Belem', 'Belém'],

        ['America/Santarem', 'Santarém'],

        ['America/Manaus', 'Manaus'],

        ['America/Boa_Vista', 'Boa Vista'],

        ['America/Porto_Velho', 'Porto Velho'],

        ['America/Cuiaba', 'Cuiabá'],

        ['America/Campo_Grande', 'Campo Grande'],

        ['America/Rio_Branco', 'Rio Branco'],

        ['America/Eirunepe', 'Eirunepé'],

        ['America/Noronha', 'Fernando de Noronha']

    ];

    for (const [valor, nome] of fusos) {

        const option = document.createElement('option');

        option.value = valor;

        option.textContent = nome;

        $('#ambiente-fuso').append(option);

    }

    // =========================================
    // CAMPOS EMPRESARIAIS
    // =========================================

    const camposEmpresa = [

        {
            nome: 'razaoSocial',
            label: 'Razão social',
            max: 200,
            min: 3,
            required: true,
            full: true
        },

        {
            nome: 'nomeFantasia',
            label: 'Nome fantasia',
            max: 200,
            full: true
        },

        {
            nome: 'cnpj',
            label: 'CNPJ',
            readonly: true,
            max: 18
        },

        {
            nome: 'segmento',
            label: 'Segmento',
            max: 150
        },

        {
            nome: 'inscricaoEstadual',
            label: 'Inscrição estadual',
            max: 30
        },

        {
            nome: 'inscricaoMunicipal',
            label: 'Inscrição municipal',
            max: 30
        },

        {
            nome: 'email',
            label: 'E-mail empresarial',
            type: 'email',
            max: 254
        },

        {
            nome: 'telefone',
            label: 'Telefone',
            type: 'tel',
            max: 20
        },

        {
            nome: 'site',
            label: 'Site',
            type: 'url',
            max: 500,
            full: true
        },

        {
            nome: 'cep',
            label: 'CEP',
            max: 9
        },

        {
            nome: 'logradouro',
            label: 'Logradouro',
            max: 200
        },

        {
            nome: 'numero',
            label: 'Número',
            max: 20
        },

        {
            nome: 'complemento',
            label: 'Complemento',
            max: 100
        },

        {
            nome: 'bairro',
            label: 'Bairro',
            max: 100
        },

        {
            nome: 'cidade',
            label: 'Cidade',
            max: 120
        },

        {
            nome: 'uf',
            label: 'UF',
            max: 2
        }

    ];

    // =========================================
    // FUNÇÕES AUXILIARES
    // =========================================

    function elemento(tag, classe, texto) {

        const item = document.createElement(tag);

        if (classe) {

            item.className = classe;

        }

        if (texto !== undefined) {

            item.textContent = texto;

        }

        return item;

    }

    function textoOpcional(valor) {

        const texto = String(valor ?? '').trim();

        return texto || null;

    }

    function somenteDigitos(valor) {

        return String(valor ?? '').replace(/\D/g, '');

    }

    function normalizarCnpj(valor) {

        return String(valor ?? '')

            .trim()

            .toUpperCase()

            .replace(/[./-]/g, '');

    }

    function nomePerfil(perfil) {

        return String(perfil ?? '').replace(/_/g, ' ');

    }

    function nomeTipo(tipo) {

        return tipo === 'EMPRESA'

            ? 'Empresarial'

            : 'Profissional autônomo';

    }

    function formatarData(valor) {

        if (!valor) return 'Não informado';

        const data = new Date(valor);

        if (Number.isNaN(data.getTime())) {

            return 'Não informado';

        }

        return data.toLocaleString('pt-BR');

    }

    function possuiPermissao(ambiente, codigo) {

        return ambiente?.permissoes?.includes(codigo)

            ?? false;

    }

    function proprietario(ambiente) {

        return ambiente?.perfis?.includes('PROPRIETARIO')

            ?? false;

    }

    function mostrarMensagem(seletor, mensagem, erro = false) {

        const caixa = $(seletor);

        caixa.textContent = mensagem;

        caixa.classList.toggle('error', erro);

        caixa.hidden = false;

    }

    function limparMensagem(seletor) {

        const caixa = $(seletor);

        caixa.hidden = true;

        caixa.textContent = '';

        caixa.classList.remove('error');

    }

    function tratarErro(erro, seletor) {

        if (erro.status === 401 || !api.obterSessao()) {

            session.logout();

            return;

        }

        let mensagem = erro.message

            || 'Não foi possível realizar a operação.';

        if (erro.status === 409) {

            mensagem +=

                ' Feche o formulário e atualize a página ' +

                'antes de tentar novamente.';

        }

        mostrarMensagem(seletor, mensagem, true);

    }

    function atualizarPagina(mensagem, aba = 'ativos') {

        sessionStorage.setItem(FLASH_KEY, mensagem);

        sessionStorage.setItem(TAB_KEY, aba);

        location.reload();

    }

    function botao(texto, classe, acao) {

        const item = elemento('button', classe, texto);

        item.type = 'button';

        item.addEventListener('click', acao);

        return item;

    }

    // =========================================
    // CONTROLE DE OPERAÇÕES
    // =========================================

    async function executar(botaoAcao, mensagem, acao) {

        if (ocupado) return;

        ocupado = true;

        const textoOriginal = botaoAcao.textContent;

        botaoAcao.disabled = true;

        botaoAcao.textContent = mensagem;

        try {

            await acao();

        } finally {

            ocupado = false;

            botaoAcao.disabled = false;

            botaoAcao.textContent = textoOriginal;

        }

    }

    // =========================================
    // MODAIS
    // =========================================

    function abrirModal(id) {

        const modal = document.getElementById(id);

        for (const outro of document.querySelectorAll(

            'dialog.ambiente-dialog[open]'

        )) {

            if (outro !== modal) {

                outro.close();

            }

        }

        if (!modal.open) {

            modal.showModal();

        }

    }

    document.querySelectorAll('[data-close]')

        .forEach(item => {

            item.addEventListener('click', () => {

                if (ocupado) return;

                document.getElementById(

                    item.dataset.close

                ).close();

            });

        });

    document.querySelectorAll('dialog.ambiente-dialog')

        .forEach(modal => {

            modal.addEventListener('cancel', evento => {

                if (ocupado) {

                    evento.preventDefault();

                }

            });

        });

    // =========================================
    // INDICADORES
    // =========================================

    function atualizarIndicadores() {

        $('#total-ativos').textContent = ambientes.length;

        $('#total-autonomos').textContent =

            ambientes.filter(a => a.tipo === 'AUTONOMO').length;

        $('#total-empresas').textContent =

            ambientes.filter(a => a.tipo === 'EMPRESA').length;

        $('#total-inativos').textContent =

            inativosCarregados ? inativos.length : '—';

    }

    // =========================================
    // CONSTRUIR CARDS ATIVOS
    // =========================================

    function criarCardAtivo(ambiente) {

        const selecionado =

            ambienteAtual?.idAmbiente === ambiente.idAmbiente;

        const card = elemento('article', 'environment-card');

        card.classList.toggle('selected', selecionado);

        const header = elemento(

            'div',

            'environment-card-header'

        );

        const icone = elemento(

            'span',

            'environment-card-icon',

            ambiente.tipo === 'EMPRESA' ? '▣' : '♙'

        );

        icone.setAttribute('aria-hidden', 'true');

        const status = elemento(

            'small',

            'environment-status',

            selecionado ? 'Em uso' : 'Ativo'

        );

        header.append(icone, status);

        const tipo = elemento(

            'small',

            'environment-type',

            nomeTipo(ambiente.tipo).toUpperCase()

        );

        const nome = elemento('h2', '', ambiente.nome);

        const perfis = elemento(

            'p',

            '',

            (ambiente.perfis || [])

                .map(nomePerfil)

                .join(' / ')

        );

        const permissoes = elemento(

            'p',

            '',

            `${ambiente.permissoes?.length || 0} permissões disponíveis`

        );

        const acoes = elemento(

            'div',

            'environment-card-actions'

        );

        if (possuiPermissao(ambiente, 'ambiente.visualizar')) {

            acoes.append(

                botao(

                    'Gerenciar',

                    'ambiente-secondary',

                    () => abrirGerenciamento(ambiente)

                )

            );

        }

        acoes.append(

            botao(

                selecionado

                    ? 'Acessar ambiente'

                    : 'Selecionar',

                'primary',

                () => {

                    session.selecionarAmbiente(

                        ambiente.idAmbiente

                    );

                    location.assign('dashboard.html');

                }

            )

        );

        card.append(

            header,

            tipo,

            nome,

            perfis,

            permissoes,

            acoes

        );

        return card;

    }

    // =========================================
    // CONSTRUIR CARDS INATIVOS
    // =========================================

    function criarCardInativo(ambiente) {

        const card = elemento(

            'article',

            'environment-card inactive'

        );

        const header = elemento(

            'div',

            'environment-card-header'

        );

        header.append(

            elemento(

                'span',

                'environment-card-icon',

                ambiente.tipo === 'EMPRESA' ? '▣' : '♙'

            ),

            elemento(

                'small',

                'environment-status inactive',

                'Inativo'

            )

        );

        const tipo = elemento(

            'small',

            'environment-type',

            nomeTipo(ambiente.tipo).toUpperCase()

        );

        const nome = elemento('h2', '', ambiente.nome);

        const descricao = elemento(

            'p',

            '',

            ambiente.descricao || 'Sem descrição.'

        );

        const data = elemento(

            'p',

            '',

            'Atualizado em: ' +

            formatarData(ambiente.dataAtualizacao)

        );

        const acoes = elemento(

            'div',

            'environment-card-actions'

        );

        acoes.append(

            botao(

                'Reativar ambiente',

                'primary',

                () => abrirConfirmacaoStatus(

                    ambiente,

                    'reativar'

                )

            )

        );

        card.append(

            header,

            tipo,

            nome,

            descricao,

            data,

            acoes

        );

        return card;

    }

    // =========================================
    // RENDERIZAR LISTAGEM
    // =========================================

    function renderizar() {

        const container = $('#environment-list');

        container.replaceChildren();

        const vazio = $('#empty-environments');

        vazio.hidden = true;

        if (abaAtual === 'inativos' && erroInativos) {

            const aviso = elemento(

                'p',

                'ambiente-message error',

                erroInativos

            );

            container.append(

                aviso,

                botao(

                    'Tentar novamente',

                    'ambiente-secondary',

                    () => location.reload()

                )

            );

            return;

        }

        if (abaAtual === 'inativos' && !inativosCarregados) {

            return;

        }

        const lista = abaAtual === 'ativos'

            ? ambientes

            : inativos;

        if (!lista.length) {

            vazio.hidden = false;

            $('#empty-title').textContent =

                abaAtual === 'ativos'

                    ? 'Nenhum ambiente ativo'

                    : 'Nenhum ambiente inativo';

            $('#empty-description').textContent =

                abaAtual === 'ativos'

                    ? 'Crie um ambiente ou reative um espaço existente.'

                    : 'Você não possui ambientes disponíveis para reativação.';

            $('#btn-empty-create').hidden =

                abaAtual !== 'ativos';

            return;

        }

        for (const ambiente of lista) {

            container.append(

                abaAtual === 'ativos'

                    ? criarCardAtivo(ambiente)

                    : criarCardInativo(ambiente)

            );

        }

    }

    // =========================================
    // CARREGAR INATIVOS
    // =========================================

    async function carregarInativos() {

        $('#environment-loading').hidden = false;

        try {

            const resultado = await api.listarAmbientesInativos();

            if (!Array.isArray(resultado)) {

                throw new Error(

                    'Resposta de ambientes inativos inválida.'

                );

            }

            inativos = resultado;

            inativosCarregados = true;

            erroInativos = null;

        } catch (erro) {

            if (erro.status === 401 || !api.obterSessao()) {

                session.logout();

                return;

            }

            erroInativos = erro.message;

        } finally {

            $('#environment-loading').hidden = true;

            atualizarIndicadores();

            renderizar();

        }

    }

    // =========================================
    // ALTERAR ABA
    // =========================================

    function selecionarAba(aba) {

        abaAtual = aba === 'inativos'

            ? 'inativos'

            : 'ativos';

        document.querySelectorAll('[data-tab]')

            .forEach(item => {

                const ativa = item.dataset.tab === abaAtual;

                item.classList.toggle('active', ativa);

                item.setAttribute(

                    'aria-pressed',

                    String(ativa)

                );

            });

        renderizar();

    }

    document.querySelectorAll('[data-tab]')

        .forEach(item => {

            item.addEventListener('click', () => {

                selecionarAba(item.dataset.tab);

            });

        });

    // =========================================
    // FORMULÁRIO DE AMBIENTE
    // =========================================

    function atualizarTipoFormulario() {

        const empresarial =

            modoFormulario === 'criar' &&

            $('#ambiente-tipo').value === 'EMPRESA';

        $('#nova-empresa').hidden = !empresarial;

        $('#nova-empresa').disabled = !empresarial;

    }

    $('#ambiente-tipo').addEventListener(

        'change',

        atualizarTipoFormulario

    );

    function abrirCriacao() {

        if (ocupado) return;

        modoFormulario = 'criar';

        contextoEdicao = null;

        $('#ambiente-form').reset();

        limparMensagem('#ambiente-form-message');

        $('#ambiente-modal-title').textContent =

            'Criar novo ambiente';

        $('#campo-tipo').hidden = false;

        $('#ambiente-tipo').disabled = false;

        $('#ambiente-tipo').value = 'AUTONOMO';

        $('#ambiente-fuso').value = 'America/Maceio';

        $('#btn-salvar-ambiente').textContent =

            'Criar ambiente';

        atualizarTipoFormulario();

        abrirModal('ambiente-modal');

    }

    $('#btn-novo-ambiente').addEventListener(

        'click',

        abrirCriacao

    );

    $('#btn-empty-create').addEventListener(

        'click',

        abrirCriacao

    );

    function abrirEdicao() {

        if (!detalhesAmbiente || !ambienteGerenciado) return;

        if (!possuiPermissao(

            ambienteGerenciado,

            'ambiente.editar'

        )) return;

        modoFormulario = 'editar';

        contextoEdicao = {

            id: detalhesAmbiente.idAmbiente,

            versao: detalhesAmbiente.versao

        };

        $('#ambiente-form').reset();

        limparMensagem('#ambiente-form-message');

        $('#ambiente-modal-title').textContent =

            'Editar ambiente';

        $('#campo-tipo').hidden = true;

        $('#ambiente-tipo').disabled = true;

        $('#ambiente-nome').value =

            detalhesAmbiente.nome;

        $('#ambiente-descricao').value =

            detalhesAmbiente.descricao || '';

        $('#ambiente-fuso').value =

            detalhesAmbiente.fusoHorario || 'America/Maceio';

        $('#btn-salvar-ambiente').textContent =

            'Salvar alterações';

        atualizarTipoFormulario();

        abrirModal('ambiente-modal');

    }

    $('#btn-editar-ambiente').addEventListener(

        'click',

        abrirEdicao

    );

    // =========================================
    // SALVAR AMBIENTE
    // =========================================

    $('#ambiente-form').addEventListener(

        'submit',

        async evento => {

            evento.preventDefault();

            if (ocupado) return;

            limparMensagem('#ambiente-form-message');

            const form = new FormData(evento.currentTarget);

            const payload = {

                nome: String(form.get('nome') || '').trim(),

                descricao: textoOpcional(form.get('descricao')),

                fusoHorario: form.get('fusoHorario')

            };

            await executar(

                $('#btn-salvar-ambiente'),

                'Salvando...',

                async () => {

                    try {

                        if (modoFormulario === 'criar') {

                            payload.tipo = form.get('tipo');

                            if (payload.tipo === 'EMPRESA') {

                                payload.razaoSocial =

                                    textoOpcional(form.get('razaoSocial'));

                                payload.nomeFantasia =

                                    textoOpcional(form.get('nomeFantasia'));

                                payload.cnpj =

                                    normalizarCnpj(form.get('cnpj'));

                                payload.telefoneEmpresa =

                                    somenteDigitos(

                                        form.get('telefoneEmpresa')

                                    ) || null;

                            }

                            const resultado =

                                await api.criarAmbiente(payload);

                            atualizarPagina(

                                resultado?.mensagem ||

                                'Ambiente criado com sucesso.'

                            );

                        } else {

                            if (!contextoEdicao) {

                                throw new Error(

                                    'Ambiente indisponível para edição.'

                                );

                            }

                            payload.versao = contextoEdicao.versao;

                            const resultado =

                                await api.atualizarAmbiente(

                                    contextoEdicao.id,

                                    payload

                                );

                            atualizarPagina(

                                resultado?.mensagem ||

                                'Ambiente atualizado com sucesso.'

                            );

                        }

                    } catch (erro) {

                        tratarErro(

                            erro,

                            '#ambiente-form-message'

                        );

                    }

                }

            );

        }

    );

    // =========================================
    // GERENCIAR AMBIENTE
    // =========================================

    function adicionarInfo(titulo, valor) {

        const bloco = elemento('div');

        bloco.append(

            elemento('dt', '', titulo),

            elemento('dd', '', String(valor ?? 'Não informado'))

        );

        $('#gerenciar-info').append(bloco);

    }

    async function abrirGerenciamento(ambiente) {

        if (carregandoGerenciamento || ocupado) return;

        carregandoGerenciamento = true;

        ambienteGerenciado = ambiente;

        detalhesAmbiente = null;

        limparMensagem('#gerenciar-message');

        $('#gerenciar-nome').textContent = ambiente.nome;

        $('#gerenciar-info').replaceChildren();

        $('#gerenciar-perfis').replaceChildren();

        $('#gerenciar-permissoes').replaceChildren();

        $('#btn-editar-ambiente').hidden = true;

        $('#btn-dados-empresa').hidden = true;

        $('#btn-desativar-ambiente').hidden = true;

        adicionarInfo('Situação', 'Carregando informações...');

        abrirModal('gerenciar-modal');

        try {

            const detalhes =

                await api.obterDetalhesAmbiente(

                    ambiente.idAmbiente

                );

            if (!$('#gerenciar-modal').open) return;

            detalhesAmbiente = detalhes;

            // Utilizar permissões mais recentes da API.

            ambienteGerenciado = {

                ...ambiente,

                permissoes: detalhes.permissoes || []

            };

            $('#gerenciar-info').replaceChildren();

            adicionarInfo('Nome', detalhes.nome);

            adicionarInfo('Tipo', nomeTipo(detalhes.tipo));

            adicionarInfo('Status', detalhes.status);

            adicionarInfo('Descrição', detalhes.descricao);

            adicionarInfo('Fuso horário', detalhes.fusoHorario);

            adicionarInfo('Total de membros', detalhes.totalMembros);

            adicionarInfo(

                'Criado em',

                formatarData(detalhes.dataCriacao)

            );

            adicionarInfo(

                'Última atualização',

                formatarData(detalhes.dataAtualizacao)

            );

            adicionarInfo('Versão', detalhes.versao);

            for (const perfil of ambiente.perfis || []) {

                $('#gerenciar-perfis').append(

                    elemento(

                        'span',

                        'ambiente-tag',

                        nomePerfil(perfil)

                    )

                );

            }

            for (const permissao of detalhes.permissoes || []) {

                $('#gerenciar-permissoes').append(

                    elemento(

                        'span',

                        'ambiente-tag',

                        permissao

                    )

                );

            }

            $('#btn-editar-ambiente').hidden =

                !possuiPermissao(

                    ambienteGerenciado,

                    'ambiente.editar'

                );

            $('#btn-dados-empresa').hidden =

                detalhes.tipo !== 'EMPRESA' ||

                !possuiPermissao(

                    ambienteGerenciado,

                    'ambiente.visualizar'

                );

            $('#btn-desativar-ambiente').hidden =

                !proprietario(ambienteGerenciado);

        } catch (erro) {

            $('#gerenciar-info').replaceChildren();

            tratarErro(erro, '#gerenciar-message');

        } finally {

            carregandoGerenciamento = false;

        }

    }

    // =========================================
    // CONSTRUIR FORMULÁRIO EMPRESARIAL
    // =========================================

    function construirFormularioEmpresa(empresa, editavel) {

        const container = $('#empresa-fields');

        container.replaceChildren();

        for (const campo of camposEmpresa) {

            const label = elemento(

                'label',

                campo.full

                    ? 'ambiente-field full'

                    : 'ambiente-field'

            );

            label.append(

                document.createTextNode(

                    campo.label + (campo.required ? ' *' : '')

                )

            );

            const input = document.createElement('input');

            input.name = campo.nome;

            input.type = campo.type || 'text';

            input.value = empresa[campo.nome] ?? '';

            input.maxLength = campo.max || 200;

            input.required = campo.required === true;

            input.readOnly =

                campo.readonly === true || !editavel;

            if (campo.min) {

                input.minLength = campo.min;

            }

            label.append(input);

            container.append(label);

        }

    }

    // =========================================
    // CONSULTAR EMPRESA
    // =========================================

    $('#btn-dados-empresa').addEventListener(

        'click',

        async () => {

            if (!ambienteGerenciado || ocupado) return;

            const ambiente = ambienteGerenciado;

            await executar(

                $('#btn-dados-empresa'),

                'Carregando...',

                async () => {

                    try {

                        const empresa = await api.obterEmpresa(

                            ambiente.idAmbiente

                        );

                        empresaAtual = {

                            ...empresa,

                            idAmbiente: ambiente.idAmbiente

                        };

                        const editavel = possuiPermissao(

                            ambiente,

                            'ambiente.editar'

                        );

                        limparMensagem('#empresa-message');

                        construirFormularioEmpresa(

                            empresaAtual,

                            editavel

                        );

                        $('#btn-salvar-empresa').hidden =

                            !editavel;

                        abrirModal('empresa-modal');

                    } catch (erro) {

                        tratarErro(

                            erro,

                            '#gerenciar-message'

                        );

                    }

                }

            );

        }

    );

    // =========================================
    // SALVAR EMPRESA
    // =========================================

    $('#empresa-form').addEventListener(

        'submit',

        async evento => {

            evento.preventDefault();

            if (!empresaAtual || ocupado) return;

            if (!possuiPermissao(

                ambienteGerenciado,

                'ambiente.editar'

            )) return;

            limparMensagem('#empresa-message');

            const form = new FormData(evento.currentTarget);

            const payload = {

                versao: empresaAtual.versao

            };

            for (const campo of camposEmpresa) {

                if (campo.readonly) continue;

                payload[campo.nome] =

                    textoOpcional(form.get(campo.nome));

            }

            payload.uf = payload.uf?.toUpperCase() || null;

            payload.cep =

                somenteDigitos(payload.cep) || null;

            await executar(

                $('#btn-salvar-empresa'),

                'Salvando...',

                async () => {

                    try {

                        const resultado =

                            await api.atualizarEmpresa(

                                empresaAtual.idAmbiente,

                                payload

                            );

                        atualizarPagina(

                            resultado?.mensagem ||

                            'Dados empresariais atualizados.'

                        );

                    } catch (erro) {

                        tratarErro(erro, '#empresa-message');

                    }

                }

            );

        }

    );

    // =========================================
    // CONFIRMAR ALTERAÇÃO DE STATUS
    // =========================================

    function abrirConfirmacaoStatus(ambiente, acao) {

        if (ocupado) return;

        operacaoStatus = {

            id: ambiente.idAmbiente,

            versao: ambiente.versao,

            acao

        };

        const desativar = acao === 'desativar';

        $('#status-title').textContent = desativar

            ? 'Desativar ambiente'

            : 'Reativar ambiente';

        $('#status-description').textContent = desativar

            ? `Deseja desativar "${ambiente.nome}"? ` +

              'O acesso de todos os colaboradores será bloqueado. ' +

              'Os dados serão preservados.'

            : `Deseja reativar "${ambiente.nome}"? ` +

              'O acesso será restabelecido conforme os vínculos ' +

              'e permissões existentes.';

        const confirmar = $('#btn-confirmar-status');

        confirmar.className = desativar

            ? 'ambiente-danger'

            : 'primary';

        confirmar.textContent = desativar

            ? 'Confirmar desativação'

            : 'Confirmar reativação';

        limparMensagem('#status-message');

        abrirModal('status-modal');

    }

    $('#btn-desativar-ambiente').addEventListener(

        'click',

        () => {

            if (!detalhesAmbiente) return;

            if (!proprietario(ambienteGerenciado)) return;

            abrirConfirmacaoStatus(

                detalhesAmbiente,

                'desativar'

            );

        }

    );

    // =========================================
    // EXECUTAR ALTERAÇÃO DE STATUS
    // =========================================

    $('#btn-confirmar-status').addEventListener(

        'click',

        async () => {

            if (!operacaoStatus || ocupado) return;

            limparMensagem('#status-message');

            const operacao = { ...operacaoStatus };

            await executar(

                $('#btn-confirmar-status'),

                'Processando...',

                async () => {

                    try {

                        const desativar =

                            operacao.acao === 'desativar';

                        const resultado = desativar

                            ? await api.desativarAmbiente(

                                operacao.id,

                                operacao.versao

                            )

                            : await api.reativarAmbiente(

                                operacao.id,

                                operacao.versao

                            );

                        atualizarPagina(

                            resultado?.mensagem ||

                            'Status atualizado com sucesso.',

                            desativar ? 'inativos' : 'ativos'

                        );

                    } catch (erro) {

                        tratarErro(erro, '#status-message');

                    }

                }

            );

        }

    );

    // =========================================
    // INICIALIZAÇÃO DA PÁGINA
    // =========================================

    const mensagem = sessionStorage.getItem(FLASH_KEY);

    const abaSalva = sessionStorage.getItem(TAB_KEY);

    sessionStorage.removeItem(FLASH_KEY);

    sessionStorage.removeItem(TAB_KEY);

    if (mensagem) {

        mostrarMensagem('#ambiente-message', mensagem);

    }

    atualizarIndicadores();

    selecionarAba(abaSalva || 'ativos');

    await carregarInativos();

})();
