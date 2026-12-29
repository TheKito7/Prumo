
/* =========================================================
   PRUMOGO! — PRUMOANALYTICS
   Motor de visualização gráfica
   Arquivo: js/components/analytics-charts.js
   ========================================================= */

/* =========================================================
   01 — IDENTIDADE VISUAL
   ========================================================= */

   export const ANALYTICS_COLORS = Object.freeze({

    primary: "#12334e",
    secondary: "#087e77",
    accent: "#10a39a",

    navyLight: "#496a80",
    tealLight: "#82bcb8",

    muted: "#607585",
    border: "#dce5eb",
    grid: "#e7edf1",

    background: "#f4f7fa",
    surface: "#ffffff",

    critical: "#b54747",
    warning: "#ad8237",

    palette: [
        "#12334e",
        "#087e77",
        "#496a80",
        "#82bcb8",
        "#a6b8c3",
        "#d0dce3"
    ]

});

/* =========================================================
   02 — CONTROLE DAS INSTÂNCIAS
   ========================================================= */

const charts = new Map();

const numberFormatter = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2
});

const percentFormatter = new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1
});

function resolveElement(target) {

    if (typeof target === "string") {
        return document.getElementById(target);
    }

    return target instanceof HTMLElement
        ? target
        : null;

}

function numeric(value) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const result = Number(value);

    return Number.isFinite(result)
        ? result
        : null;

}

function count(value) {

    const result = numeric(value);

    return result !== null && result >= 0
        ? result
        : null;

}

function formatNumber(value) {

    const result = numeric(value);

    return result === null
        ? "N/D"
        : numberFormatter.format(result);

}

function formatPercent(value) {

    const result = numeric(value);

    return result === null
        ? "N/D"
        : percentFormatter.format(result / 100);

}

function sum(values) {

    return values.reduce(
        (total, value) => total + (numeric(value) ?? 0),
        0
    );

}

function createElement(tag, className, content) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined && content !== null) {
        element.textContent = String(content);
    }

    return element;

}

function clearElement(element) {

    if (element) {
        element.replaceChildren();
    }

}

function reducedMotion() {

    return window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

}

export function chartJsDisponivel() {

    return typeof window.Chart === "function";

}

export function destruirGrafico(target) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    const chart = charts.get(element);

    if (chart) {

        chart.destroy();

        charts.delete(element);

    }

}

export function destruirTodosGraficos() {

    charts.forEach(chart => {

        chart.destroy();

    });

    charts.clear();

}

export function redimensionarGraficos() {

    requestAnimationFrame(() => {

        charts.forEach((chart, element) => {

            if (element.isConnected) {

                chart.resize();

            } else {

                chart.destroy();

                charts.delete(element);

            }

        });

    });

}

/* =========================================================
   03 — ÍCONES LINEARES
   ========================================================= */

const ICON_PATHS = Object.freeze({

    chart: `
        <path d="M3 3v18h18"/>
        <path d="M8 16v-5"/>
        <path d="M13 16V7"/>
        <path d="M18 16V4"/>
    `,

    expand: `
        <path d="M8 3H3v5"/>
        <path d="M16 3h5v5"/>
        <path d="M21 16v5h-5"/>
        <path d="M3 16v5h5"/>
    `,

    collapse: `
        <path d="M3 8h5V3"/>
        <path d="M21 8h-5V3"/>
        <path d="M16 21v-5h5"/>
        <path d="M8 21v-5H3"/>
    `,

    info: `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 11v5"/>
        <path d="M12 8h.01"/>
    `,

    filter: `
        <path d="M3 4h18l-7 8v7l-4 2v-9z"/>
    `,

    empty: `
        <path d="M4 4h16v16H4z"/>
        <path d="M8 15l3-3 2 2 3-4"/>
        <path d="M8 8h.01"/>
    `

});

export function analyticsIcon(name, size = 20) {

    const path = ICON_PATHS[name] || ICON_PATHS.chart;

    const dimension = Math.max(
        12,
        Math.min(48, Number(size) || 20)
    );

    return `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="${dimension}"
            height="${dimension}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            ${path}
        </svg>
    `;

}

/* =========================================================
   04 — ESTADOS VAZIOS
   ========================================================= */

