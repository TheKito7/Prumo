
/* =========================================================
   PRUMOGO! — PRUMOANALYTICS
   Motor de exportação de dados

   Arquivo: js/components/analytics-export.js
   FourByte
   ========================================================= */

/* =========================================================
   01 — CONFIGURAÇÕES
   ========================================================= */

   export const EXPORT_CONFIG = Object.freeze({

    separator: ";",

    encoding: "UTF-8",

    mimeType: "text/csv;charset=utf-8;",

    prefix: "PrumoGo_Analytics",

    unavailable: "N/D",

    lineBreak: "\r\n"

});

const numberFormatter = new Intl.NumberFormat("pt-BR", {

    useGrouping: false,

    maximumFractionDigits: 6

});

/* =========================================================
   02 — FUNÇÕES AUXILIARES
   ========================================================= */

function numeric(value) {

    if (
        value === null ||
        value === undefined ||
        value === "" ||
        typeof value === "boolean"
    ) {

        return null;

    }

    const result = Number(value);

    return Number.isFinite(result)
        ? result
        : null;

}

function normalizeArray(value) {

    return Array.isArray(value)
        ? value
        : [];

}

function normalizeText(value) {

    if (value === null || value === undefined) {

        return EXPORT_CONFIG.unavailable;

    }

    return String(value);

}

function formatNumber(value) {

    const number = numeric(value);

    return number === null

        ? EXPORT_CONFIG.unavailable

        : numberFormatter.format(number);

}

function formatPercentage(value) {

    const number = numeric(value);

    return number === null

        ? EXPORT_CONFIG.unavailable

        : `${numberFormatter.format(number)}%`;

}

function formatDateTime(value = new Date()) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return EXPORT_CONFIG.unavailable;

    }

    return new Intl.DateTimeFormat("pt-BR", {

        dateStyle: "short",

        timeStyle: "medium",

        timeZone: "UTC"

    }).format(date) + " UTC";

}

function formatDate(value) {

    if (!value) {

        return EXPORT_CONFIG.unavailable;

    }

    const text = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {

        const date = new Date(
            `${text}T00:00:00.000Z`
        );

        if (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === text
        ) {

            return text.split("-").reverse().join("/");

        }

    }

    return EXPORT_CONFIG.unavailable;

}

/* =========================================================
   03 — PROTEÇÃO CONTRA INJEÇÃO CSV
   ========================================================= */

/*
   Impede que textos provenientes do banco de dados
   sejam interpretados como fórmulas pelo Excel.

   Exemplos de entradas potencialmente perigosas:

   =FORMULA(...)
   +FORMULA(...)
   -FORMULA(...)
   @FORMULA(...)

   Valores numéricos legítimos são preservados.
*/

export function protegerCelulaCSV(value) {

    if (value === null || value === undefined) {

        return EXPORT_CONFIG.unavailable;

    }

    if (typeof value === "number") {

        return formatNumber(value);

    }

    if (typeof value === "boolean") {

        return value ? "Sim" : "Não";

    }

    let text = String(value);

    text = text.replace(/\u0000/g, "");

    const dangerousFormula =

        /^[\s\uFEFF]*[=+\-@]/u.test(text);

    const dangerousControl =

        /^[\t\r\n]/.test(text);

    if (dangerousFormula || dangerousControl) {

        text = "'" + text;

    }

    return text;

}

/* =========================================================
   04 — ESCAPAMENTO DAS CÉLULAS
   ========================================================= */

export function escaparCelulaCSV(

    value,

    separator = EXPORT_CONFIG.separator

) {

    const text = protegerCelulaCSV(value);

    const requiresQuotes =

        text.includes(separator) ||

        text.includes('"') ||

        text.includes("\n") ||

        text.includes("\r");

    if (!requiresQuotes) {

        return text;

    }

    return `"${text.replace(/"/g, '""')}"`;

}

/* =========================================================
   05 — CONVERSÃO PARA CSV
   ========================================================= */

