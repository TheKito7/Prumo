// =============================================
// PRUMOGO! - FOURBYTE
// Gestão e execução real de inspeções
// =============================================

import {

    listarInspecoes,
    listarCatalogosInspecoes,
    obterInspecao,
    
    criarInspecao,
    atualizarInspecao,
    salvarResposta,
    alterarStatusInspecao

} from '../services/inspecoes-api.js';

import {

    criarPainelEvidencias

} from '../components/inspecoes-evidencias.js';
import { possuiPermissao } from '../core/session.js';

import {
    abrirEquipeInspecao
} from './equipe-inspecao.js';

const $ = s => document.querySelector(s);

let ambiente;

let catalogos;

let inspecoes = [];

let atual = null;

let editando = false;

let ocupado = false;
const contexto = new URLSearchParams(location.search);
const idEstruturaContexto = contexto.get('idEstrutura');
const mesmoId = (a,b) => Boolean(a && b) && String(a).toLowerCase() === String(b).toLowerCase();
function voltarProntuario() {
    location.assign('estruturas.html?' + new URLSearchParams({idEstrutura:idEstruturaContexto,aba:'inspecoes'}));
}
function filtrarEstruturas(lista) {
    return (lista || []).filter(e => !idEstruturaContexto || mesmoId(e.idEstrutura,idEstruturaContexto));
}


const statusDisponiveis = [

    'RASCUNHO',

    'AGENDADA',

    'EM_ANDAMENTO',

    'AGUARDANDO_REVISAO',

    'EM_REVISAO',

    'CORRECAO_SOLICITADA',

    'FINALIZADA',

    'CANCELADA'

];

// =========================================
// UTILITÁRIOS
// =========================================

function el(tag, texto, classe) {

    const node = document.createElement(tag);

    if (texto != null) {

        node.textContent = texto;

    }

    if (classe) {

        node.className = classe;

    }

    return node;

}

function feedback(texto, erro = false, formulario = false) {

    const node = formulario

        ? $('#form-feedback')

        : $('#feedback');

    node.textContent = texto;

    node.classList.toggle('error', erro);

}

function botao(texto, acao, classe = 'icon-btn') {

    const node = el('button', texto, classe);

    node.type = 'button';

    node.onclick = async () => {

        if (ocupado) return;

        try {

            await acao();

        } catch (erro) {

            feedback(erro.message, true);

        }

    };

    return node;

}

function formatarStatus(valor) {

    const nomes = {

        RASCUNHO: 'Rascunho',

        AGENDADA: 'Agendada',

        EM_ANDAMENTO: 'Em andamento',

        AGUARDANDO_REVISAO: 'Aguardando revisão',

        EM_REVISAO: 'Em revisão',

        CORRECAO_SOLICITADA: 'Correção solicitada',

        FINALIZADA: 'Finalizada',

        CANCELADA: 'Cancelada'

    };

    return nomes[valor] || valor?.replaceAll('_', ' ');

}

function formatarData(valor) {

    if (!valor) return 'Não informada';

    const iso = /Z$|[+-]\d{2}:\d{2}$/.test(valor)

        ? valor

        : valor + 'Z';

    return new Date(iso).toLocaleString('pt-BR');

}

// =========================================
// LISTAGEM
// =========================================

async function carregar() {

    const lista = await listarInspecoes(ambiente);
    if (!Array.isArray(lista)) throw new Error('Formato inesperado na lista de inspeções.');
    inspecoes = lista.filter(e => !idEstruturaContexto || mesmoId(e.idEstrutura,idEstruturaContexto));

    $('#total-inspecoes').textContent = inspecoes.length;

    $('#total-agendadas').textContent = inspecoes.filter(

        i => i.status === 'AGENDADA'

    ).length;

    $('#total-andamento').textContent = inspecoes.filter(

        i => i.status === 'EM_ANDAMENTO'

    ).length;

    $('#total-finalizadas').textContent = inspecoes.filter(

        i => i.status === 'FINALIZADA'

    ).length;

    renderizar();

}