export function renderizarEstadoVazio(
    target,
    title = "Nenhum registro encontrado",
    description = "Não existem dados para os filtros selecionados."
) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    destruirGrafico(element);

    clearElement(element);

    const wrapper = createElement(
        "div",
        "analytics-empty"
    );

    const icon = createElement(
        "div",
        "analytics-empty-icon"
    );

    icon.innerHTML = analyticsIcon("empty", 23);

    const heading = createElement(
        "strong",
        "",
        title
    );

    const text = createElement(
        "p",
        "",
        description
    );

    wrapper.append(icon, heading, text);

    element.append(wrapper);

}

/* =========================================================
   05 — CONFIGURAÇÕES GERAIS DO CHART.JS
   ========================================================= */

function baseOptions() {

    const fontFamily = getComputedStyle(
        document.body
    ).fontFamily || "Arial, sans-serif";

    return {

        responsive: true,

        maintainAspectRatio: false,

        animation: reducedMotion()
            ? false
            : {
                duration: 350,
                easing: "easeOutQuart"
            },

        interaction: {
            mode: "nearest",
            intersect: true
        },

        layout: {
            padding: {
                top: 8,
                right: 8,
                bottom: 8,
                left: 8
            }
        },

        plugins: {

            legend: {
                display: false,

                labels: {
                    color: ANALYTICS_COLORS.muted,

                    usePointStyle: true,

                    pointStyle: "rectRounded",

                    padding: 16,

                    font: {
                        family: fontFamily,
                        size: 11
                    }
                }
            },

            tooltip: {

                enabled: true,

                backgroundColor: ANALYTICS_COLORS.primary,

                titleColor: "#ffffff",

                bodyColor: "#e5eef3",

                padding: 12,

                cornerRadius: 6,

                displayColors: true,

                titleFont: {
                    family: fontFamily,
                    size: 12,
                    weight: "bold"
                },

                bodyFont: {
                    family: fontFamily,
                    size: 12
                }

            }

        }

    };

}

function axisOptions() {

    return {

        x: {

            grid: {
                display: false
            },

            border: {
                display: false
            },

            ticks: {
                color: ANALYTICS_COLORS.muted,

                font: {
                    size: 11
                },

                maxRotation: 0,

                autoSkip: true
            }

        },

        y: {

            beginAtZero: true,

            border: {
                display: false
            },

            grid: {
                color: ANALYTICS_COLORS.grid,
                drawTicks: false
            },

            ticks: {
                color: ANALYTICS_COLORS.muted,

                precision: 0,

                padding: 10,

                font: {
                    size: 11
                },

                callback(value) {

                    return formatNumber(value);

                }
            }

        }

    };

}

/* =========================================================
   06 — CRIAÇÃO DO CANVAS
   ========================================================= */

function createCanvas(target, options = {}) {

    const element = resolveElement(target);

    if (!element) {
        return null;
    }

    destruirGrafico(element);

    clearElement(element);

    const wrapper = createElement(
        "div",
        "analytics-chart-canvas"
    );

    if (options.variant) {

        wrapper.classList.add(
            `is-${options.variant}`
        );

    }

    if (options.interactive) {

        wrapper.classList.add("is-interactive");

    }

    const canvas = document.createElement("canvas");

    canvas.setAttribute("role", "img");

    canvas.setAttribute(
        "aria-label",
        options.label || "Gráfico analítico"
    );

    canvas.textContent =
        "Consulte a tabela de dados disponível abaixo do gráfico.";

    wrapper.append(canvas);

    element.append(wrapper);

    return {
        element,
        wrapper,
        canvas
    };

}

function mountChart(target, configuration, options = {}) {

    const element = resolveElement(target);

    if (!element) {
        return null;
    }

    if (!chartJsDisponivel()) {

        renderizarEstadoVazio(
            element,
            "Visualização gráfica indisponível",
            "Verifique a instalação local da biblioteca Chart.js."
        );

        return null;

    }

    const prepared = createCanvas(element, options);

    if (!prepared) {
        return null;
    }

    try {

        const chart = new window.Chart(
            prepared.canvas,
            configuration
        );

        charts.set(element, chart);

        return {
            ...prepared,
            chart
        };

    } catch (error) {

        window.Chart.getChart?.(
            prepared.canvas
        )?.destroy();

        console.error(
            "PrumoAnalytics: erro ao criar gráfico.",
            error
        );

        renderizarEstadoVazio(
            element,
            "Não foi possível gerar o gráfico",
            "Os dados podem ser consultados na tabela."
        );

        return null;

    }

}