export function gerarCSV(

    rows = [],

    options = {}

) {

    const separator =

        options.separator === ","

            ? ","

            : EXPORT_CONFIG.separator;

    const data = normalizeArray(rows);

    const content = data.map(row => {

        const cells = Array.isArray(row)

            ? row

            : [row];

        return cells

            .map(value => {

                return escaparCelulaCSV(

                    value,

                    separator

                );

            })

            .join(separator);

    }).join(EXPORT_CONFIG.lineBreak);

    /*
       BOM UTF-8 para melhorar a compatibilidade
       com caracteres acentuados no Excel.
    */

    return "\uFEFF" + content +

        EXPORT_CONFIG.lineBreak;

}

/* =========================================================
   06 — NOMES DOS ARQUIVOS
   ========================================================= */

function sanitizeFilename(value) {

    return String(value || "")

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .replace(/[^a-zA-Z0-9_-]/g, "_")

        .replace(/_+/g, "_")

        .replace(/^_+|_+$/g, "")

        .slice(0, 70);

}

export function gerarNomeArquivo(

    type = "Consolidado",

    environment = ""

) {

    const date = new Date()

        .toISOString()

        .replace(/[-:]/g, "")

        .replace("T", "_")

        .slice(0, 15);

    const parts = [

        EXPORT_CONFIG.prefix,

        sanitizeFilename(type),

        sanitizeFilename(environment),

        date

    ].filter(Boolean);

    return parts.join("_") + ".csv";

}

/* =========================================================
   07 — DOWNLOAD DO ARQUIVO
   ========================================================= */

export function baixarCSV(

    rows,

    filename,

    options = {}

) {

    const data = normalizeArray(rows);

    if (!data.length) {

        throw new Error(

            "Não existem dados disponíveis para exportação."

        );

    }

    const content = gerarCSV(data, options);

    const blob = new Blob(

        [content],

        {

            type: EXPORT_CONFIG.mimeType

        }

    );

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = filename ||

        gerarNomeArquivo();

    anchor.hidden = true;

    document.body.append(anchor);

    try {

        anchor.click();

    } finally {

        anchor.remove();

        /*
           Libera a URL temporária após o navegador
           iniciar o processamento do download.
        */

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

    }

    return {

        filename: anchor.download,

        linhas: data.length,

        bytes: blob.size

    };

}

/* =========================================================
   08 — METADADOS DA EXPORTAÇÃO
   ========================================================= */

/*
   Contrato interno:

   {
       ambiente: "Atlas Engenharia",
       inicio: "2026-10-01",
       fim: "2026-12-28",
       atualizadoEm: "...",
       filtros: [
           {
               label: "Estrutura",
               description: "Edifício Horizonte"
           }
       ]
   }
*/

export function criarMetadadosExportacao(

    metadata = {}

) {

    const rows = [

        ["PRUMOGO! — PRUMOANALYTICS"],

        ["Solução", "FourByte"],

        ["Ambiente", normalizeText(metadata.ambiente)],

        ["Exportado em", formatDateTime()],

        [

            "Dados atualizados em",

            metadata.atualizadoEm

                ? formatDateTime(metadata.atualizadoEm)

                : EXPORT_CONFIG.unavailable

        ],

        [

            "Data inicial",

            formatDate(metadata.inicio)

        ],

        [

            "Data final",

            formatDate(metadata.fim)

        ],

        ["Referência temporal", "UTC"],

        [

            "Metodologia",

            "Registros criados no período e respectivas situações atuais."

        ],

        [

            "Escopo",

            "Dados autorizados disponibilizados pela API."

        ],

        [

            "Legenda",

            "N/D significa não disponível ou não calculável."

        ],

        [

            "Observação",

            "Os indicadores não representam uma fotografia histórica nem certificam a segurança das estruturas."

        ],

        []

    ];

    const filters = normalizeArray(

        metadata.filtros

    );

    rows.push(["FILTROS APLICADOS"]);

    rows.push(["Filtro", "Valor"]);

    if (filters.length) {

        filters.forEach(filter => {

            rows.push([

                normalizeText(filter.label),

                normalizeText(

                    filter.description ??

                    filter.value

                )

            ]);

        });

    } else {

        rows.push([

            "Filtros adicionais",

            "Nenhum"

        ]);

    }

    rows.push([]);

    return rows;

}

/* =========================================================
   09 — EXPORTAÇÃO DOS INDICADORES
   ========================================================= */