function cartao(i) {

    const card = el('article', null, 'inspecao-card');

    card.append(

        el(
            'span',
            i.prioridade,
            `inspecao-badge ${i.prioridade}`
        ),

        el('h3', i.titulo),

        el('p', i.estrutura),

        el('p', i.codigo || 'Sem código'),

        el('p', formatarStatus(i.status)),

        el('p', `Previsão: ${formatarData(i.dataPrevistaInicio)}`),

        botao(

            'Abrir inspeção',

            () => abrirInspecao(i.idInspecao),

            'primary'

        )

    );

    return card;

}

function renderizar() {

    const container = $('#inspecoes-registros');

    container.replaceChildren();
    const busca = $('#busca-inspecao').value.toLowerCase();

    const registros = inspecoes.filter(i =>

        `${i.titulo} ${i.codigo || ''} ${i.estrutura}`

            .toLowerCase()

            .includes(busca)

    );

    if ($('#modo-exibicao').value === 'lista') {

        const lista = el('div', null, 'inspecoes-lista');

        for (const i of registros) {

            lista.append(cartao(i));

        }

        if (!registros.length) {

            lista.append(el('p', 'Nenhuma inspeção cadastrada.'));

        }

        container.append(lista);

        return;

    }

    const quadro = el('div', null, 'inspecoes-quadro');

    for (const status of statusDisponiveis) {

        const coluna = el('section', null, 'inspecoes-coluna');

        const itens = registros.filter(i => i.status === status);

        coluna.append(

            el('h3', `${formatarStatus(status)} (${itens.length})`)

        );

        for (const i of itens) {

            coluna.append(cartao(i));

        }

        if (!itens.length) {

            coluna.append(

                el('p', 'Sem inspeções', 'inspecoes-vazio')

            );

        }

        quadro.append(coluna);

    }

    container.append(quadro);

}

// =========================================
// FORMULÁRIO DE PLANEJAMENTO
// =========================================

function campo(

    nome,

    titulo,

    tipo = 'text',

    valor = '',

    opcoes = [],

    obrigatorio = false,

    completo = false

) {

    const label = el(

        'label',

        titulo + (obrigatorio ? ' *' : '')

    );

    let input;

    if (tipo === 'select') {

        input = el('select');

        input.add(new Option('Selecione', ''));

        for (const o of opcoes) {

            input.add(new Option(o.nome, o.id));

        }

    } else if (tipo === 'textarea') {

        input = el('textarea');

        input.rows = 3;

        input.maxLength = 10000;

    } else {

        input = el('input');

        input.type = tipo;

        if (tipo === 'number') {

            input.step = 'any';

        }

    }

    input.name = nome;

    input.required = obrigatorio;

    input.value = valor ?? '';

    if (nome === 'codigo') {
        input.readOnly = true;
        input.placeholder = 'Gerado automaticamente ao salvar';
    }

    if (completo) {

        label.classList.add('campo-completo');

    }

    label.append(input);

    return label;

}

function dataLocal(valor) {

    if (!valor) return '';

    const iso = /Z$|[+-]\d{2}:\d{2}$/.test(valor)

        ? valor

        : valor + 'Z';

    const d = new Date(iso);

    const local = new Date(

        d.getTime() - d.getTimezoneOffset() * 60000

    );

    return local.toISOString().slice(0, 16);

}