/* =========================================================
   07 — TABELAS ACESSÍVEIS
   ========================================================= */

export function criarTabelaDados(
    columns = [],
    rows = []
) {

    const container = createElement(
        "div",
        "analytics-table-container"
    );

    const table = createElement(
        "table",
        "analytics-table"
    );

    const thead = document.createElement("thead");

    const headerRow = document.createElement("tr");

    columns.forEach(column => {

        const th = createElement(
            "th",
            column.numeric ? "is-numeric" : "",
            column.label
        );

        th.scope = "col";

        headerRow.append(th);

    });

    thead.append(headerRow);

    const tbody = document.createElement("tbody");

    rows.forEach(row => {

        const tr = document.createElement("tr");

        columns.forEach(column => {

            const rawValue = row[column.key];

            const value = column.format
                ? column.format(rawValue)
                : rawValue ?? "N/D";

            const td = createElement(
                "td",
                column.numeric ? "is-numeric" : "",
                value
            );

            tr.append(td);

        });

        tbody.append(tr);

    });

    if (rows.length === 0) {

        const tr = document.createElement("tr");

        const td = createElement(
            "td",
            "",
            "Nenhum registro disponível."
        );

        td.colSpan = Math.max(columns.length, 1);

        tr.append(td);

        tbody.append(tr);

    }

    table.append(thead, tbody);

    container.append(table);

    return container;

}

function appendDataTable(
    target,
    columns,
    rows
) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    const details = createElement(
        "details",
        "analytics-table-details"
    );

    const summary = createElement(
        "summary",
        "",
        "Consultar dados do gráfico"
    );

    details.append(
        summary,
        criarTabelaDados(columns, rows)
    );

    element.append(details);

}

/* =========================================================
   08 — EVOLUÇÃO TEMPORAL
   ========================================================= */

/*
   Contrato de entrada:

   [
       {
           label: "Dez/2026",
           key: "2026-12",
           inspecoes: 10,
           ocorrencias: 5,
           intervencoes: 3
       }
   ]

   Valores nulos representam dados indisponíveis.

   Os registros devem ser previamente autorizados
   e agregados pelo backend.
*/

export function renderizarGraficoTemporal(
    target,
    rows = [],
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return null;
    }

    const series = options.series || [

        {
            key: "inspecoes",
            label: "Inspeções",
            color: ANALYTICS_COLORS.primary
        },

        {
            key: "ocorrencias",
            label: "Ocorrências",
            color: ANALYTICS_COLORS.secondary
        },

        {
            key: "intervencoes",
            label: "Intervenções",
            color: ANALYTICS_COLORS.tealLight
        }

    ];

    const data = Array.isArray(rows)
        ? rows
        : [];

    const availableSeries = series.filter(item => {

        return data.some(row => {

            return count(row[item.key]) !== null;

        });

    });

    if (
        data.length === 0 ||
        availableSeries.length === 0
    ) {

        renderizarEstadoVazio(
            element,
            "Sem evolução disponível",
            "Não existem dados suficientes para o período."
        );

        return null;

    }

    const hasRecords = availableSeries.some(item => {

        return data.some(row => {

            return (count(row[item.key]) ?? 0) > 0;

        });

    });

    if (!hasRecords) {

        renderizarEstadoVazio(
            element,
            "Nenhuma atividade registrada",
            "Não foram encontrados registros no período selecionado."
        );

        return null;

    }

    const chartOptions = baseOptions();

    chartOptions.scales = axisOptions();

    chartOptions.interaction = {
        mode: "index",
        intersect: false
    };

    chartOptions.plugins.legend.display = true;

    chartOptions.plugins.legend.position = "bottom";

    chartOptions.plugins.tooltip.callbacks = {

        label(context) {

            return `${context.dataset.label}: ${
                formatNumber(context.raw)
            }`;

        }

    };

    if (typeof options.onSelect === "function") {

        chartOptions.onClick = (
            event,
            elements
        ) => {

            if (!elements.length) {
                return;
            }

            const selected = elements[0];

            const row = data[selected.index];

            const selectedSeries =
                availableSeries[selected.datasetIndex];

            if (row && selectedSeries) {

                options.onSelect({
                    row,
                    series: selectedSeries,
                    index: selected.index
                });

            }

        };

    }

    const result = mountChart(

        element,

        {

            type: "bar",

            data: {

                labels: data.map(row => row.label),

                datasets: availableSeries.map(item => ({

                    label: item.label,

                    data: data.map(row => {
                        return count(row[item.key]);
                    }),

                    backgroundColor: item.color,

                    borderRadius: 3,

                    borderSkipped: false,

                    maxBarThickness: 24,

                    categoryPercentage: .72,

                    barPercentage: .88

                }))

            },

            options: chartOptions

        },

        {

            variant: "temporal",

            label: "Evolução mensal das atividades técnicas",

            interactive:
                typeof options.onSelect === "function"

        }

    );

    appendDataTable(

        element,

        [

            {
                key: "label",
                label: "Período"
            },

            ...availableSeries.map(item => ({

                key: item.key,

                label: item.label,

                numeric: true,

                format: formatNumber

            }))

        ],

        data

    );

    return result?.chart ?? null;

}