/*
   Contrato interno:

   [
       {
           categoria: "Inspeções",
           label: "Taxa de conclusão",
           value: 60,
           type: "percent",
           numerator: 12,
           denominator: 20,
           methodology: "Finalizadas / não canceladas"
       }
   ]

   Percentuais devem estar na escala de 0 a 100.

   Os valores são fornecidos pelo dashboard.js
   a partir das respostas autorizadas da API.
*/

export function criarLinhasIndicadores(

    indicators = []

) {

    const items = normalizeArray(indicators);

    const rows = [

        ["INDICADORES ANALÍTICOS"],

        [

            "Categoria",

            "Indicador",

            "Resultado",

            "Unidade",

            "Numerador",

            "Denominador",

            "Metodologia"

        ]

    ];

    items.forEach(item => {

        let value;

        let unit;

        switch (item.type) {

            case "percent":

                value = formatPercentage(

                    item.value

                );

                unit = "%";

                break;

            case "days":

                value = numeric(item.value);

                unit = "dias";

                break;

            case "text":

                value = normalizeText(

                    item.value

                );

                unit = item.unit || "";

                break;

            case "number":

            default:

                value = numeric(item.value);

                unit = item.unit || "registros";

                break;

        }

        rows.push([

            item.categoria || "Geral",

            normalizeText(item.label),

            value,

            unit,

            numeric(item.numerator),

            numeric(item.denominator),

            normalizeText(item.methodology)

        ]);

    });

    if (!items.length) {

        rows.push([

            "Nenhum indicador disponível."

        ]);

    }

    rows.push([]);

    return rows;

}

/* =========================================================
   10 — EXPORTAÇÃO DA EVOLUÇÃO TEMPORAL
   ========================================================= */

/*
   Contrato interno:

   [
       {
           key: "2026-12",
           label: "Dez/2026",
           inspecoes: 10,
           ocorrencias: 5,
           intervencoes: 3
       }
   ]
*/

const TEMPORAL_COLUMNS = Object.freeze([

    {

        key: "inspecoes",

        label: "Inspeções"

    },

    {

        key: "ocorrencias",

        label: "Ocorrências"

    },

    {

        key: "intervencoes",

        label: "Intervenções"

    }

]);

export function criarLinhasEvolucao(

    temporal = [],

    series = TEMPORAL_COLUMNS

) {

    const items = normalizeArray(temporal);

    const columns = normalizeArray(series);

    const rows = [

        ["EVOLUÇÃO TEMPORAL"],

        [

            "Competência",

            "Período",

            ...columns.map(column => column.label)

        ]

    ];

    items.forEach(item => {

        rows.push([

            normalizeText(item.key),

            normalizeText(item.label),

            ...columns.map(column => {

                return numeric(item[column.key]);

            })

        ]);

    });

    if (!items.length) {

        rows.push([

            "Nenhum registro no período selecionado."

        ]);

    }

    rows.push([]);

    return rows;

}

/* =========================================================
   11 — EXPORTAÇÃO DAS DISTRIBUIÇÕES
   ========================================================= */

/*
   Contrato interno:

   [
       {
           key: "inspecoes",
           title: "Situação das inspeções",
           visible: true,
           items: [
               {
                   key: "FINALIZADA",
                   label: "Finalizadas",
                   value: 12
               }
           ]
       }
   ]
*/