function abrirPlanejamento(registro = null) {

    editando = Boolean(registro);

    const r = registro || {};

    const container = $('#inspecao-campos');

    container.replaceChildren();

    $('#dialog-titulo').textContent = editando

        ? 'Editar planejamento'

        : 'Nova inspeção';

    container.append(

        campo('titulo', 'Título da inspeção',

            'text', r.titulo, [], true, true)

    );

    container.append(campo('codigo', 'Código da inspeção', 'text', r.codigo));

    if (!editando) {

        container.append(

            campo(

                'idEstrutura',

                'Estrutura',

                'select',

                idEstruturaContexto || '',

                filtrarEstruturas(catalogos.estruturas).map(e => ({

                    id: e.idEstrutura,

                    nome: e.nome

                })),

                true

            ),

            campo(

                'idVersaoModelo',

                'Modelo publicado',

                'select',

                '',

                catalogos.modelos.map(m => ({

                    id: m.idVersaoModelo,

                    nome: `${m.titulo} — v${m.numeroVersao}`

                })),

                true,

                true

            ),

            campo(

                'natureza',

                'Natureza',

                'select',

                'INICIAL',

                catalogos.naturezas.map(n => ({

                    id: n,

                    nome: n

                })),

                true

            )

        );

    }

    container.append(

        campo(

            'prioridade',

            'Prioridade',

            'select',

            r.prioridade || 'NORMAL',

            catalogos.prioridades.map(p => ({

                id: p,

                nome: p

            })),

            true

        ),

        campo('dataPrevistaInicio', 'Início previsto',

            'datetime-local', dataLocal(r.dataPrevistaInicio)),

        campo('dataPrevistaFim', 'Fim previsto',

            'datetime-local', dataLocal(r.dataPrevistaFim)),

        campo('objetivo', 'Objetivo',

            'textarea', r.objetivo, [], false, true),

        campo('escopo', 'Escopo',

            'textarea', r.escopo, [], false, true),

        campo('metodologia', 'Metodologia',

            'textarea', r.metodologia, [], false, true),

        campo('limitacoes', 'Limitações',

            'textarea', r.limitacoes, [], false, true),

        campo('observacao', 'Observações',

            'textarea', r.observacao, [], false, true)

    );

    feedback('', false, true);

    $('#salvar-inspecao').disabled = false;

    if (!editando) {
        const estrutura = container.querySelector('[name="idEstrutura"]');
        const modelo = container.querySelector('[name="idVersaoModelo"]');
        const ferramentas = el('div', null, 'campo-completo');
        const aviso = el('p');
        aviso.setAttribute('role', 'status');

        function link(texto, href) {
            const a = el('a', texto, 'icon-btn');
            a.href = href;
            a.target = '_blank';
            // Páginas internas da mesma origem; preserva a sessão por aba.
            a.rel = 'opener';
            return a;
        }

        const aEstrutura = link('Cadastrar estrutura', 'estruturas.html');
        const aModelo = link('Abrir PrumoBuilder', 'modelos.html');

        function atualizarSelect(select, itens, nomeVazio) {
            const valor = select.value;
            select.replaceChildren(new Option(
                itens.length ? 'Selecione' : nomeVazio, ''
            ));
            for (const item of itens) {
                select.add(new Option(item.nome, item.id));
            }
            select.value = itens.some(item => item.id === valor) ? valor : '';
            select.disabled = itens.length === 0;
        }

        function atualizarDisponibilidade() {
            const estruturas = filtrarEstruturas(catalogos.estruturas);
            const modelos = catalogos.modelos || [];

            atualizarSelect(estrutura, estruturas.map(e => ({
                id: e.idEstrutura,
                nome: e.codigo ? e.nome + ' — ' + e.codigo : e.nome
            })), 'Nenhuma estrutura disponível');

            atualizarSelect(modelo, modelos.map(m => ({
                id: m.idVersaoModelo,
                nome: m.titulo + ' — v' + m.numeroVersao
            })), 'Nenhum modelo publicado');

            const mensagens = [];
            if (!estruturas.length) {
                mensagens.push('Cadastre uma estrutura ativa neste ambiente.');
            }
            if (!modelos.length) {
                mensagens.push('Publique uma versão no PrumoBuilder.');
            }
            if (!catalogos.podeAgendar) {
                mensagens.push('Você não possui permissão para criar inspeções.');
            }
            if (idEstruturaContexto && estruturas.length) estrutura.value = estruturas[0].idEstrutura;
            aviso.textContent = mensagens.join(' ');
            aviso.hidden = mensagens.length === 0;
            $('#salvar-inspecao').disabled =
                !estruturas.length || !modelos.length || !catalogos.podeAgendar;
        }

        const recarregar = botao('Atualizar opções', async () => {
            recarregar.disabled = true;
            $('#salvar-inspecao').disabled = true;
            ocupado = true;
            try {
                catalogos = await listarCatalogosInspecoes(ambiente);
                feedback('', false, true);
            } catch (erro) {
                feedback(erro.message, true, true);
            } finally {
                ocupado = false;
                recarregar.disabled = false;
                atualizarDisponibilidade();
            }
        });

        const acoes = el('div', null, 'inspecoes-acoes');
        acoes.append(aEstrutura, aModelo, recarregar);
        ferramentas.append(aviso, acoes);

        modelo.closest('label').after(ferramentas);
        atualizarDisponibilidade();
    }

    $('#inspecao-dialog').showModal();

}