/* =========================================================
   09 — NORMALIZAÇÃO DAS DISTRIBUIÇÕES
   ========================================================= */

function normalizeDistribution(items) {

    if (!Array.isArray(items)) {
        return [];
    }

    return items

        .map((item, index) => ({

            key: item.key ?? item.label,

            label: String(
                item.label ?? "Não informado"
            ),

            value: count(item.value),

            color: item.color ||
                ANALYTICS_COLORS.palette[
                    index % ANALYTICS_COLORS.palette.length
                ]

        }))

        .filter(item => item.value !== null);

}

/* =========================================================
   10 — LEGENDA INTERATIVA
   ========================================================= */

function appendDistributionLegend(
    target,
    items,
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    const legend = createElement(
        "div",
        "analytics-legend is-vertical"
    );

    items.forEach(item => {

        const interactive =
            typeof options.onSelect === "function";

        const entry = createElement(
            interactive ? "button" : "div",
            "analytics-legend-item"
        );

        if (interactive) {

            entry.type = "button";

            entry.setAttribute(
                "aria-pressed",
                String(options.selectedKey === item.key)
            );

            entry.setAttribute(
                "aria-label",
                `Filtrar por ${item.label}`
            );

            entry.addEventListener("click", () => {

                options.onSelect(item);

            });

        }

        const color = createElement(
            "span",
            "analytics-legend-color"
        );

        color.style.setProperty(
            "--legend-color",
            item.color
        );

        const label = createElement(
            "span",
            "",
            item.label
        );

        const value = createElement(
            "strong",
            "analytics-legend-value",
            formatNumber(item.value)
        );

        entry.append(color, label, value);

        legend.append(entry);

    });

    element.append(legend);

}

/* =========================================================
   11 — PLUGIN CENTRAL DA ROSCA
   ========================================================= */

function donutCenterPlugin(total, label) {

    return {

        id: "prumoDonutCenter",

        afterDraw(chart) {

            const area = chart.chartArea;

            if (!area) {
                return;
            }

            const ctx = chart.ctx;

            const x = (area.left + area.right) / 2;

            const y = (area.top + area.bottom) / 2;

            const fontFamily = getComputedStyle(
                document.body
            ).fontFamily || "Arial";

            ctx.save();

            ctx.textAlign = "center";

            ctx.textBaseline = "middle";

            ctx.fillStyle = ANALYTICS_COLORS.primary;

            ctx.font = `700 30px ${fontFamily}`;

            ctx.fillText(
                formatNumber(total),
                x,
                y - 8
            );

            ctx.fillStyle = ANALYTICS_COLORS.muted;

            ctx.font = `600 10px ${fontFamily}`;

            ctx.fillText(
                String(label).toUpperCase(),
                x,
                y + 17
            );

            ctx.restore();

        }

    };

}