export function criarLinhasDistribuicoes(

    distributions = []

) {

    const items = normalizeArray(distributions);

    const rows = [

        ["DISTRIBUIÇÕES ANALÍTICAS"]

    ];

    let included = 0;

    items.forEach(distribution => {

        if (distribution.visible === false) {

            return;

        }

        const categories = normalizeArray(

            distribution.items

        );

        if (distribution.type === "gauge") {

            return;

        }

        included++;

        const values = categories.map(item => {

            return numeric(item.value);

        });

        /*
           Somente calcula participações quando
           todas as categorias possuem valores válidos.
        */

        const complete =

            values.length > 0 &&

            values.every(value => {

                return value !== null && value >= 0;

            });

        const total = complete

            ? values.reduce(

                (sum, value) => sum + value,

                0

            )

            : null;

        rows.push([]);

        rows.push([

            normalizeText(distribution.title)

        ]);

        rows.push([

            "Código",

            "Categoria",

            "Quantidade",

            "Participação"

        ]);

        categories.forEach(item => {

            const value = numeric(item.value);

            const percentage =

                total !== null &&

                total > 0 &&

                value !== null

                    ? (value / total) * 100

                    : null;

            rows.push([

                normalizeText(item.key),

                normalizeText(item.label),

                value,

                formatPercentage(percentage)

            ]);

        });

        if (!categories.length) {

            rows.push([

                "Nenhum registro disponível."

            ]);

        } else {

            rows.push([

                "",

                "Total",

                total,

                total !== null && total > 0

                    ? "100%"

                    : EXPORT_CONFIG.unavailable

            ]);

        }

    });

    if (!included) {

        rows.push([

            "Nenhuma distribuição disponível."

        ]);

    }

    rows.push([]);

    return rows;

}

/* =========================================================
   12 — EXPORTAÇÃO DOS COMPARATIVOS
   ========================================================= */

const RANKING_COLUMNS = Object.freeze([

    {

        key: "inspecoes",

        label: "Inspeções"

    },

    {

        key: "ocorrencias",

        label: "Ocorrências"

    },

    {

        key: "intervencoes",

        label: "Intervenções"

    }

]);

/*
   Contrato interno:

   [
       {
           idEstrutura: "...",
           codigo: "EST-2026-000001",
           nome: "Edifício Horizonte",
           inspecoes: 10,
           ocorrencias: 4,
           intervencoes: 2
       }
   ]
*/

export function criarLinhasComparativo(

    structures = [],

    columns = RANKING_COLUMNS

) {

    const items = normalizeArray(structures);

    const indicators = normalizeArray(columns);

    const rows = [

        ["COMPARAÇÃO POR ESTRUTURA"],

        [

            "Código da estrutura",

            "Estrutura",

            ...indicators.map(item => item.label)

        ]

    ];

    items.forEach(item => {

        rows.push([

            normalizeText(item.codigo),

            normalizeText(

                item.nome ||

                item.nomeEstrutura

            ),

            ...indicators.map(indicator => {

                return numeric(item[indicator.key]);

            })

        ]);

    });

    if (!items.length) {

        rows.push([

            "Nenhuma estrutura disponível."

        ]);

    }

    rows.push([]);

    return rows;

}

/* =========================================================
   13 — EXPORTAÇÃO TABULAR GENÉRICA
   ========================================================= */

/*
   Permite exportar outras tabelas autorizadas
   sem depender de um novo módulo de exportação.

   As colunas precisam ser explicitamente definidas.

   Nenhuma propriedade adicional do objeto é
   exportada automaticamente.
*/

export function criarLinhasTabela({

    title = "Dados analíticos",

    columns = [],

    rows = []

} = {}) {

    const fields = normalizeArray(columns);

    const records = normalizeArray(rows);

    const result = [

        [title],

        fields.map(column => column.label)

    ];

    records.forEach(record => {

        result.push(

            fields.map(column => {

                const value = record[column.key];

                if (typeof column.format === "function") {

                    return column.format(value);

                }

                if (column.numeric) {

                    return numeric(value);

                }

                return normalizeText(value);

            })

        );

    });

    if (!records.length) {

        result.push([

            "Nenhum registro disponível."

        ]);

    }

    result.push([]);

    return result;

}

/* =========================================================
   14 — EXPORTAÇÃO CONSOLIDADA
   ========================================================= */

/*
   O dashboard.js fornecerá um snapshot dos
   resultados efetivamente apresentados ao usuário.

   Módulos indisponíveis por permissão devem
   ser omitidos do snapshot.
*/

