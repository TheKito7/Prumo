// =============================================
// PRUMOGO! - FOURBYTE
// Evidências do checklist de inspeção
// =============================================

import {

    listarAnexos,
    enviarAnexo,
    baixarAnexo

} from '../services/anexos-api.js';

import {

    salvarResposta,
    obterInspecao

} from '../services/inspecoes-api.js';

// =============================================
// COMPONENTES
// =============================================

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

function botao(texto, classe = 'icon-btn') {

    const elemento = el('button', texto, classe);

    elemento.type = 'button';

    return elemento;

}

// =============================================
// FORMATAR TAMANHO
// =============================================

function formatarTamanho(bytes) {

    if (!bytes) return '';

    if (bytes < 1024) {

        return `${bytes} B`;

    }

    if (bytes < 1024 * 1024) {

        return `${(bytes / 1024).toFixed(1)} KB`;

    }

    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;

}

// =============================================
// PAINEL DE EVIDÊNCIAS
// =============================================

export function criarPainelEvidencias(

    idPergunta,

    {

        ambiente,

        obterAtual,

        aoAtualizar,

        executar

    }

) {

    const painel = el(

        'section',

        null,

        'pg-evidencias'

    );

    const titulo = el('h4', 'Evidências');

    const resumo = el('p');

    const requisitos = el('p');

    const mensagem = el('p');

    mensagem.setAttribute('role', 'status');

    const input = el('input');

    input.type = 'file';

    input.accept = '.jpg,.jpeg,.png,.pdf';

    const enviar = botao(

        'Enviar evidência',

        'primary'

    );

    const consultar = botao('Consultar anexos');

    const controles = el(

        'div',

        null,

        'pg-evidencias-controles'

    );

    const lista = el(

        'div',

        null,

        'pg-evidencias-lista'

    );

    controles.append(

        input,

        enviar,

        consultar

    );

    painel.append(

        titulo,

        resumo,

        requisitos,

        controles,

        mensagem,

        lista

    );

    // =========================================
    // PERGUNTA ATUALIZADA
    // =========================================

    function perguntaAtual() {

        return obterAtual()

            ?.secoes

            ?.flatMap(s => s.perguntas)

            .find(p => p.idPergunta === idPergunta);

    }

    // =========================================
    // ATUALIZAR INTERFACE
    // =========================================

    function atualizar() {

        const inspecao = obterAtual();

        const pergunta = perguntaAtual();

        if (!inspecao || !pergunta) return;

        const evidencias = pergunta.evidencias || {};

        resumo.textContent =

            `${evidencias.fotos || 0} foto(s) · ` +

            `${evidencias.documentos || 0} documento(s)`;

        const exigencias = [];

        if (pergunta.tipo === 'FOTO') {

            exigencias.push('Fotografia');

        }

        if (pergunta.tipo === 'ARQUIVO') {

            exigencias.push('Documento PDF');

        }

        if (pergunta.exigeEvidencia) {

            exigencias.push('Evidência exigida');

        }

        if (pergunta.quantidadeMinimaFotos > 0) {

            exigencias.push(

                `Mínimo de ${pergunta.quantidadeMinimaFotos} foto(s)`

            );

        }

        requisitos.textContent =

            exigencias.join(' · ');

        const respostaExiste =

            Boolean(pergunta.resposta?.idResposta);

        const respostaPorArquivo =

            ['FOTO', 'ARQUIVO'].includes(

                pergunta.tipo

            );

        const podeEnviar =

            inspecao.podeAnexar &&

            (

                respostaExiste ||

                (

                    respostaPorArquivo &&

                    inspecao.podeResponder

                )

            );

        input.hidden = !inspecao.podeAnexar;

        enviar.hidden = !inspecao.podeAnexar;

        input.disabled = !podeEnviar;

        enviar.disabled = !podeEnviar;

        consultar.hidden =

            !inspecao.podeVisualizarAnexos ||

            !respostaExiste;

        if (

            inspecao.podeAnexar &&

            !respostaExiste &&

            !respostaPorArquivo

        ) {

            mensagem.textContent =

                'Salve a resposta antes de adicionar evidências.';

        }

        painel.classList.toggle(

            'evidencia-pendente',

            exigencias.length > 0 &&

            evidencias.suficientes === false

        );

    }

    // =========================================
    // LISTAR ARQUIVOS
    // =========================================

    async function carregarAnexos() {

        lista.replaceChildren();

        const inspecao = obterAtual();

        const pergunta = perguntaAtual();

        const idResposta =

            pergunta?.resposta?.idResposta;

        if (!idResposta) return;

        const anexos = await listarAnexos(

            ambiente,

            inspecao.idInspecao,

            {

                idResposta

            }

        );

        if (!Array.isArray(anexos)) {

            throw new Error(

                'Resposta inválida ao consultar anexos.'

            );

        }

        if (anexos.length === 0) {

            lista.append(

                el('p', 'Nenhum anexo registrado.')

            );

            return;

        }

        for (const anexo of anexos) {

            const item = el(

                'article',

                null,

                'pg-evidencias-item'

            );

            const informacoes = el('div');

            informacoes.append(

                el(

                    'strong',

                    anexo.titulo ||

                    anexo.nomeArquivo ||

                    'Anexo'

                ),

                el(

                    'p',

                    [

                        anexo.tipo,

                        formatarTamanho(

                            anexo.tamanhoBytes

                        ),

                        anexo.statusArquivo

                    ]

                    .filter(Boolean)

                    .join(' · ')

                )

            );

            item.append(informacoes);

            if (

                ['RECEBIDO', 'VALIDADO'].includes(

                    anexo.statusArquivo

                )

            ) {

                const download = botao('Baixar');

                download.onclick = async () => {

                    try {

                        await baixarAnexo(

                            ambiente,

                            anexo

                        );

                    } catch (erro) {

                        mensagem.textContent =

                            erro.message;

                    }

                };

                item.append(download);

            }

            lista.append(item);

        }

    }

    // =========================================
    // ENVIAR ARQUIVO
    // =========================================

    enviar.onclick = async () => {

        try {

            await executar(async () => {

                const arquivo = input.files[0];

                if (!arquivo) {

                    throw new Error(

                        'Selecione um arquivo.'

                    );

                }

                if (

                    arquivo.size === 0 ||

                    arquivo.size > 20 * 1024 * 1024

                ) {

                    throw new Error(

                        'O arquivo deve possuir até 20 MB.'

                    );

                }

                const extensao = arquivo.name

                    .split('.')

                    .pop()

                    .toLowerCase();

                if (

                    !['jpg', 'jpeg', 'png', 'pdf']

                        .includes(extensao)

                ) {

                    throw new Error(

                        'Utilize arquivos JPG, PNG ou PDF.'

                    );

                }

                enviar.disabled = true;

                input.disabled = true;

                mensagem.textContent =

                    'Enviando evidência...';

                let inspecao = obterAtual();

                let pergunta = perguntaAtual();

                if (!inspecao.podeAnexar) {

                    throw new Error(

                        'Envio de evidências não permitido.'

                    );

                }

                // Criar a resposta para perguntas
                // do tipo FOTO ou ARQUIVO.

                if (!pergunta.resposta?.idResposta) {

                    if (

                        !['FOTO', 'ARQUIVO']

                            .includes(pergunta.tipo) ||

                        !inspecao.podeResponder

                    ) {

                        throw new Error(

                            'Salve a resposta primeiro.'

                        );

                    }

                    await salvarResposta(

                        ambiente,

                        inspecao.idInspecao,

                        idPergunta,

                        {

                            versao: inspecao.versao,

                            opcoes: []

                        }

                    );

                    inspecao = await obterInspecao(

                        ambiente,

                        inspecao.idInspecao

                    );

                    aoAtualizar(inspecao);

                    pergunta = perguntaAtual();

                }

                if (!pergunta.resposta?.idResposta) {

                    throw new Error(

                        'Não foi possível registrar a resposta.'

                    );

                }

                await enviarAnexo(

                    ambiente,

                    arquivo,

                    {

                        idInspecao:

                            inspecao.idInspecao,

                        idFormularioInspecao:

                            inspecao.idFormulario,

                        idResposta:

                            pergunta.resposta.idResposta,

                        tipo: extensao === 'pdf'

                            ? 'DOCUMENTO'

                            : 'FOTO',

                        finalidade: 'EVIDENCIA',

                        titulo: arquivo.name.slice(0, 200)

                    }

                );

                const atualizado = await obterInspecao(

                    ambiente,

                    inspecao.idInspecao

                );

                aoAtualizar(atualizado);

                input.value = '';

                lista.replaceChildren();

                mensagem.textContent =

                    'Evidência registrada com sucesso.';

            });

        } catch (erro) {

            mensagem.textContent = erro.message;

        } finally {

            atualizar();

        }

    };

    // =========================================
    // CONSULTAR ANEXOS
    // =========================================

    consultar.onclick = async () => {

        try {

            await executar(carregarAnexos);

        } catch (erro) {

            mensagem.textContent = erro.message;

        }

    };

    atualizar();

    return {

        elemento: painel,

        atualizar

    };

}