/* =========================================================
   12 — GRÁFICO DE ROSCA
   ========================================================= */

/*
   Contrato de entrada:

   [
       {
           key: "FINALIZADA",
           label: "Finalizadas",
           value: 12
       }
   ]
*/

export function renderizarGraficoRosca(
    target,
    items = [],
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return null;
    }

    const data = normalizeDistribution(items);

    const total = sum(
        data.map(item => item.value)
    );

    if (data.length === 0 || total === 0) {

        renderizarEstadoVazio(
            element,
            options.emptyTitle || "Sem registros",
            options.emptyDescription ||
                "Nenhum registro corresponde à análise."
        );

        return null;

    }

    const chartOptions = baseOptions();

    chartOptions.cutout = "76%";

    chartOptions.radius = "95%";

    chartOptions.plugins.tooltip.callbacks = {

        label(context) {

            const value = count(context.raw) ?? 0;

            const percentage = total > 0
                ? (value / total) * 100
                : null;

            return `${context.label}: ${
                formatNumber(value)
            } (${formatPercent(percentage)})`;

        }

    };

    if (typeof options.onSelect === "function") {

        chartOptions.onClick = (
            event,
            elements
        ) => {

            if (!elements.length) {
                return;
            }

            const selected = data[elements[0].index];

            if (selected) {

                options.onSelect(selected);

            }

        };

    }

    const result = mountChart(

        element,

        {

            type: "doughnut",

            data: {

                labels: data.map(item => item.label),

                datasets: [{

                    data: data.map(item => item.value),

                    backgroundColor:
                        data.map(item => item.color),

                    borderColor: "#ffffff",

                    borderWidth: 3,

                    hoverOffset: 5

                }]

            },

            options: chartOptions,

            plugins: [

                donutCenterPlugin(
                    total,
                    options.centerLabel || "Registros"
                )

            ]

        },

        {

            variant: "donut",

            label: options.label ||
                "Distribuição dos registros por situação",

            interactive:
                typeof options.onSelect === "function"

        }

    );

    appendDistributionLegend(
        element,
        data,
        options
    );

    appendDataTable(

        element,

        [

            {
                key: "label",
                label: "Categoria"
            },

            {
                key: "value",
                label: "Quantidade",
                numeric: true,
                format: formatNumber
            },

            {
                key: "percentage",
                label: "Participação",
                numeric: true,
                format: formatPercent
            }

        ],

        data.map(item => ({

            ...item,

            percentage: total > 0
                ? (item.value / total) * 100
                : null

        }))

    );

    return result?.chart ?? null;

}

/* =========================================================
   13 — BARRAS HORIZONTAIS
   ========================================================= */

