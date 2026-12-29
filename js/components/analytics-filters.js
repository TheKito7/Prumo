
/* =========================================================
   PRUMOGO! — PRUMOANALYTICS
   Gerenciamento de filtros e segmentação de dados

   Arquivo: js/components/analytics-filters.js
   FourByte
   ========================================================= */

   import {
    analyticsIcon
} from "./analytics-charts.js";

/* =========================================================
   01 — CONFIGURAÇÕES
   ========================================================= */

export const MAX_PERIOD_DAYS = 366;

const DAY_MS = 86400000;

export const ANALYTICS_FILTERS = Object.freeze({

    inicio: {
        id: "analytics-inicio",
        label: "Data inicial"
    },

    fim: {
        id: "analytics-fim",
        label: "Data final"
    },

    idCliente: {
        id: "analytics-cliente",
        label: "Cliente"
    },

    idEstrutura: {
        id: "analytics-estrutura",
        label: "Estrutura"
    },

    idEspecialidade: {
        id: "analytics-especialidade",
        label: "Especialidade"
    },

    idResponsavel: {
        id: "analytics-responsavel",
        label: "Responsável técnico"
    },

    statusInspecao: {
        id: "analytics-status-inspecao",
        label: "Situação da inspeção"
    },

    prioridade: {
        id: "analytics-prioridade",
        label: "Prioridade"
    },

    statusIntervencao: {
        id: "analytics-status-intervencao",
        label: "Situação da intervenção"
    }

});

const PERIOD_PRESETS = Object.freeze([
    {
        key: "30",
        label: "30 dias"
    },
    {
        key: "90",
        label: "90 dias"
    },
    {
        key: "180",
        label: "180 dias"
    },
    {
        key: "365",
        label: "365 dias"
    },
    {
        key: "custom",
        label: "Personalizado"
    }
]);

/* =========================================================
   02 — FUNÇÕES AUXILIARES
   ========================================================= */

