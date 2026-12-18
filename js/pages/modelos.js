// =============================================
// PRUMOGO! - FOURBYTE
// PrumoBuilder - Construtor de formulários
// =============================================

import {

    listarModelos,

    listarCatalogosModelos,

    obterModelo,

    salvarModelo,

    publicarModelo

} from '../services/modelos-api.js';

const $ = s => document.querySelector(s);

let ambiente;

let catalogos;

let modelos = [];

let atual = null;

let dadosEditor;

let somenteLeitura = false;

let alterado = false;

let ocupado = false;

// =========================================
// UTILITÁRIOS
// =========================================

function el(tag, texto, classe) {

    const elemento = document.createElement(tag);

    if (texto != null) {

        elemento.textContent = texto;

    }

    if (classe) {

        elemento.className = classe;

    }

    return elemento;

}

function botao(texto, acao, classe = 'icon-btn') {

    const b = el('button', texto, classe);

    b.type = 'button';

    b.onclick = async () => {

        if (ocupado) return;

        try {

            await acao();

        } catch (erro) {

            feedback(erro.message, true);

        }

    };

    return b;

}

function feedback(texto, erro = false, editor = false) {

    const destino = editor

        ? $('#editor-feedback')

        : $('#feedback');

    destino.textContent = texto;

    destino.classList.toggle('error', erro);

}

function marcarAlterado() {

    alterado = true;

    $('#publicar').disabled = true;

}

function textoTipo(valor) {

    const tipos = {

        TEXTO_CURTO: 'Texto curto',

        TEXTO_LONGO: 'Texto longo',

        NUMERO: 'Número',

        SIM_NAO: 'Sim / Não',

        CONFORMIDADE: 'Conformidade',

        ESCOLHA_UNICA: 'Escolha única',

        MULTIPLA_ESCOLHA: 'Múltipla escolha',

        DATA: 'Data',

        HORA: 'Hora',

        FOTO: 'Fotografia',

        ARQUIVO: 'Arquivo',

        LOCALIZACAO: 'Localização',

        CONFIRMACAO: 'Confirmação'

    };

    return tipos[valor] || valor;

}

// =========================================
// BIBLIOTECA DE MODELOS
// =========================================

async function carregarModelos() {

    modelos = await listarModelos(ambiente);

    $('#total-modelos').textContent = modelos.length;

    $('#modelos-publicados').textContent = modelos.filter(

        m => m.ultimaVersao?.status === 'PUBLICADO'

    ).length;

    $('#modelos-rascunhos').textContent = modelos.filter(

        m => m.ultimaVersao?.status === 'RASCUNHO'

    ).length;

    renderizarModelos();

}

function renderizarModelos() {

    const container = $('#modelos');

    container.replaceChildren();

    const busca = $('#busca-modelo').value.toLowerCase();

    const filtrados = modelos.filter(m =>

        `${m.nome} ${m.tipoInspecao} ${m.especialidade || ''}`

            .toLowerCase()

            .includes(busca)

    );

    if (!filtrados.length) {

        container.append(

            el('p', 'Nenhum modelo encontrado.', 'builder-vazio')

        );

        return;

    }

    for (const modelo of filtrados) {

        const card = el('article', null, 'modelo-card');

        card.append(

            el(
                'span',
                modelo.ultimaVersao?.status || 'SEM VERSÃO',
                'modelo-status'
            ),

            el('h3', modelo.nome),

            el('p', modelo.descricao || 'Sem descrição'),

            el(
                'p',
                modelo.especialidade || 'Multidisciplinar'
            ),

            el(
                'p',
                `Tipo: ${modelo.tipoInspecao}`
            ),

            el(
                'p',
                `Versões registradas: ${modelo.totalVersoes}`
            ),

            el(
                'small',
                modelo.origem === 'SISTEMA'
                    ? 'Modelo do sistema'
                    : 'Modelo personalizado'
            ),

            botao(

                'Abrir modelo',

                () => abrirModelo(modelo.idModelo),

                'primary'

            )

        );

        container.append(card);

    }

}

// =========================================
// NOVO MODELO
// =========================================

function novaPergunta() {

    return {

        titulo: '',

        descricao: '',

        textoAjuda: '',

        tipo: 'TEXTO_CURTO',

        unidade: '',

        valorMinimo: null,

        valorMaximo: null,

        obrigatoria: true,

        exigeEvidencia: false,

        quantidadeMinimaFotos: 0,

        permiteOcorrencia: true,

        opcoes: []

    };

}