export function renderizarGraficoBarras(
    target,
    items = [],
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return null;
    }

    let data = normalizeDistribution(items);

    if (options.sort === true) {

        data = [...data].sort(
            (a, b) => b.value - a.value
        );

    }

    const total = sum(
        data.map(item => item.value)
    );

    if (data.length === 0 || total === 0) {

        renderizarEstadoVazio(
            element,
            options.emptyTitle || "Sem registros",
            options.emptyDescription ||
                "Não existem dados para a distribuição."
        );

        return null;

    }

    const chartOptions = baseOptions();

    chartOptions.indexAxis = "y";

    chartOptions.scales = {

        x: {

            beginAtZero: true,

            border: {
                display: false
            },

            grid: {
                color: ANALYTICS_COLORS.grid
            },

            ticks: {

                precision: 0,

                color: ANALYTICS_COLORS.muted,

                callback(value) {

                    return formatNumber(value);

                }

            }

        },

        y: {

            border: {
                display: false
            },

            grid: {
                display: false
            },

            ticks: {

                color: ANALYTICS_COLORS.muted,

                font: {
                    size: 11
                }

            }

        }

    };

    chartOptions.plugins.tooltip.callbacks = {

        label(context) {

            const value = count(context.raw) ?? 0;

            return `Quantidade: ${formatNumber(value)}`;

        }

    };

    if (typeof options.onSelect === "function") {

        chartOptions.onClick = (
            event,
            elements
        ) => {

            if (!elements.length) {
                return;
            }

            const item = data[elements[0].index];

            if (item) {

                options.onSelect(item);

            }

        };

    }

    const result = mountChart(

        element,

        {

            type: "bar",

            data: {

                labels: data.map(item => item.label),

                datasets: [{

                    label: options.label || "Quantidade",

                    data: data.map(item => item.value),

                    backgroundColor: data.map(item => {

                        if (
                            options.selectedKey === item.key
                        ) {

                            return ANALYTICS_COLORS.secondary;

                        }

                        return options.monochrome === false
                            ? item.color
                            : ANALYTICS_COLORS.primary;

                    }),

                    borderRadius: 3,

                    borderSkipped: false,

                    maxBarThickness: 22

                }]

            },

            options: chartOptions

        },

        {

            variant: "ranking",

            label: options.label ||
                "Comparativo horizontal de registros",

            interactive:
                typeof options.onSelect === "function"

        }

    );

    if (result) {

        const height = Math.max(
            180,
            data.length * 42 + 45
        );

        result.wrapper.style.setProperty(
            "--ranking-height",
            `${height}px`
        );

        result.chart.resize();

    }

    if (typeof options.onSelect === "function") {

        appendDistributionLegend(
            element,
            data,
            options
        );

    }

    appendDataTable(

        element,

        [

            {
                key: "label",
                label: "Categoria"
            },

            {
                key: "value",
                label: "Quantidade",
                numeric: true,
                format: formatNumber
            }

        ],

        data

    );

    return result?.chart ?? null;

}

/* =========================================================
   14 — PRIORIDADES DAS OCORRÊNCIAS
   ========================================================= */

export function renderizarGraficoPrioridades(
    target,
    items = [],
    options = {}
) {

    const data = normalizeDistribution(items)

        .map(item => {

            const key = String(
                item.key || ""
            ).toUpperCase();

            const critical = [
                "CRITICA",
                "CRÍTICA",
                "CRITICO",
                "CRÍTICO"
            ].includes(key);

            const high = [
                "ALTA",
                "ALTO"
            ].includes(key);

            return {

                ...item,

                color: item.value > 0 && critical
                    ? ANALYTICS_COLORS.critical
                    : item.value > 0 && high
                        ? ANALYTICS_COLORS.warning
                        : ANALYTICS_COLORS.primary

            };

        });

    return renderizarGraficoBarras(

        target,

        data,

        {

            ...options,

            monochrome: false,

            label: "Ocorrências por prioridade",

            emptyTitle: "Nenhuma ocorrência encontrada",

            emptyDescription:
                "Não há ocorrências no conjunto selecionado. " +
                "Isso não constitui uma avaliação da segurança da estrutura."

        }

    );

}

/* =========================================================
   15 — INDICADOR SEMICIRCULAR
   ========================================================= */

/*
   O valor deve ser fornecido em escala de 0 a 100.

   null = indicador indisponível.
   0    = indicador calculado com resultado zero.
*/

export function renderizarIndicadorSemicircular(
    target,
    value,
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    destruirGrafico(element);

    clearElement(element);

    const result = numeric(value);

    const valid =
        result !== null &&
        result >= 0 &&
        result <= 100;

    const percentage = valid
        ? result
        : null;

    const radius = 82;

    const length = Math.PI * radius;

    const progress = percentage === null
        ? 0
        : length * percentage / 100;

    const wrapper = createElement(
        "div",
        "analytics-gauge"
    );

    const svg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    svg.setAttribute(
        "viewBox",
        "0 0 240 145"
    );

    svg.setAttribute("role", "img");

    svg.setAttribute(
        "aria-label",
        `${options.label || "Indicador"}: ${
            formatPercent(percentage)
        }`
    );

    const track = document.createElementNS(
        svg.namespaceURI,
        "path"
    );

    track.setAttribute(
        "d",
        "M38 105 A82 82 0 0 1 202 105"
    );

    track.setAttribute(
        "class",
        "analytics-gauge-track"
    );

    const fill = track.cloneNode();

    fill.setAttribute(
        "class",
        "analytics-gauge-value"
    );

    fill.setAttribute(
        "stroke-dasharray",
        `${progress} ${length}`
    );

    if (percentage === null || percentage === 0) {

        fill.setAttribute("visibility", "hidden");

    }

    const number = document.createElementNS(
        svg.namespaceURI,
        "text"
    );

    number.setAttribute("x", "120");

    number.setAttribute("y", "94");

    number.setAttribute(
        "class",
        "analytics-gauge-number"
    );

    number.textContent = formatPercent(percentage);

    const label = document.createElementNS(
        svg.namespaceURI,
        "text"
    );

    label.setAttribute("x", "120");

    label.setAttribute("y", "118");

    label.setAttribute(
        "class",
        "analytics-gauge-label"
    );

    label.textContent =
        options.label || "DESEMPENHO";

    svg.append(track, fill, number, label);

    const description = createElement(

        "p",

        "analytics-gauge-description",

        percentage === null
            ? "Dados insuficientes para calcular o indicador."
            : options.description || "Resultado do conjunto analisado."

    );

    wrapper.append(svg, description);

    element.append(wrapper);

}