export function criarExportacaoConsolidada(

    snapshot = {}

) {

    const rows = criarMetadadosExportacao(

        snapshot.metadata

    );

    if (Array.isArray(snapshot.indicators)) {

        rows.push(

            ...criarLinhasIndicadores(

                snapshot.indicators

            )

        );

    }

    if (Array.isArray(snapshot.temporal)) {

        rows.push(

            ...criarLinhasEvolucao(

                snapshot.temporal,

                snapshot.temporalSeries

            )

        );

    }

    if (Array.isArray(snapshot.distributions)) {

        rows.push(

            ...criarLinhasDistribuicoes(

                snapshot.distributions

            )

        );

    }

    if (Array.isArray(snapshot.structures)) {

        rows.push(

            ...criarLinhasComparativo(

                snapshot.structures,

                snapshot.rankingColumns

            )

        );

    }

    rows.push([

        "FIM DA EXPORTAÇÃO"

    ]);

    rows.push([

        "PrumoGo! — Inspecione. Registre. Acompanhe. Evolua."

    ]);

    return rows;

}

/* =========================================================
   15 — TIPOS DE EXPORTAÇÃO
   ========================================================= */

export const EXPORT_TYPES = Object.freeze({

    consolidated: {

        label: "Painel consolidado",

        filename: "Consolidado"

    },

    indicators: {

        label: "Indicadores analíticos",

        filename: "Indicadores"

    },

    temporal: {

        label: "Evolução temporal",

        filename: "Evolucao"

    },

    distributions: {

        label: "Distribuições",

        filename: "Distribuicoes"

    },

    structures: {

        label: "Comparativo por estrutura",

        filename: "Estruturas"

    }

});

/* =========================================================
   16 — DISPONIBILIDADE DAS EXPORTAÇÕES
   ========================================================= */

export function obterExportacoesDisponiveis(

    snapshot

) {

    if (!snapshot || typeof snapshot !== "object") {

        return [];

    }

    const result = [];

    if (Array.isArray(snapshot.indicators)) {

        result.push("indicators");

    }

    if (Array.isArray(snapshot.temporal)) {

        result.push("temporal");

    }

    if (Array.isArray(snapshot.distributions)) {

        const available = snapshot.distributions.some(

            item => item.visible !== false &&

                item.type !== "gauge"

        );

        if (available) {

            result.push("distributions");

        }

    }

    if (Array.isArray(snapshot.structures)) {

        result.push("structures");

    }

    if (result.length) {

        result.unshift("consolidated");

    }

    return result;

}

/* =========================================================
   17 — EXPORTAÇÃO PRINCIPAL
   ========================================================= */

export function exportarAnalytics(

    snapshot,

    type = "consolidated"

) {

    if (!snapshot) {

        throw new Error(

            "Consulte os indicadores antes de exportar."

        );

    }

    const available = obterExportacoesDisponiveis(

        snapshot

    );

    if (!available.includes(type)) {

        throw new Error(

            "Esta exportação não está disponível."

        );

    }

    const configuration = EXPORT_TYPES[type];

    let rows;

    if (type === "consolidated") {

        rows = criarExportacaoConsolidada(

            snapshot

        );

    } else {

        rows = criarMetadadosExportacao(

            snapshot.metadata

        );

        switch (type) {

            case "indicators":

                rows.push(

                    ...criarLinhasIndicadores(

                        snapshot.indicators

                    )

                );

                break;

            case "temporal":

                rows.push(

                    ...criarLinhasEvolucao(

                        snapshot.temporal,

                        snapshot.temporalSeries

                    )

                );

                break;

            case "distributions":

                rows.push(

                    ...criarLinhasDistribuicoes(

                        snapshot.distributions

                    )

                );

                break;

            case "structures":

                rows.push(

                    ...criarLinhasComparativo(

                        snapshot.structures,

                        snapshot.rankingColumns

                    )

                );

                break;

        }

    }

    const filename = gerarNomeArquivo(

        configuration.filename,

        snapshot.metadata?.ambiente

    );

    return baixarCSV(rows, filename);

}

/* =========================================================
   18 — CONTROLADOR DE EXPORTAÇÃO
   ========================================================= */

export class AnalyticsExport {

    constructor(configuration = {}) {

        this.snapshot = null;

        this.busy = false;

        this.onSuccess = configuration.onSuccess;

        this.onError = configuration.onError;

        this.button = document.getElementById(

            configuration.buttonId ||

            "analytics-exportar"

        );

        this.select = document.getElementById(

            configuration.selectId ||

            "analytics-export-type"

        );

        this.feedback = document.getElementById(

            configuration.feedbackId ||

            "analytics-export-feedback"

        );

        this.initialized = false;

        this.clickHandler = () => {

            this.exportar();

        };

    }