function novaSecao() {

    return {

        titulo: '',

        descricao: '',

        perguntas: [novaPergunta()]

    };

}

function criarModelo() {

    atual = null;

    somenteLeitura = false;

    alterado = false;

    dadosEditor = {

        nome: '',

        idTipoInspecao: null,

        idEspecialidade: null,

        descricao: '',

        instrucoes: '',

        referenciaTecnica: '',

        versao: 0,

        secoes: [novaSecao()]

    };

    abrirEditor();

}

// =========================================
// CONSULTAR MODELO EXISTENTE
// =========================================

async function abrirModelo(idModelo, idVersao = null) {

    atual = await obterModelo(

        ambiente,

        idModelo,

        idVersao

    );

    somenteLeitura = !atual.podeEditar ||

        !atual.ultimaVersao;

    alterado = false;

    dadosEditor = structuredClone(atual);

    abrirEditor();

}

// =========================================
// ABRIR EDITOR
// =========================================

function abrirEditor() {

    $('#biblioteca').hidden = true;

    $('#editor').hidden = false;

    $('#editor-titulo').textContent =

        atual?.nome || 'Novo modelo de inspeção';

    $('#editor-status').textContent = atual

        ? `VERSÃO ${atual.numeroVersao} · ${atual.status}`

        : 'NOVO MODELO';

    $('#salvar-modelo').hidden = somenteLeitura;

    $('#nova-secao').hidden = somenteLeitura;

    $('#publicar').hidden =

        somenteLeitura ||

        atual?.status !== 'RASCUNHO';

    $('#publicar').disabled = alterado;

    $('#historico-label').hidden = !atual;

    const historico = $('#historico-versoes');

    historico.replaceChildren();

    for (const v of atual?.historico || []) {

        historico.add(

            new Option(

                `Versão ${v.numeroVersao} — ${v.status}`,

                v.idVersaoModelo

            )

        );

    }

    if (atual) {

        historico.value = atual.idVersaoModelo;

    }

    feedback('', false, true);

    renderizarIdentificacao();

    renderizarSecoes();

}

// =========================================
// CAMPOS DINÂMICOS
// =========================================

function campo(

    objeto,

    chave,

    titulo,

    tipo = 'text',

    opcoes = [],

    obrigatorio = false,

    completo = false,

    bloquear = false

) {

    const label = el('label', titulo + (obrigatorio ? ' *' : ''));

    let input;

    if (tipo === 'select') {

        input = el('select');

        input.add(new Option('Selecione', ''));

        for (const opcao of opcoes) {

            input.add(

                new Option(opcao.nome, opcao.id)

            );

        }

    } else if (tipo === 'textarea') {

        input = el('textarea');

        input.rows = 3;

    } else {

        input = el('input');

        input.type = tipo;

        if (tipo === 'number') {

            input.step = chave === 'quantidadeMinimaFotos'
                ? '1'
                : 'any';

            if (chave === 'quantidadeMinimaFotos') {

                input.min = 0;

                input.max = 100;

            }

        }

    }

    if (objeto[chave] !== null &&
        objeto[chave] !== undefined) {

        const valor = String(objeto[chave]);

        if (
            tipo === 'select' &&
            !Array.from(input.options).some(o => o.value === valor)
        ) {

            input.add(new Option('Classificação atual', valor));

        }

        input.value = valor;

    }

    input.required = obrigatorio;

    input.disabled = somenteLeitura || bloquear;

    if (completo) {

        label.classList.add('builder-completo');

    }

    input.oninput = () => {

        if (tipo === 'number' ||
            chave === 'idTipoInspecao' ||
            chave === 'idEspecialidade') {

            objeto[chave] = input.value === ''

                ? null

                : Number(input.value);

        } else {

            objeto[chave] = input.value;

        }

        marcarAlterado();

    };

    label.append(input);

    return label;

}

function checkbox(objeto, chave, titulo) {

    const label = el('label');

    const input = el('input');

    input.type = 'checkbox';

    input.checked = Boolean(objeto[chave]);

    input.disabled = somenteLeitura;

    input.onchange = () => {

        objeto[chave] = input.checked;

        marcarAlterado();

    };

    label.append(input, document.createTextNode(titulo));

    return label;

}