/* =========================================================
   16 — COMPARAÇÃO POR ESTRUTURA
   ========================================================= */

/*
   Contrato de entrada:

   [
       {
           idEstrutura: "...",
           nome: "Edifício Horizonte",
           inspecoes: 10,
           ocorrencias: 4,
           intervencoes: 2
       }
   ]
*/

export function renderizarComparativoEstruturas(
    target,
    rows = [],
    indicator = "inspecoes",
    options = {}
) {

    const allowedIndicators = new Set([

        "inspecoes",
        "ocorrencias",
        "intervencoes",
        "relatorios"

    ]);

    if (!allowedIndicators.has(indicator)) {

        renderizarEstadoVazio(
            target,
            "Indicador indisponível",
            "Selecione um indicador válido para a comparação."
        );

        return null;

    }

    const data = Array.isArray(rows)
        ? rows
        : [];

    const items = data.map(row => ({

        key: row.idEstrutura,

        label: row.nome ||
            row.nomeEstrutura ||
            "Estrutura sem identificação",

        value: count(row[indicator]),

        color: ANALYTICS_COLORS.primary

    }));

    return renderizarGraficoBarras(

        target,

        items,

        {

            sort: true,

            monochrome: true,

            selectedKey: options.selectedKey,

            label: "Comparativo entre estruturas",

            emptyTitle: "Sem dados para comparação",

            emptyDescription:
                "Nenhuma estrutura possui registros " +
                "para o indicador selecionado.",

            onSelect:
                typeof options.onSelect === "function"

                    ? item => {

                        if (item.key) {

                            options.onSelect(
                                item.key,
                                item
                            );

                        }

                    }

                    : undefined

        }

    );

}

/* =========================================================
   17 — TELA CHEIA
   ========================================================= */

export async function alternarTelaCheia(target) {

    const element = resolveElement(target);

    if (!element) {
        return false;
    }

    try {

        if (document.fullscreenElement === element) {

            await document.exitFullscreen();

            redimensionarGraficos();

            return false;

        }

        if (
            !document.fullscreenEnabled ||
            typeof element.requestFullscreen !== "function"
        ) {

            throw new Error(
                "O navegador não oferece suporte à tela cheia."
            );

        }

        if (document.fullscreenElement) {

            await document.exitFullscreen();

        }

        await element.requestFullscreen();

        redimensionarGraficos();

        return true;

    } catch (error) {

        console.warn(
            "PrumoAnalytics: tela cheia indisponível.",
            error
        );

        throw error;

    }

}

/* =========================================================
   18 — CRIAÇÃO DOS PAINÉIS ANALÍTICOS
   ========================================================= */