$('#inspecao-form').onsubmit = async evento => {

    evento.preventDefault();

    if (ocupado) return;

    ocupado = true;

    $('#salvar-inspecao').disabled = true;

    try {

        const dados = Object.fromEntries(

            new FormData($('#inspecao-form'))

        );

        delete dados.codigo;
        if (!editando && idEstruturaContexto && !mesmoId(dados.idEstrutura,idEstruturaContexto)) {
            throw new Error('Selecione a estrutura do prontuário.');
        }

        if (!editando && (!catalogos.podeAgendar ||
            !dados.idEstrutura || !dados.idVersaoModelo)) {
            throw new Error('Selecione uma estrutura e um modelo publicado.');
        }

        for (const chave of Object.keys(dados)) {

            dados[chave] = dados[chave].trim() || null;

        }

        for (const campo of [

            'dataPrevistaInicio',

            'dataPrevistaFim'

        ]) {

            if (dados[campo]) {

                dados[campo] = new Date(dados[campo]).toISOString();

            }

        }

        let id;

        if (editando) {

            dados.versao = atual.versao;

            id = atual.idInspecao;

            await atualizarInspecao(

                ambiente, id, dados

            );

        } else {

            const resultado = await criarInspecao(

                ambiente, dados

            );

            id = resultado.idInspecao;

        }

        $('#inspecao-dialog').close();

        feedback('Inspeção salva com sucesso.');

        await carregar();

        await abrirInspecao(id);

    } catch (erro) {

        if ($('#inspecao-dialog').open) {

            feedback(erro.message, true, true);

        } else {

            feedback(erro.message, true);

        }

    } finally {

        ocupado = false;

        $('#salvar-inspecao').disabled = !editando &&
            (!catalogos.podeAgendar || !catalogos.estruturas?.length ||
             !catalogos.modelos?.length);

    }

};

// =========================================
// ABRIR EXECUÇÃO
// =========================================

async function abrirInspecao(idInspecao) {

    const registro = await obterInspecao(ambiente, idInspecao);
    if (!registro?.idInspecao) throw new Error('Inspeção indisponível.');
    if (idEstruturaContexto && !mesmoId(registro.idEstrutura,idEstruturaContexto)) throw new Error('Inspeção não pertence à estrutura selecionada.');
    atual = registro;

    $('#painel-inspecoes').hidden = true;

    $('#execucao').hidden = false;

    $('#execucao-titulo').textContent = atual.titulo;

    $('#execucao-status').textContent =

        formatarStatus(atual.status);

    $('#execucao-estrutura').textContent =

        `Estrutura: ${atual.estrutura}`;

    $('#execucao-modelo').textContent =

        `${atual.modelo} · Versão ${atual.numeroVersaoModelo}`;

    atualizarProgresso();

    renderizarAcoes();

    renderizarChecklist();

    renderizarHistorico();

    mostrarAba('checklist');

}

function atualizarProgresso() {

    $('#progresso-texto').textContent =

        `${atual.progresso}% · ${atual.totalRespondidas} de ${atual.totalPerguntas} perguntas respondidas`;

    $('#progresso-barra').style.width =

        `${atual.progresso}%`;

}

// =========================================
// AÇÕES DE STATUS
// =========================================