function renderizarIdentificacao() {

    const container = $('#editor-identificacao');

    container.replaceChildren(

        campo(dadosEditor, 'nome', 'Nome do modelo',
            'text', [], true, true),

        campo(dadosEditor, 'idTipoInspecao', 'Tipo de inspeção',
            'select', catalogos.tiposInspecao, true, false, !!atual),

        campo(dadosEditor, 'idEspecialidade', 'Especialidade',
            'select', catalogos.especialidades, false, false, !!atual),

        campo(dadosEditor, 'descricao', 'Descrição',
            'textarea', [], false, true),

        campo(dadosEditor, 'instrucoes', 'Instruções para o inspetor',
            'textarea', [], false, true),

        campo(dadosEditor, 'referenciaTecnica', 'Referências técnicas',
            'textarea', [], false, true)

    );

}

// =========================================
// RENDERIZAR SEÇÕES
// =========================================

function renderizarSecoes() {

    const container = $('#secoes');

    container.replaceChildren();

    dadosEditor.secoes.forEach((secao, indice) => {

        const bloco = el('article', null, 'builder-secao');

        const topo = el('div', null, 'secao-topo');

        topo.append(

            el('h3', `Seção ${indice + 1}`)

        );

        if (!somenteLeitura) {

            topo.append(

                botao('Remover seção', () => {

                    if (!confirm('Remover esta seção?')) return;

                    dadosEditor.secoes.splice(indice, 1);

                    marcarAlterado();

                    renderizarSecoes();

                })

            );

        }

        const camposSecao = el('div', null, 'builder-campos');

        camposSecao.append(

            campo(secao, 'titulo', 'Título da seção',
                'text', [], true, true),

            campo(secao, 'descricao', 'Descrição',
                'textarea', [], false, true)

        );

        bloco.append(topo, camposSecao);

        secao.perguntas.forEach((pergunta, posicao) => {

            bloco.append(

                renderizarPergunta(secao, pergunta, posicao)

            );

        });

        if (!somenteLeitura) {

            bloco.append(

                botao('+ Adicionar pergunta', () => {

                    secao.perguntas.push(novaPergunta());

                    marcarAlterado();

                    renderizarSecoes();

                }, 'primary adicionar-pergunta')

            );

        }

        container.append(bloco);

    });

}

// =========================================
// PERGUNTAS
// =========================================

function renderizarPergunta(secao, pergunta, indice) {

    const bloco = el('section', null, 'builder-pergunta');

    const topo = el('div', null, 'pergunta-topo');

    topo.append(

        el('h4', `Pergunta ${indice + 1}`)

    );

    if (!somenteLeitura) {

        topo.append(

            botao('Remover', () => {

                if (!confirm('Remover esta pergunta?')) return;

                secao.perguntas.splice(indice, 1);

                marcarAlterado();

                renderizarSecoes();

            })

        );

    }

    const camposPergunta = el('div', null, 'builder-campos');

    const tipo = campo(

        pergunta,

        'tipo',

        'Tipo de resposta',

        'select',

        catalogos.tiposPergunta.map(t => ({

            id: t,

            nome: textoTipo(t)

        })),

        true

    );

    tipo.querySelector('select').addEventListener('change', () => {

        if (!['ESCOLHA_UNICA', 'MULTIPLA_ESCOLHA'].includes(pergunta.tipo)) {

            pergunta.opcoes = [];

        }

        if (pergunta.tipo !== 'NUMERO') {

            pergunta.unidade = '';

            pergunta.valorMinimo = null;

            pergunta.valorMaximo = null;

        }

        renderizarSecoes();

    });

    camposPergunta.append(

        campo(pergunta, 'titulo', 'Pergunta',
            'text', [], true, true),

        tipo,

        campo(pergunta, 'descricao', 'Descrição',
            'textarea', [], false, true),

        campo(pergunta, 'textoAjuda', 'Orientação ao inspetor',
            'text', [], false, true)

    );

    if (pergunta.tipo === 'NUMERO') {

        camposPergunta.append(

            campo(pergunta, 'unidade', 'Unidade'),

            campo(pergunta, 'valorMinimo', 'Valor mínimo', 'number'),

            campo(pergunta, 'valorMaximo', 'Valor máximo', 'number')

        );

    }

    camposPergunta.append(

        campo(
            pergunta,
            'quantidadeMinimaFotos',
            'Quantidade mínima de fotos',
            'number'
        )

    );

    const checks = el('div', null, 'builder-checks');

    checks.append(

        checkbox(pergunta, 'obrigatoria', 'Obrigatória'),

        checkbox(pergunta, 'exigeEvidencia', 'Exigir evidência'),

        checkbox(pergunta, 'permiteOcorrencia', 'Permitir ocorrência')

    );

    bloco.append(topo, camposPergunta, checks);

    if (['ESCOLHA_UNICA', 'MULTIPLA_ESCOLHA'].includes(pergunta.tipo)) {

        bloco.append(renderizarOpcoes(pergunta));

    }

    return bloco;

}