function byId(id) {

    return document.getElementById(id);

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

function normalizeValue(value) {

    return value === null || value === undefined
        ? ""
        : String(value).trim();

}

function fieldAvailable(field) {

    if (!field || field.disabled) {

        return false;

    }

    if (field.hidden || field.closest("[hidden]")) {

        return false;

    }

    return true;

}

function getField(key) {

    const configuration = ANALYTICS_FILTERS[key];

    return configuration
        ? byId(configuration.id)
        : null;

}

function getSelectedLabel(field) {

    if (!field) {

        return "";

    }

    if (field instanceof HTMLSelectElement) {

        return field.selectedOptions[0]?.textContent || "";

    }

    return field.value;

}

/* =========================================================
   03 — TRATAMENTO DE DATAS UTC
   ========================================================= */

export function formatarDataISO(date) {

    if (
        !(date instanceof Date) ||
        Number.isNaN(date.getTime())
    ) {

        return "";

    }

    return date.toISOString().slice(0, 10);

}

export function interpretarDataISO(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {

        return null;

    }

    const date = new Date(
        `${value}T00:00:00.000Z`
    );

    if (Number.isNaN(date.getTime())) {

        return null;

    }

    if (formatarDataISO(date) !== value) {

        return null;

    }

    return date;

}

export function obterDataAtualISO() {

    return formatarDataISO(new Date());

}

export function adicionarDias(data, days) {

    const original = interpretarDataISO(data);

    if (!original) {

        return "";

    }

    original.setUTCDate(
        original.getUTCDate() + Number(days)
    );

    return formatarDataISO(original);

}

export function formatarDataBrasileira(value) {

    const date = interpretarDataISO(value);

    if (!date) {

        return "Não informada";

    }

    return new Intl.DateTimeFormat("pt-BR", {

        day: "2-digit",

        month: "2-digit",

        year: "numeric",

        timeZone: "UTC"

    }).format(date);

}

/* =========================================================
   04 — PERÍODOS PREDEFINIDOS
   ========================================================= */
   export function obterPeriodoPredefinido(
    preset = "30",
    referenceDate = obterDataAtualISO()
) {
    const reference = interpretarDataISO(referenceDate);

    if (!reference) {
        throw new Error(
            "A data de referência é inválida."
        );
    }

    const fim = formatarDataISO(reference);

    switch (String(preset)) {

        case "30":
            return {
                inicio: adicionarDias(fim, -29),
                fim
            };

        case "90":
            return {
                inicio: adicionarDias(fim, -89),
                fim
            };

        case "180":
            return {
                inicio: adicionarDias(fim, -179),
                fim
            };

        case "365":
            return {
                inicio: adicionarDias(fim, -364),
                fim
            };

        default:
            return null;
    }
}


/* =========================================================
   05 — VALIDAÇÃO DO PERÍODO
   ========================================================= */

export function validarPeriodo(
    inicio,
    fim,
    maxDays = MAX_PERIOD_DAYS
) {

    const initialDate = interpretarDataISO(inicio);

    const finalDate = interpretarDataISO(fim);

    if (!initialDate || !finalDate) {

        return {

            valido: false,

            mensagem:
                "Informe uma data inicial e uma data final válidas."

        };

    }

    if (initialDate.getTime() > finalDate.getTime()) {

        return {

            valido: false,

            mensagem:
                "A data inicial não pode ser posterior à data final."

        };

    }

    const days = Math.floor(

        (
            finalDate.getTime() -
            initialDate.getTime()
        ) / DAY_MS

    ) + 1;

    if (days > maxDays) {

        return {

            valido: false,

            dias: days,

            mensagem:
                `O período selecionado não pode ultrapassar ${maxDays} dias.`

        };

    }

    return {

        valido: true,

        dias: days,

        mensagem: ""

    };

}

/* =========================================================
   06 — LEITURA DOS FILTROS
   ========================================================= */

export function obterFiltrosAnalytics() {

    const result = {};

    Object.keys(ANALYTICS_FILTERS).forEach(key => {

        const field = getField(key);

        if (!fieldAvailable(field)) {

            return;

        }

        const value = normalizeValue(field.value);

        if (value !== "") {

            result[key] = value;

        }

    });

    return result;

}

/* =========================================================
   07 — CONSTRUÇÃO DA QUERY STRING
   ========================================================= */

export function construirQueryAnalytics(filters = {}) {

    const validation = validarPeriodo(

        filters.inicio,

        filters.fim

    );

    if (!validation.valido) {

        throw new Error(validation.mensagem);

    }

    const params = new URLSearchParams();

    Object.keys(ANALYTICS_FILTERS).forEach(key => {

        const value = normalizeValue(filters[key]);

        if (value !== "") {

            params.set(key, value);

        }

    });

    return params.toString();

}

/* =========================================================
   08 — NORMALIZAÇÃO DAS OPÇÕES
   ========================================================= */

/*
   Formato interno esperado:

   [
       {
           value: "identificador",
           label: "Nome apresentado ao usuário"
       }
   ]

   O dashboard.js deverá converter as respostas
   reais da API para este formato.
*/

function normalizeOptions(options = []) {

    if (!Array.isArray(options)) {

        return [];

    }

    const unique = new Map();

    options.forEach(item => {

        if (!item || typeof item !== "object") {

            return;

        }

        const value = normalizeValue(item.value);

        const label = normalizeValue(item.label);

        if (!value || !label) {

            return;

        }

        if (!unique.has(value)) {

            unique.set(value, {

                value,

                label

            });

        }

    });

    return [...unique.values()];

}

/* =========================================================
   09 — PREENCHIMENTO DOS SELECTS
   ========================================================= */

export function preencherOpcoesFiltro(

    key,

    options = [],

    configuration = {}

) {

    const field = getField(key);

    if (!(field instanceof HTMLSelectElement)) {

        return false;

    }

    const previousValue = field.value;

    const items = normalizeOptions(options);

    const placeholder = configuration.placeholder ||

        field.options[0]?.textContent ||

        "Todos";

    const fragment = document.createDocumentFragment();

    const firstOption = document.createElement("option");

    firstOption.value = "";

    firstOption.textContent = placeholder;

    fragment.append(firstOption);

    items.forEach(item => {

        const option = document.createElement("option");

        option.value = item.value;

        option.textContent = item.label;

        fragment.append(option);

    });

    field.replaceChildren(fragment);

    const preserve = configuration.preserve !== false;

    if (

        preserve &&

        items.some(item => item.value === previousValue)

    ) {

        field.value = previousValue;

    } else {

        field.value = "";

    }

    return true;

}

/* =========================================================
   10 — DISPONIBILIDADE DOS CAMPOS
   ========================================================= */

export function definirDisponibilidadeFiltro(
    key,
    available
) {

    const field = getField(key);

    if (!field) {

        return;

    }

    const label = field.closest("label");

    field.disabled = !available;

    if (label) {

        label.hidden = !available;

    }

    if (!available) {

        field.value = "";

    }

}

/* =========================================================
   11 — CONTROLE PRINCIPAL
   ========================================================= */

export class AnalyticsFilters {

    constructor(configuration = {}) {

        this.form = byId(

            configuration.formId ||

            "analytics-filtros"

        );

        if (!this.form) {

            throw new Error(
                "O formulário de filtros do PrumoAnalytics não foi encontrado."
            );

        }

        this.onApply = configuration.onApply;

        this.onChange = configuration.onChange;

        this.onError = configuration.onError;

        this.defaultPreset =

            configuration.defaultPreset || "30";

        this.maxDays = MAX_PERIOD_DAYS;

        this.activePreset = this.defaultPreset;

        this.appliedFilters = null;

        this.busy = false;

        this.destroyed = false;

        this.dirty = true;

        this.listeners = [];

        this.periodContainer = null;

        this.activeContainer = null;

        this.pendingMessage = null;

        this.periodDescription = null;

        this.applyButton = byId("analytics-aplicar");

        this.clearButton = byId("analytics-limpar");

        this.feedback = byId("analytics-feedback");

        this.initialized = false;

    }

    /* =====================================================
       12 — INICIALIZAÇÃO
       ===================================================== */

    inicializar() {

        if (this.initialized || this.destroyed) {

            return this;

        }

        this.initialized = true;

        this.criarPeriodos();

        this.criarFiltrosAtivos();

        this.criarMensagemPendente();

        this.criarDescricaoPeriodo();

        this.configurarEventos();

        const inicio = getField("inicio");

        const fim = getField("fim");

        if (!inicio?.value || !fim?.value) {

            this.definirPeriodo(

                this.defaultPreset,

                false

            );

        } else {

            this.sincronizarPeriodo();

        }

        this.atualizarInterface();

        return this;

    }

    /* =====================================================
       13 — REGISTRO DE EVENTOS
       ===================================================== */

    registrarEvento(
        element,
        event,
        handler
    ) {

        if (!element) {

            return;

        }

        element.addEventListener(event, handler);

        this.listeners.push({

            element,

            event,

            handler

        });

    }

    configurarEventos() {

        this.registrarEvento(

            this.form,

            "submit",

            event => {

                event.preventDefault();

                void this.aplicar();

            }

        );

        this.registrarEvento(

            this.form,

            "change",

            event => {

                if (

                    event.target.id === "analytics-inicio" ||

                    event.target.id === "analytics-fim"

                ) {

                    this.sincronizarPeriodo();

                }

                this.notificarAlteracao();

            }

        );

        this.registrarEvento(

            this.clearButton,

            "click",

            () => {

                void this.limpar(true);

            }

        );

    }

    /* =====================================================
       14 — BOTÕES DE PERÍODO
       ===================================================== */

    criarPeriodos() {

        const existing = this.form.querySelector(

            ".analytics-periods"

        );

        if (existing) {

            existing.remove();

        }

        const container = createElement(

            "div",

            "analytics-periods"

        );

        container.setAttribute("role", "group");

        container.setAttribute(

            "aria-label",

            "Períodos predefinidos"

        );

        PERIOD_PRESETS.forEach(period => {

            const button = createElement(

                "button",

                "",

                period.label

            );

            button.type = "button";

            button.dataset.period = period.key;

            button.setAttribute(

                "aria-pressed",

                "false"

            );

            this.registrarEvento(

                button,

                "click",

                () => {

                    if (this.busy) {

                        return;

                    }

                    this.definirPeriodo(period.key);

                    if (period.key === "custom") {

                        getField("inicio")?.focus();

                    }

                }

            );

            container.append(button);

        });

        const grid = this.form.querySelector(

            ".dash-filter-grid"

        );

        if (grid) {

            grid.before(container);

        } else {

            this.form.prepend(container);

        }

        this.periodContainer = container;

    }

    /* =====================================================
       15 — ÁREA DOS FILTROS ATIVOS
       ===================================================== */

    criarFiltrosAtivos() {

        const existing = this.form.querySelector(

            ".analytics-active-filters"

        );

        if (existing) {

            existing.remove();

        }

        const container = createElement(

            "div",

            "analytics-active-filters"

        );

        container.setAttribute(

            "aria-label",

            "Filtros aplicados"

        );

        container.hidden = true;

        const actions = this.form.querySelector(

            ".dash-filter-actions"

        );

        if (actions) {

            actions.before(container);

        } else {

            this.form.append(container);

        }

        this.activeContainer = container;

        this.registrarEvento(

            container,

            "click",

            event => {

                const button = event.target.closest(

                    "button[data-remove-filter]"

                );

                if (!button || this.busy) {

                    return;

                }

                void this.removerFiltro(

                    button.dataset.removeFilter,

                    true

                );

            }

        );

    }

    /* =====================================================
       16 — ALTERAÇÕES PENDENTES
       ===================================================== */

    criarMensagemPendente() {

        const message = createElement(

            "p",

            "dash-muted analytics-pending-message"

        );

        message.setAttribute("role", "status");

        message.setAttribute("aria-live", "polite");

        message.hidden = true;

        const actions = this.form.querySelector(

            ".dash-filter-actions"

        );

        if (actions) {

            actions.before(message);

        } else {

            this.form.append(message);

        }

        this.pendingMessage = message;

    }

    criarDescricaoPeriodo() {

        const description = createElement(

            "p",

            "dash-muted analytics-period-description"

        );

        description.setAttribute(

            "aria-live",

            "polite"

        );

        if (this.periodContainer) {

            this.periodContainer.after(description);

        } else {

            this.form.prepend(description);

        }

        this.periodDescription = description;

    }

    /* =====================================================
       17 — DEFINIÇÃO DE PERÍODOS
       ===================================================== */

    definirPeriodo(preset, notify = true) {

        if (this.busy) {

            return false;

        }

        if (preset === "custom") {

            this.activePreset = "custom";

            this.atualizarBotoesPeriodo();

            return true;

        }

        const period = obterPeriodoPredefinido(preset);

        if (!period) {

            return false;

        }

        const inicio = getField("inicio");

        const fim = getField("fim");

        if (!inicio || !fim) {

            return false;

        }

        inicio.value = period.inicio;

        fim.value = period.fim;

        this.activePreset = String(preset);

        if (notify) {

            this.notificarAlteracao();

        } else {

            this.atualizarInterface();

        }

        return true;

    }

    sincronizarPeriodo() {

        const inicio = getField("inicio")?.value;

        const fim = getField("fim")?.value;

        this.activePreset = "custom";

        for (const preset of PERIOD_PRESETS) {

            if (preset.key === "custom") {

                continue;

            }

            const period = obterPeriodoPredefinido(

                preset.key

            );

            if (

                period &&

                period.inicio === inicio &&

                period.fim === fim

            ) {

                this.activePreset = preset.key;

                break;

            }

        }

        this.atualizarBotoesPeriodo();

    }

    atualizarBotoesPeriodo() {

        if (!this.periodContainer) {

            return;

        }

        this.periodContainer

            .querySelectorAll("button[data-period]")

            .forEach(button => {

                button.setAttribute(

                    "aria-pressed",

                    String(

                        button.dataset.period ===

                        this.activePreset

                    )

                );

                button.disabled = this.busy;

            });

    }

    /* =====================================================
       18 — DESCRIÇÃO DO INTERVALO
       ===================================================== */

    atualizarDescricaoPeriodo() {

        if (!this.periodDescription) {

            return;

        }

        const inicio = getField("inicio")?.value;

        const fim = getField("fim")?.value;

        const validation = validarPeriodo(

            inicio,

            fim,

            this.maxDays

        );

        if (!validation.valido) {

            this.periodDescription.textContent =

                validation.mensagem;

            return;

        }

        const daysLabel = validation.dias === 1

            ? "1 dia"

            : `${validation.dias} dias`;

        this.periodDescription.textContent =

            `${formatarDataBrasileira(inicio)} até ` +

            `${formatarDataBrasileira(fim)} · ` +

            `${daysLabel} de análise`;

    }

    /* =====================================================
       19 — LEITURA E VALIDAÇÃO
       ===================================================== */

    obterFiltros() {

        return obterFiltrosAnalytics();

    }

    validar() {

        const filters = this.obterFiltros();

        const result = validarPeriodo(

            filters.inicio,

            filters.fim,

            this.maxDays

        );

        ["inicio", "fim"].forEach(key => {

            const field = getField(key);

            if (field) {

                field.setAttribute(

                    "aria-invalid",

                    String(!result.valido)

                );

            }

        });

        return result;

    }

    /* =====================================================
       20 — COMPARAÇÃO ENTRE FILTROS
       ===================================================== */

    possuiAlteracoes() {

        if (!this.appliedFilters) {

            return true;

        }

        const current = this.obterFiltros();

        return Object.keys(ANALYTICS_FILTERS).some(key => {

            return normalizeValue(current[key]) !==

                normalizeValue(this.appliedFilters[key]);

        });

    }

    obterFiltrosAplicados() {

        return this.appliedFilters

            ? { ...this.appliedFilters }

            : null;

    }

    /* =====================================================
       21 — FILTROS ATIVOS
       ===================================================== */

    renderizarFiltrosAtivos() {

        if (!this.activeContainer) {

            return;

        }

        this.activeContainer.replaceChildren();

        const applied = this.appliedFilters;

        if (!applied) {

            this.activeContainer.hidden = true;

            return;

        }

        const active = Object.entries(applied)

            .filter(([key, value]) => {

                return key !== "inicio" &&

                    key !== "fim" &&

                    Boolean(value);

            });

        if (!active.length) {

            this.activeContainer.hidden = true;

            return;

        }

        this.activeContainer.hidden = false;

        const label = createElement(

            "span",

            "analytics-active-label",

            "Filtros aplicados:"

        );

        this.activeContainer.append(label);

        active.forEach(([key, value]) => {

            const field = getField(key);

            const config = ANALYTICS_FILTERS[key];

            if (!config) {

                return;

            }

            const selectedOption =

                field instanceof HTMLSelectElement

                    ? [...field.options].find(

                        option => option.value === value

                    )

                    : null;

            const description =

                selectedOption?.textContent || value;

            const chip = createElement(

                "span",

                "analytics-filter-chip"

            );

            const text = createElement(

                "span",

                "",

                `${config.label}: ${description}`

            );

            const button = createElement(

                "button",

                "",

                "×"

            );

            button.type = "button";

            button.dataset.removeFilter = key;

            button.disabled = this.busy;

            button.title = `Remover filtro: ${config.label}`;

            button.setAttribute(

                "aria-label",

                `Remover filtro ${config.label}`

            );

            chip.append(text, button);

            this.activeContainer.append(chip);

        });

    }

    /* =====================================================
       22 — CONTROLE DE ALTERAÇÕES
       ===================================================== */

    notificarAlteracao() {

        this.dirty = this.possuiAlteracoes();

        this.atualizarInterface();

        if (typeof this.onChange === "function") {

            this.onChange({

                filtros: this.obterFiltros(),

                pendente: this.dirty

            });

        }

    }

    atualizarInterface() {

        this.dirty = this.possuiAlteracoes();

        this.atualizarBotoesPeriodo();

        this.atualizarDescricaoPeriodo();

        this.renderizarFiltrosAtivos();

        if (this.pendingMessage) {

            this.pendingMessage.hidden =

                !this.dirty || this.busy;

            this.pendingMessage.textContent =

                this.appliedFilters

                    ? "Existem alterações ainda não aplicadas. Os resultados exibidos correspondem aos filtros anteriores."

                    : "Aplique os filtros para consultar os indicadores.";

        }

        if (this.applyButton) {

            this.applyButton.disabled = this.busy;

        }

        if (this.clearButton) {

            this.clearButton.disabled = this.busy;

        }

    }

    /* =====================================================
       23 — FEEDBACK
       ===================================================== */

    exibirErro(message) {

        if (this.feedback) {

            this.feedback.hidden = false;

            this.feedback.textContent = message;

            this.feedback.classList.add("is-error");

        }

        if (typeof this.onError === "function") {

            this.onError(message);

        }

    }

    limparErro() {

        if (!this.feedback) {

            return;

        }

        this.feedback.hidden = true;

        this.feedback.textContent = "";

        this.feedback.classList.remove("is-error");

    }

    /* =====================================================
       24 — ESTADO DE CARREGAMENTO
       ===================================================== */

    definirCarregamento(busy) {

        this.busy = Boolean(busy);

        this.form.setAttribute(

            "aria-busy",

            String(this.busy)

        );

        if (this.applyButton) {

            if (this.busy) {

                this.applyButton.replaceChildren();

                const spinner = createElement(

                    "span",

                    "analytics-spinner"

                );

                spinner.setAttribute(

                    "aria-hidden",

                    "true"

                );

                this.applyButton.append(

                    spinner,

                    document.createTextNode("Consultando...")

                );

            } else {

                this.applyButton.textContent =

                    "Aplicar filtros";

            }

        }

        this.atualizarInterface();

    }

    /* =====================================================
       25 — APLICAÇÃO DOS FILTROS
       ===================================================== */

    async aplicar() {

        if (this.busy || this.destroyed) {

            return false;

        }

        const validation = this.validar();

        if (!validation.valido) {

            this.exibirErro(validation.mensagem);

            return false;

        }

        if (typeof this.onApply !== "function") {

            this.exibirErro(

                "A consulta analítica ainda não foi configurada."

            );

            return false;

        }

        const filters = this.obterFiltros();

        const query = construirQueryAnalytics(filters);

        this.limparErro();

        this.definirCarregamento(true);

        try {

            const response = await this.onApply({

                filtros: { ...filters },

                query,

                dias: validation.dias

            });

            if (this.destroyed) {

                return false;

            }

            if (response === false) {

                throw new Error(

                    "Não foi possível aplicar os filtros selecionados."

                );

            }

            this.appliedFilters = {

                ...filters

            };

            this.dirty = this.possuiAlteracoes();

            return true;

        } catch (error) {

            if (!this.destroyed) {

                this.exibirErro(

                    error?.message ||

                    "Não foi possível atualizar os indicadores."

                );

            }

            return false;

        } finally {

            if (!this.destroyed) {

                this.definirCarregamento(false);

            }

        }

    }

    /* =====================================================
       26 — ALTERAÇÃO INDIVIDUAL
       ===================================================== */

    definirFiltro(key, value, notify = true) {

        if (this.busy || this.destroyed) {

            return false;

        }

        const field = getField(key);

        if (!fieldAvailable(field)) {

            return false;

        }

        const normalized = normalizeValue(value);

        if (

            field instanceof HTMLSelectElement &&

            normalized !== ""

        ) {

            const exists = [...field.options].some(option => {

                return option.value === normalized;

            });

            if (!exists) {

                return false;

            }

        }

        if (key === "inicio" || key === "fim") {

            if (!interpretarDataISO(normalized)) {

                return false;

            }

        }

        field.value = normalized;

        if (key === "inicio" || key === "fim") {

            this.sincronizarPeriodo();

        }

        if (notify) {

            this.notificarAlteracao();

        }

        return true;

    }

    /* =====================================================
       27 — REMOÇÃO INDIVIDUAL
       ===================================================== */

    async removerFiltro(key, apply = false) {

        if (this.busy || this.destroyed) {

            return false;

        }

        if (key === "inicio" || key === "fim") {

            return false;

        }

        /*
           Ao remover um chip aplicado, restaura os
           filtros anteriores para não aplicar outras
           alterações pendentes inadvertidamente.
        */

        if (apply && this.appliedFilters) {

            this.restaurarFiltrosAplicados();

        }

        const changed = this.definirFiltro(key, "");

        if (!changed) {

            return false;

        }

        if (apply) {

            return await this.aplicar();

        }

        return true;

    }

    /* =====================================================
       28 — RESTAURAÇÃO DOS FILTROS APLICADOS
       ===================================================== */

    restaurarFiltrosAplicados() {

        if (!this.appliedFilters || this.busy) {

            return false;

        }

        Object.keys(ANALYTICS_FILTERS).forEach(key => {

            const field = getField(key);

            if (!fieldAvailable(field)) {

                return;

            }

            const value = normalizeValue(

                this.appliedFilters[key]

            );

            if (field instanceof HTMLSelectElement) {

                const exists = [...field.options].some(

                    option => option.value === value

                );

                field.value = exists ? value : "";

            } else {

                field.value = value;

            }

        });

        this.sincronizarPeriodo();

        this.atualizarInterface();

        return true;

    }

    /* =====================================================
       29 — LIMPEZA GERAL
       ===================================================== */

    async limpar(apply = false) {

        if (this.busy || this.destroyed) {

            return false;

        }

        Object.keys(ANALYTICS_FILTERS).forEach(key => {

            if (key === "inicio" || key === "fim") {

                return;

            }

            const field = getField(key);

            if (field) {

                field.value = "";

            }

        });

        this.definirPeriodo(

            this.defaultPreset,

            false

        );

        this.limparErro();

        this.notificarAlteracao();

        if (apply) {

            return await this.aplicar();

        }

        return true;

    }

    /* =====================================================
       30 — FILTROS CRUZADOS
       ===================================================== */

    async aplicarFiltroCruzado(

        key,

        value,

        configuration = {}

    ) {

        if (this.busy || this.destroyed) {

            return false;

        }

        const allowed = new Set([

            "idCliente",

            "idEstrutura",

            "idEspecialidade",

            "idResponsavel",

            "statusInspecao",

            "prioridade",

            "statusIntervencao"

        ]);

        if (!allowed.has(key)) {

            return false;

        }

        const field = getField(key);

        if (!fieldAvailable(field)) {

            return false;

        }

        const normalized = normalizeValue(value);

        if (!normalized) {

            return false;

        }

        /*
           Os gráficos representam o último conjunto
           de dados aplicado, não os campos pendentes.
        */

        if (this.appliedFilters) {

            this.restaurarFiltrosAplicados();

        }

        const toggle = configuration.toggle !== false;

        const current = normalizeValue(field.value);

        const nextValue = toggle && current === normalized

            ? ""

            : normalized;

        const changed = this.definirFiltro(

            key,

            nextValue

        );

        if (!changed) {

            this.exibirErro(

                "O filtro selecionado não está disponível."

            );

            return false;

        }

        if (configuration.apply === false) {

            return true;

        }

        return await this.aplicar();

    }

    /* =====================================================
       31 — FILTRO CRUZADO TEMPORAL
       ===================================================== */

    async filtrarMes(monthKey) {

        if (this.busy || this.destroyed) {

            return false;

        }

        if (

            typeof monthKey !== "string" ||

            !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)

        ) {

            return false;

        }

        if (this.appliedFilters) {

            this.restaurarFiltrosAplicados();

        }

        const firstDay = `${monthKey}-01`;

        const initial = interpretarDataISO(firstDay);

        if (!initial) {

            return false;

        }

        const final = new Date(initial.getTime());

        final.setUTCMonth(

            final.getUTCMonth() + 1

        );

        final.setUTCDate(0);

        const lastDay = formatarDataISO(final);

        const current = this.obterFiltros();

        /*
           Interseção do mês selecionado com o
           período original exibido no gráfico.
        */

        const inicio = current.inicio > firstDay

            ? current.inicio

            : firstDay;

        const fim = current.fim < lastDay

            ? current.fim

            : lastDay;

        const validation = validarPeriodo(inicio, fim);

        if (!validation.valido) {

            this.exibirErro(

                "O mês selecionado está fora do período analisado."

            );

            return false;

        }

        getField("inicio").value = inicio;

        getField("fim").value = fim;

        this.sincronizarPeriodo();

        this.notificarAlteracao();

        return await this.aplicar();

    }

    /* =====================================================
       32 — OPÇÕES DISPONÍVEIS
       ===================================================== */

    preencherOpcoes(catalogs = {}) {

        Object.entries(catalogs).forEach(([key, items]) => {

            if (!ANALYTICS_FILTERS[key]) {

                return;

            }

            if (key === "inicio" || key === "fim") {

                return;

            }

            preencherOpcoesFiltro(

                key,

                items,

                {

                    preserve: true

                }

            );

        });

        this.atualizarInterface();

    }

    /* =====================================================
       33 — CONTROLE DE DISPONIBILIDADE
       ===================================================== */

    definirDisponibilidade(availability = {}) {

        Object.entries(availability).forEach(

            ([key, available]) => {

                if (key === "inicio" || key === "fim") {

                    return;

                }

                definirDisponibilidadeFiltro(

                    key,

                    Boolean(available)

                );

            }

        );

        const details = byId(

            "analytics-detalhes-filtros"

        );

        if (details) {

            const availableFields = [...details.querySelectorAll(

                "select"

            )].some(field => {

                return !field.disabled &&

                    !field.closest("label[hidden]");

            });

            details.hidden = !availableFields;

        }

        this.atualizarInterface();

    }

    /* =====================================================
       34 — REINICIALIZAÇÃO DO AMBIENTE
       ===================================================== */

    reiniciarAmbiente() {

        if (this.busy || this.destroyed) {

            return false;

        }

        this.appliedFilters = null;

        Object.keys(ANALYTICS_FILTERS).forEach(key => {

            if (key === "inicio" || key === "fim") {

                return;

            }

            preencherOpcoesFiltro(

                key,

                [],

                {

                    preserve: false

                }

            );

            definirDisponibilidadeFiltro(

                key,

                false

            );

        });

        this.definirPeriodo(

            this.defaultPreset,

            false

        );

        this.limparErro();

        this.atualizarInterface();

        return true;

    }

    /* =====================================================
       35 — RESUMO DOS FILTROS
       ===================================================== */

    obterResumo(appliedOnly = true) {

        const filters = appliedOnly

            ? this.appliedFilters

            : this.obterFiltros();

        if (!filters) {

            return [];

        }

        return Object.entries(filters)

            .filter(([key, value]) => {

                return Boolean(value) &&

                    Boolean(ANALYTICS_FILTERS[key]);

            })

            .map(([key, value]) => {

                const configuration = ANALYTICS_FILTERS[key];

                const field = getField(key);

                let description = value;

                if (key === "inicio" || key === "fim") {

                    description = formatarDataBrasileira(value);

                } else if (field instanceof HTMLSelectElement) {

                    const option = [...field.options].find(

                        item => item.value === value

                    );

                    description = option?.textContent || value;

                }

                return {

                    key,

                    label: configuration.label,

                    value,

                    description

                };

            });

    }

    /* =====================================================
       36 — DESTRUIÇÃO DO CONTROLADOR
       ===================================================== */

    destruir() {

        this.destroyed = true;

        this.listeners.forEach(listener => {

            listener.element.removeEventListener(

                listener.event,

                listener.handler

            );

        });

        this.listeners = [];

        this.periodContainer?.remove();

        this.activeContainer?.remove();

        this.pendingMessage?.remove();

        this.periodDescription?.remove();

        this.form.removeAttribute("aria-busy");

        if (this.applyButton) {

            this.applyButton.disabled = false;

            this.applyButton.textContent = "Aplicar filtros";

        }

        if (this.clearButton) {

            this.clearButton.disabled = false;

        }

        this.initialized = false;

    }

}

/* =========================================================
   37 — FUNÇÃO DE INICIALIZAÇÃO
   ========================================================= */

export function inicializarFiltrosAnalytics(
    configuration = {}
) {

    const controller = new AnalyticsFilters(

        configuration

    );

    return controller.inicializar();

}

/* =========================================================
   FIM — PRUMOANALYTICS FILTER ENGINE
   FOURBYTE
   ========================================================= */