function renderizarAcoes() {

    const container = $('#acoes-inspecao');

    container.replaceChildren();

    if (!atual?.idInspecao) return;

// =============================================
// CENTRAL DE OCORRÊNCIAS
// =============================================

if (possuiPermissao('ocorrencia.visualizar')) container.append(
    botao('Ocorrências da inspeção', () => {

        const parametros = new URLSearchParams({
            idInspecao: atual.idInspecao
        });

        window.location.href =
            `ocorrencias.html?${parametros}`;

    })
);

if (atual.status === 'EM_ANDAMENTO' &&
    possuiPermissao('ocorrencia.visualizar') &&
    possuiPermissao('ocorrencia.cadastrar')) {

    container.append(
        botao('+ Registrar ocorrência', () => {

            const parametros = new URLSearchParams({
                idInspecao: atual.idInspecao,
                acao: 'nova'
            });

            window.location.href =
                `ocorrencias.html?${parametros}`;

        })
    );

}

    container.append(

        botao(
    
            'Equipe técnica',
    
            async () => {
    
                const id = atual.idInspecao;
    
                await abrirEquipeInspecao(
    
                    ambiente,
    
                    id,
    
                    () => abrirInspecao(id)
    
                );
    
            }
    
        )
    
    );
    if (atual.podeEditar) {

        container.append(

            botao(

                'Editar planejamento',

                () => abrirPlanejamento(atual)

            )

        );

    }

    const rotulos = {

        AGENDADA: 'Confirmar agendamento',

        EM_ANDAMENTO: 'Iniciar / retomar inspeção',

        AGUARDANDO_REVISAO: 'Enviar para revisão',

        EM_REVISAO: 'Iniciar revisão',

        CORRECAO_SOLICITADA: 'Solicitar correção',

        FINALIZADA: 'Finalizar inspeção',

        CANCELADA: 'Cancelar inspeção'

    };

    for (const status of (atual.acoes ?? [])) {

        container.append(

            botao(

                rotulos[status] || formatarStatus(status),

                () => mudarStatus(status),

                'primary'

            )

        );

    }

}

async function mudarStatus(status) {

    let motivo = null;

    if (['CANCELADA', 'CORRECAO_SOLICITADA'].includes(status)) {

        motivo = prompt('Informe o motivo:');

        if (!motivo?.trim()) return;

    }

    if (!confirm(`Alterar para ${formatarStatus(status)}?`)) {

        return;

    }

    ocupado = true;

    try {

        const resultado = await alterarStatusInspecao(

            ambiente,

            atual.idInspecao,

            status,

            motivo,

            atual.versao

        );

        await abrirInspecao(atual.idInspecao);

        await carregar();

        feedback(resultado.mensagem);

    } finally {

        ocupado = false;

    }

}

// =========================================
// CHECKLIST
// =========================================

function renderizarChecklist() {

    const container = $('#checklist');

    container.replaceChildren();

    for (const secao of atual.secoes) {

        const bloco = el('section', null, 'checklist-secao');

        bloco.append(

            el('h3', secao.titulo),

            el('p', secao.descricao || '')

        );

        for (const pergunta of secao.perguntas) {

            bloco.append(

                criarResposta(pergunta)

            );

        }

        container.append(bloco);

    }

}

// =========================================
// COMPONENTES DE RESPOSTA
// =========================================

async function executarEvidencia(acao) {
    if (ocupado) throw new Error('Aguarde a operação atual.');
    ocupado = true;
    try { return await acao(); }
    finally { ocupado = false; }
}