// =========================================
// OPÇÕES DE RESPOSTA
// =========================================

function renderizarOpcoes(pergunta) {

    const bloco = el('div');

    bloco.append(el('h4', 'Opções de resposta'));

    pergunta.opcoes.forEach((opcao, indice) => {

        const item = el('div', null, 'builder-opcao');

        const campos = el('div', null, 'builder-campos');

        campos.append(

            campo(opcao, 'texto', 'Texto da opção', 'text', [], true),

            campo(opcao, 'valor', 'Valor interno', 'text', [], true)

        );

        const checks = el('div', null, 'builder-checks');

        checks.append(

            checkbox(opcao, 'geraAlerta', 'Gerar alerta'),

            checkbox(opcao, 'sugereOcorrencia', 'Sugerir ocorrência')

        );

        item.append(campos, checks);

        if (!somenteLeitura) {

            item.append(

                botao('Remover opção', () => {

                    pergunta.opcoes.splice(indice, 1);

                    marcarAlterado();

                    renderizarSecoes();

                })

            );

        }

        bloco.append(item);

    });

    if (!somenteLeitura) {

        bloco.append(

            botao('+ Adicionar opção', () => {

                pergunta.opcoes.push({

                    texto: '',

                    valor: '',

                    geraAlerta: false,

                    sugereOcorrencia: false

                });

                marcarAlterado();

                renderizarSecoes();

            })

        );

    }

    return bloco;

}

// =========================================
// SALVAR MODELO
// =========================================

$('#modelo-form').onsubmit = async evento => {

    evento.preventDefault();

    if (ocupado || somenteLeitura) return;

    ocupado = true;

    $('#salvar-modelo').disabled = true;

    try {

        const resultado = await salvarModelo(

            ambiente,

            atual?.idModelo || null,

            dadosEditor

        );

        alterado = false;

        await abrirModelo(resultado.idModelo);

        await carregarModelos();

        feedback(resultado.mensagem, false, true);

    } catch (erro) {

        feedback(erro.message, true, true);

    } finally {

        ocupado = false;

        $('#salvar-modelo').disabled = false;

    }

};

// =========================================
// PUBLICAR VERSÃO
// =========================================

$('#publicar').onclick = async () => {

    if (!atual || alterado || somenteLeitura || ocupado) return;

    if (!confirm(

        'Publicar a versão salva? Uma publicação deve ser revisada antes de ser utilizada em inspeções.'

    )) return;

    ocupado = true;

    $('#publicar').disabled = true;

    try {

        const resultado = await publicarModelo(

            ambiente,

            atual.idModelo,

            atual.idVersaoModelo,

            atual.versao

        );

        await abrirModelo(atual.idModelo);

        await carregarModelos();

        feedback(resultado.mensagem, false, true);

    } catch (erro) {

        feedback(erro.message, true, true);

    } finally {

        ocupado = false;

        $('#publicar').disabled = alterado;

    }

};

// =========================================
// EVENTOS DO EDITOR
// =========================================

$('#novo-modelo').onclick = () => {

    if (alterado && !confirm('Descartar alterações não salvas?')) {

        return;

    }

    criarModelo();

};

$('#nova-secao').onclick = () => {

    dadosEditor.secoes.push(novaSecao());

    marcarAlterado();

    renderizarSecoes();

};

$('#voltar').onclick = () => {

    if (ocupado) return;

    if (alterado && !confirm('Descartar alterações não salvas?')) {

        return;

    }

    alterado = false;

    $('#editor').hidden = true;

    $('#biblioteca').hidden = false;

};

$('#historico-versoes').onchange = async evento => {

    if (!atual || ocupado) return;

    if (alterado && !confirm('Descartar alterações não salvas?')) {

        evento.target.value = atual.idVersaoModelo;

        return;

    }

    try {

        await abrirModelo(

            atual.idModelo,

            evento.target.value

        );

    } catch (erro) {

        feedback(erro.message, true, true);

    }

};

$('#busca-modelo').oninput = renderizarModelos;

window.addEventListener('beforeunload', evento => {

    if (alterado) {

        evento.preventDefault();

        evento.returnValue = '';

    }

});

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

        catalogos = await listarCatalogosModelos(ambiente);

        $('#novo-modelo').hidden = !catalogos.podeCadastrar;

        await carregarModelos();

    } catch (erro) {

        feedback(erro.message, true);

    }

}

inicializar();