export function criarPainelGrafico({

    title,

    description = "",

    id,

    fullscreen = true

} = {}) {

    const panel = createElement(
        "section",
        "dash-panel analytics-chart-panel"
    );

    const header = createElement(
        "div",
        "analytics-chart-header"
    );

    const information = createElement("div");

    const heading = createElement(
        "h3",
        "",
        title || "Análise gráfica"
    );

    information.append(heading);

    if (description) {

        information.append(

            createElement(
                "p",
                "analytics-chart-description",
                description
            )

        );

    }

    header.append(information);

    if (fullscreen) {

        const tools = createElement(
            "div",
            "analytics-chart-tools"
        );

        const button = createElement(
            "button",
            "analytics-chart-tool"
        );

        button.type = "button";

        button.title = "Ampliar gráfico";

        button.setAttribute(
            "aria-label",
            `Ampliar ${title || "gráfico"}`
        );

        button.innerHTML = analyticsIcon(
            "expand",
            17
        );

        const syncButton = () => {

            const active =
                document.fullscreenElement === panel;

            button.innerHTML = analyticsIcon(
                active ? "collapse" : "expand",
                17
            );

            button.title = active
                ? "Sair da tela cheia"
                : "Ampliar gráfico";

            button.setAttribute(
                "aria-label",
                button.title
            );

        };

        panel.addEventListener(
            "fullscreenchange",
            syncButton
        );

        button.addEventListener(
            "click",
            async () => {

                try {

                    await alternarTelaCheia(panel);

                    syncButton();

                } catch (error) {

                    let feedback = panel.querySelector(
                        ".analytics-fullscreen-feedback"
                    );

                    if (!feedback) {

                        feedback = createElement(
                            "p",
                            "dash-muted analytics-fullscreen-feedback"
                        );

                        feedback.setAttribute(
                            "role",
                            "status"
                        );

                        panel.append(feedback);

                    }

                    feedback.textContent =
                        "Tela cheia indisponível neste navegador.";

                }

            }
        );

        tools.append(button);

        header.append(tools);

    }

    const content = createElement(
        "div",
        "analytics-chart-content"
    );

    if (id) {

        content.id = id;

    }

    panel.append(header, content);

    return {

        panel,

        content

    };

}

/* =========================================================
   19 — PAINÉIS DE DISTRIBUIÇÃO
   ========================================================= */

export function renderizarDistribuicoes(
    target,
    distributions = [],
    options = {}
) {

    const element = resolveElement(target);

    if (!element) {
        return;
    }

    element.querySelectorAll(
        ".analytics-chart-content"
    ).forEach(content => {

        destruirGrafico(content);

    });

    clearElement(element);

    const items = Array.isArray(distributions)
        ? distributions
        : [];

    items.forEach(distribution => {

        if (distribution.visible === false) {
            return;
        }

        const prepared = criarPainelGrafico({

            title: distribution.title,

            description: distribution.description,

            fullscreen: true

        });

        element.append(prepared.panel);

        const configuration = {

            label: distribution.title,

            centerLabel: distribution.centerLabel,

            selectedKey: distribution.selectedKey,

            emptyTitle: distribution.emptyTitle,

            emptyDescription: distribution.emptyDescription,

            onSelect:
                typeof options.onSelect === "function"

                    ? item => {

                        options.onSelect({

                            distribution: distribution.key,

                            item

                        });

                    }

                    : undefined

        };

        switch (distribution.type) {

            case "priority":

                renderizarGraficoPrioridades(

                    prepared.content,

                    distribution.items,

                    configuration

                );

                break;

            case "bar":

                renderizarGraficoBarras(

                    prepared.content,

                    distribution.items,

                    configuration

                );

                break;

            case "gauge":

                renderizarIndicadorSemicircular(

                    prepared.content,

                    distribution.value,

                    {

                        label: distribution.centerLabel,

                        description:
                            distribution.valueDescription

                    }

                );

                break;

            case "donut":

            default:

                renderizarGraficoRosca(

                    prepared.content,

                    distribution.items,

                    configuration

                );

                break;

        }

    });

}

/* =========================================================
   20 — EVENTOS GLOBAIS
   ========================================================= */

document.addEventListener(
    "fullscreenchange",
    redimensionarGraficos
);

window.addEventListener(
    "pagehide",
    event => {

        if (!event.persisted) {

            destruirTodosGraficos();

        }

    }
);

window.addEventListener(
    "pageshow",
    event => {

        if (event.persisted) {

            redimensionarGraficos();

        }

    }
);

/* =========================================================
   FIM — PRUMOANALYTICS CHART ENGINE
   FOURBYTE
   ========================================================= */