function criarResposta(p) {

    const bloco = el('article', null, 'checklist-pergunta');

    bloco.append(

        el('h4', p.titulo + (p.obrigatoria ? ' *' : '')),

        el('small', p.respondida ? 'Respondida' : 'Pendente'),

        el('p', p.descricao || ''),

        el('p', p.textoAjuda || '')

    );

    async function sincronizarPergunta() {
        atual = await obterInspecao(ambiente, atual.idInspecao);
        atualizarProgresso();
        const pergunta = atual.secoes.flatMap(s => s.perguntas)
            .find(q => q.idPergunta === p.idPergunta);
        bloco.querySelector('small').textContent = pergunta?.respondida
            ? 'Respondida' : 'Pendente';
        return pergunta;
    }

    const painel = () => criarPainelEvidencias(p.idPergunta, {
        ambiente,
        obterAtual: () => atual,
        aoAtualizar: sincronizarPergunta,
        executar: executarEvidencia
    });

    const r = p.resposta || {};

    const form = el('form');

    const campos = el('div', null, 'inspecoes-campos');

    switch (p.tipo) {

        case 'TEXTO_CURTO':

        case 'TEXTO_LONGO':

            campos.append(

                campo(

                    'valorTexto',

                    'Resposta',

                    p.tipo === 'TEXTO_LONGO' ? 'textarea' : 'text',

                    r.valorTexto,

                    [], true, true

                )

            );

            break;

        case 'NUMERO': {

            const label = campo(

                'valorNumero',

                `Valor ${p.unidade || ''}`,

                'number',

                r.valorNumero,

                [], true

            );

            const input = label.querySelector('input');

            if (p.valorMinimo != null) input.min = p.valorMinimo;

            if (p.valorMaximo != null) input.max = p.valorMaximo;

            campos.append(label);

            break;

        }

        case 'SIM_NAO':

        case 'CONFIRMACAO':

            campos.append(

                campo(

                    'valorBooleano',

                    'Resposta',

                    'select',

                    r.valorBooleano == null
                        ? ''
                        : String(r.valorBooleano),

                    [

                        { id: 'true', nome: 'Sim' },

                        { id: 'false', nome: 'Não' }

                    ],

                    true

                )

            );

            break;

        case 'DATA':

            campos.append(

                campo('valorData', 'Data',

                    'date', r.valorData, [], true)

            );

            break;

        case 'HORA':

            campos.append(

                campo('valorHora', 'Horário',

                    'time', r.valorHora?.slice(0, 5), [], true)

            );

            break;

        case 'CONFORMIDADE':

            campos.append(

                campo(

                    'conformidade',

                    'Avaliação',

                    'select',

                    r.conformidade,

                    [

                        { id: 'CONFORME', nome: 'Conforme' },

                        { id: 'NAO_CONFORME', nome: 'Não conforme' },

                        { id: 'NAO_APLICAVEL', nome: 'Não aplicável' },

                        { id: 'NAO_AVALIADO', nome: 'Não avaliado' }

                    ],

                    true

                )

            );

            break;

        case 'LOCALIZACAO':

            campos.append(

                campo('latitude', 'Latitude',

                    'number', r.latitude, [], true),

                campo('longitude', 'Longitude',

                    'number', r.longitude, [], true)

            );

            break;

        case 'ESCOLHA_UNICA':

        case 'MULTIPLA_ESCOLHA':

            for (const opcao of p.opcoes) {

                const label = el('label', null, 'checklist-opcao');

                const input = el('input');

                input.type = p.tipo === 'ESCOLHA_UNICA'

                    ? 'radio'

                    : 'checkbox';

                input.name = 'opcoes';

                input.value = opcao.idOpcaoResposta;

                input.checked = (r.opcoes || [])

                    .includes(opcao.idOpcaoResposta);

                label.append(

                    input,

                    document.createTextNode(opcao.texto)

                );

                campos.append(label);

            }

            break;

        case 'FOTO':

        case 'ARQUIVO':

            bloco.append(painel());

            return bloco;

        default:

            bloco.append(

                el('p', 'Tipo de resposta indisponível.')

            );

            return bloco;

    }

    campos.append(

        campo(

            'observacao',

            'Observações',

            'textarea',

            r.observacao,

            [], false, true

        )

    );

    form.append(campos);

    if (p.exigeEvidencia || p.quantidadeMinimaFotos > 0) {

        form.append(

            el('p', 'Esta pergunta exige evidências complementares.')

        );

    }

    if (!atual.podeResponder) {

        for (const input of form.elements) {

            input.disabled = true;

        }

    } else {

        const salvar = el('button', 'Salvar resposta', 'primary');

        salvar.type = 'submit';

        const mensagem = el('p');

        mensagem.setAttribute('role', 'status');

        form.append(salvar, mensagem);

        form.onsubmit = async evento => {

            evento.preventDefault();

            if (ocupado) return;

            ocupado = true;

            salvar.disabled = true;

            try {

                const dadosForm = new FormData(form);

                const dados = {};

                for (const chave of [

                    'valorTexto',

                    'valorNumero',

                    'valorData',

                    'valorHora',

                    'valorBooleano',

                    'conformidade',

                    'latitude',

                    'longitude',

                    'observacao'

                ]) {

                    if (!dadosForm.has(chave)) continue;

                    let valor = dadosForm.get(chave);

                    if (valor === '') valor = null;

                    if (

                        ['valorNumero', 'latitude', 'longitude']

                            .includes(chave) && valor !== null

                    ) {

                        valor = Number(valor);

                    }

                    if (chave === 'valorBooleano') {

                        valor = valor === null

                            ? null

                            : valor === 'true';

                    }

                    if (chave === 'valorHora' && valor?.length === 5) {

                        valor += ':00';

                    }

                    dados[chave] = valor;

                }

                dados.opcoes = dadosForm.getAll('opcoes');

                dados.versao = atual.versao;

                await salvarResposta(

                    ambiente,

                    atual.idInspecao,

                    p.idPergunta,

                    dados

                );

                await sincronizarPergunta();
                mensagem.textContent = 'Resposta salva.';

            } catch (erro) {

                mensagem.textContent = erro.message;

            } finally {

                ocupado = false;

                salvar.disabled = false;

            }

        };

    }

    bloco.append(form, painel());

    return bloco;

}