    /* =====================================================
       19 — INICIALIZAÇÃO
       ===================================================== */

    inicializar() {

        if (this.initialized) {

            return this;

        }

        this.initialized = true;

        if (this.button) {

            this.button.addEventListener(

                "click",

                this.clickHandler

            );

        }

        this.atualizarInterface();

        return this;

    }

    /* =====================================================
       20 — ATUALIZAÇÃO DOS DADOS
       ===================================================== */

    definirDados(snapshot) {

        /*
           Mantém uma cópia independente dos dados
           apresentados no último resultado aplicado.

           O snapshot deve conter apenas dados simples,
           sem funções, tokens ou objetos de sessão.
        */

        this.snapshot = snapshot

            ? structuredClone(snapshot)

            : null;

        this.limparFeedback();

        this.atualizarInterface();

    }

    limparDados() {

        this.snapshot = null;

        this.limparFeedback();

        this.atualizarInterface();

    }

    /* =====================================================
       21 — CONTROLE DE CARREGAMENTO
       ===================================================== */

    definirCarregamento(busy) {

        this.busy = Boolean(busy);

        this.atualizarInterface();

    }

    /* =====================================================
       22 — OPÇÕES DE EXPORTAÇÃO
       ===================================================== */

    atualizarInterface() {

        const available = obterExportacoesDisponiveis(

            this.snapshot

        );

        if (this.button) {

            this.button.disabled =

                this.busy || !available.length;

        }

        if (this.select) {

            const previous = this.select.value;

            const fragment =

                document.createDocumentFragment();

            available.forEach(type => {

                const option =

                    document.createElement("option");

                option.value = type;

                option.textContent =

                    EXPORT_TYPES[type].label;

                fragment.append(option);

            });

            this.select.replaceChildren(fragment);

            if (available.includes(previous)) {

                this.select.value = previous;

            }

            this.select.disabled =

                this.busy || !available.length;

        }

    }

    /* =====================================================
       23 — FEEDBACK
       ===================================================== */

    exibirFeedback(message, error = false) {

        if (!this.feedback) {

            return;

        }

        this.feedback.hidden = false;

        this.feedback.textContent = message;

        this.feedback.classList.toggle(

            "is-error",

            error

        );

    }

    limparFeedback() {

        if (!this.feedback) {

            return;

        }

        this.feedback.hidden = true;

        this.feedback.textContent = "";

        this.feedback.classList.remove(

            "is-error"

        );

    }

    /* =====================================================
       24 — EXECUÇÃO DA EXPORTAÇÃO
       ===================================================== */

    exportar(type = null) {

        if (this.busy) {

            return null;

        }

        const selectedType =

            type ||

            this.select?.value ||

            "consolidated";

        this.limparFeedback();

        try {

            const result = exportarAnalytics(

                this.snapshot,

                selectedType

            );

            this.exibirFeedback(

                "Arquivo CSV gerado. Verifique os downloads do navegador."

            );

            if (typeof this.onSuccess === "function") {

                this.onSuccess(result);

            }

            return result;

        } catch (error) {

            const message = error?.message ||

                "Não foi possível exportar os dados.";

            this.exibirFeedback(

                message,

                true

            );

            if (typeof this.onError === "function") {

                this.onError(message);

            }

            return null;

        }

    }

    /* =====================================================
       25 — DESTRUIÇÃO
       ===================================================== */

    destruir() {

        if (this.button) {

            this.button.removeEventListener(

                "click",

                this.clickHandler

            );

        }

        this.snapshot = null;

        this.initialized = false;

        this.atualizarInterface();

    }

}

/* =========================================================
   26 — FUNÇÃO DE INICIALIZAÇÃO
   ========================================================= */

export function inicializarExportacaoAnalytics(

    configuration = {}

) {

    const controller = new AnalyticsExport(

        configuration

    );

    return controller.inicializar();

}

/* =========================================================
   FIM — PRUMOANALYTICS EXPORT ENGINE
   FOURBYTE
   ========================================================= */