// =========================================
// HISTÓRICO
// =========================================

function renderizarHistorico() {

    const container = $('#historico');

    container.replaceChildren();

    for (const h of atual.historico) {

        const item = el(

            'article',

            null,

            'inspecao-historico'

        );

        item.append(

            el('strong', formatarStatus(h.statusNovo)),

            el('p', h.descricao),

            el('p', h.motivo || ''),

            el('small', h.usuario),

            el('p', formatarData(h.dataEvento))

        );

        container.append(item);

    }

}

function mostrarAba(aba) {

    $('#checklist').hidden = aba !== 'checklist';

    $('#historico').hidden = aba !== 'historico';

    $('#tab-checklist').classList.toggle(

        'active',

        aba === 'checklist'

    );

    $('#tab-historico').classList.toggle(

        'active',

        aba === 'historico'

    );

}

// =========================================
// EVENTOS
// =========================================

$('#nova-inspecao').onclick = async () => {

    try {

        catalogos = await listarCatalogosInspecoes(ambiente);

        abrirPlanejamento();

    } catch (erro) {

        feedback(erro.message, true);

    }

};

$('#fechar-inspecao').onclick = () =>

    !ocupado && $('#inspecao-dialog').close();

$('#cancelar-inspecao').onclick = () =>

    !ocupado && $('#inspecao-dialog').close();

$('#busca-inspecao').oninput = renderizar;

$('#modo-exibicao').onchange = renderizar;

$('#tab-checklist').onclick = () => mostrarAba('checklist');

$('#tab-historico').onclick = () => mostrarAba('historico');

$('#voltar-inspecoes').onclick = () => {

    if (ocupado) return;

    if (idEstruturaContexto) { voltarProntuario(); return; }
    atual = null;

    $('#execucao').hidden = true;

    $('#painel-inspecoes').hidden = false;

};

// =========================================
// INICIALIZAÇÃO
// =========================================

async function inicializar() {

    try {

        const sessao = await window.prumogoReady;

        if (!sessao) return;

        if (!sessao.ambiente) {

            throw new Error('Selecione um ambiente de trabalho.');

        }

        ambiente = sessao.ambiente.idAmbiente;

        catalogos = await listarCatalogosInspecoes(ambiente);

        $('#nova-inspecao').hidden = !catalogos.podeAgendar;

        await carregar();
        if (idEstruturaContexto) {
            const voltar = botao('← Voltar ao prontuário', voltarProntuario);
            $('#painel-inspecoes').prepend(voltar);
        }
        const id = contexto.get('idInspecao');
        if (id) {
            if (!inspecoes.some(e => mesmoId(e.idInspecao,id))) throw new Error('Inspeção indisponível no contexto selecionado.');
            await abrirInspecao(id);
        } else if (contexto.get('acao') === 'nova' && catalogos.podeAgendar && filtrarEstruturas(catalogos.estruturas).length) {
            abrirPlanejamento();
        }

    } catch (erro) {

        feedback(erro.message, true);

    }

}

inicializar();