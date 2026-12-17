import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useState } from "react";
import { LuMousePointerClick, LuX } from "react-icons/lu";
import IndicatorCard from "../IndicatorCard/IndicatorCard";
import ChartCard from "../ChartCard/ChartCard";
import PeriodFilter from "../PeriodFilter/PeriodFilter";
import ColumnFilter from "../ColumnFilter/ColumnFilter";
import Tabs from "../Tabs/Tabs";
import TrendChart from "../TrendChart/TrendChart";
import RankingChart from "../RankingChart/RankingChart";
import DistributionChart from "../DistributionChart/DistributionChart";
import WeekdayHeatmap from "../WeekdayHeatmap/WeekdayHeatmap";
import { getSalesStatisticsApi } from "../../api/salesOrderApi";
import { useError } from "../../contexts/ErrorContext";
import { isAdmin } from "../../utils/session";
import { PAYMENT_PROGRESS, SALES_ORDER_STATUSES } from "../../utils/labels";
import { PAYMENT_PROGRESS_COLORS, SALES_ORDER_STATUS_COLORS } from "../../utils/chartColors";
import { formatCurrency } from "../../utils/format";
import {
    DEFAULT_STATISTICS_STATUSES,
    EMPTY_FILTERS,
    GRANULARITY_LABELS,
    PERIODS,
    buildIntervals,
    calculateIndicators,
    choosePeriodGranularity,
    countActiveFilters,
    daysInPeriod,
    distributeByField,
    filterOrders,
    formatCompactMoney,
    formatNumber,
    formatShortDate,
    groupByInterval,
    groupByWeekDay,
    isInPeriod,
    productRanking,
    rankingByField,
} from "../../utils/salesStatistics";
import styles from "./SalesStatistics.module.css";

const TREND_METRICS = [
    { value: "revenue", label: "Faturamento" },
    { value: "count", label: "Nº de vendas" },
];

const TREND_MODES = [
    { value: "chart", label: "Gráfico" },
    { value: "table", label: "Tabela" },
];

const FILTER_LABELS = {
    customers: "Cliente",
    sellers: "Vendedor",
    products: "Produto",
    statuses: "Situação",
    paymentProgress: "Recebimento",
};

// The statistics only show sales: drafts are left out of the status options.
const STATISTICS_STATUSES = SALES_ORDER_STATUSES.filter((status) => status.value !== "DRAFT");

const INITIAL_PERIOD = { type: PERIODS[0].value, ...PERIODS[0].calculate(new Date()) };

function sameStatuses(list, reference) {
    return list.length === reference.length && reference.every((status) => list.includes(status));
}

function uniqueOptions(orders, idField, labelField) {
    const map = new Map();
    orders.forEach((order) => {
        if (order[idField] !== null && order[idField] !== undefined) {
            map.set(order[idField], order[labelField] ?? "-");
        }
    });
    return [...map.entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

function productOptions(orders) {
    const map = new Map();
    orders.forEach((order) => order.items.forEach((item) => map.set(item.productId, item.productName)));
    return [...map.entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

export default function SalesStatistics() {

    const userIsAdmin = isAdmin();
    const showError = useError();
    const [retryKey, retry] = useRetry();

    const [period, setPeriod] = useState(INITIAL_PERIOD);
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadedOnce, setLoadedOnce] = useState(false);
    const [trendMetric, setTrendMetric] = useState("revenue");
    const [trendMode, setTrendMode] = useState("chart");

    const loadOrders = useCallback(async () => {
        try {
            setLoading(true);
            const result = await getSalesStatisticsApi({ startDate: period.start, endDate: period.end });
            setOrders(result ?? []);
            setLoadedOnce(true);
        } catch (error) {
            showError({
                title: "Erro ao carregar estatísticas",
                defaultMessage: "Não foi possível carregar as estatísticas de vendas.",
                error,
                retry,
            });
        } finally {
            setLoading(false);
        }
    }, [showError, period, retry]);

    useEffect(() => {
        loadOrders();
    }, [retryKey, loadOrders]);

    // ---------- Data slices ----------

    const periodOrders = orders.filter((order) => order.status !== "DRAFT" && isInPeriod(order.orderDate, period));
    const filteredOrders = filterOrders(periodOrders, filters);
    const indicators = calculateIndicators(filteredOrders);

    const granularity = choosePeriodGranularity(period);
    const intervals = buildIntervals(period, granularity);
    const intervalGroups = groupByInterval(filteredOrders, intervals);

    const products = productRanking(filterOrders(periodOrders, filters, "products"));
    const customers = rankingByField(filterOrders(periodOrders, filters, "customers"), "customerId", "customerName");
    const sellers = rankingByField(filterOrders(periodOrders, filters, "sellers"), "sellerId", "sellerName");
    const statuses = distributeByField(filterOrders(periodOrders, filters, "statuses"), "status", STATISTICS_STATUSES);
    const paymentProgress = distributeByField(filterOrders(periodOrders, filters, "paymentProgress"), "paymentProgress", PAYMENT_PROGRESS);
    const weekDays = groupByWeekDay(filteredOrders);

    const filterOptions = {
        customers: uniqueOptions(orders, "customerId", "customerName"),
        sellers: uniqueOptions(orders, "sellerId", "sellerName"),
        products: productOptions(orders),
        statuses: STATISTICS_STATUSES,
        paymentProgress: PAYMENT_PROGRESS,
    };

    const highlightedStatuses = sameStatuses(filters.statuses, DEFAULT_STATISTICS_STATUSES) ? [] : filters.statuses;
    const activeFilterCount = countActiveFilters(filters);
    const cancelledIncluded = filters.statuses.length === 0 || filters.statuses.includes("CANCELLED");

    // ---------- Filter actions ----------

    function applyFilter(field, values) {
        setFilters((current) => ({ ...current, [field]: values }));
    }

    function toggleFilterValue(field, value) {
        setFilters((current) => {
            if (field === "statuses") {
                if (sameStatuses(current.statuses, DEFAULT_STATISTICS_STATUSES)) {
                    return { ...current, statuses: [value] };
                }

                const next = current.statuses.includes(value)
                    ? current.statuses.filter((status) => status !== value)
                    : [...current.statuses, value];
                return { ...current, statuses: next.length > 0 ? next : DEFAULT_STATISTICS_STATUSES };
            }

            const values = current[field];
            return {
                ...current,
                [field]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
            };
        });
    }

    function removeFilter(field, value) {
        if (field === "statuses") {
            const remaining = filters.statuses.filter((status) => status !== value);
            applyFilter("statuses", remaining.length > 0 ? remaining : DEFAULT_STATISTICS_STATUSES);
            return;
        }
        applyFilter(field, filters[field].filter((item) => item !== value));
    }

    function clearFilters() {
        setFilters(EMPTY_FILTERS);
    }

    const visibleFilters = Object.entries(filters).flatMap(([field, values]) => {
        if (field === "statuses" && sameStatuses(values, DEFAULT_STATISTICS_STATUSES)) return [];
        if (field === "sellers" && !userIsAdmin) return [];

        return values.map((value) => ({
            field,
            value,
            label: filterOptions[field].find((option) => option.value === value)?.label ?? "-",
        }));
    });

    // ---------- Texts ----------

    const trendValues = intervalGroups.map((group) => group[trendMetric]);
    const averagePerDay = indicators.revenue / daysInPeriod(period);
    const isRevenue = trendMetric === "revenue";
    const receivedShare = indicators.revenue > 0 ? indicators.received / indicators.revenue : 0;

    if (!loadedOnce) {
        return (
            <div className={styles.initialLoading}>
                {loading ? "Carregando estatísticas..." : "Não foi possível carregar as estatísticas."}
            </div>
        );
    }

    return (
        <div className={styles.statistics}>
            <div className={styles.filterBar}>
                <div className={styles.filters}>
                    <PeriodFilter period={period} onChange={setPeriod} />

                    <ColumnFilter
                        variant="pill"
                        title="Produto"
                        options={filterOptions.products}
                        selected={filters.products}
                        onApply={(values) => applyFilter("products", values)}
                    />
                    <ColumnFilter
                        variant="pill"
                        title="Cliente"
                        options={filterOptions.customers}
                        selected={filters.customers}
                        onApply={(values) => applyFilter("customers", values)}
                    />
                    {userIsAdmin && (
                        <ColumnFilter
                            variant="pill"
                            title="Vendedor"
                            options={filterOptions.sellers}
                            selected={filters.sellers}
                            onApply={(values) => applyFilter("sellers", values)}
                        />
                    )}
                    <ColumnFilter
                        variant="pill"
                        title="Recebimento"
                        options={PAYMENT_PROGRESS}
                        selected={filters.paymentProgress}
                        onApply={(values) => applyFilter("paymentProgress", values)}
                    />
                    <ColumnFilter
                        variant="pill"
                        title="Situação"
                        options={STATISTICS_STATUSES}
                        selected={filters.statuses}
                        selectionText={highlightedStatuses.length === 0 && !cancelledIncluded ? "Sem canceladas" : undefined}
                        highlight={highlightedStatuses.length > 0 || filters.statuses.length === 0}
                        onApply={(values) => applyFilter("statuses", values)}
                    />
                </div>
            </div>

            {visibleFilters.length > 0 ? (
                <div className={styles.activeFilters}>
                    <span className={styles.activeFiltersTitle}>Filtrando por:</span>
                    {visibleFilters.map((filter) => (
                        <button
                            key={`${filter.field}-${filter.value}`}
                            type="button"
                            className={styles.chip}
                            onClick={() => removeFilter(filter.field, filter.value)}
                            aria-label={`Remover filtro ${FILTER_LABELS[filter.field]}: ${filter.label}`}
                        >
                            <span className={styles.chipField}>{FILTER_LABELS[filter.field]}:</span>
                            {filter.label}
                            <LuX aria-hidden="true" />
                        </button>
                    ))}
                    {activeFilterCount > 0 && (
                        <button type="button" className={styles.clear} onClick={clearFilters}>
                            Limpar filtros
                        </button>
                    )}
                </div>
            ) : (
                <p className={styles.tip}>
                    <LuMousePointerClick aria-hidden="true" />
                    Dica: clique nos itens dos gráficos para filtrar a tela inteira. Clique de novo para tirar o filtro.
                </p>
            )}

            <div className={`${styles.content} ${loading ? styles.contentUpdating : ""}`} aria-busy={loading}>
                <div className={styles.indicators}>
                    <IndicatorCard
                        title="Faturamento"
                        value={formatCurrency(indicators.revenue)}
                        detail={`Média de ${formatCurrency(averagePerDay)} por dia`}
                    />
                    <IndicatorCard
                        title="Vendas realizadas"
                        value={formatNumber(indicators.count)}
                        detail={`Para ${formatNumber(indicators.customers)} ${indicators.customers === 1 ? "cliente" : "clientes diferentes"}`}
                    />
                    <IndicatorCard
                        title="Valor médio por venda"
                        value={formatCurrency(indicators.averageTicket)}
                        detail={`Maior venda: ${formatCurrency(indicators.biggestSale)}`}
                    />
                    <IndicatorCard
                        title="Falta receber"
                        value={formatCurrency(indicators.receivable)}
                        detail={`Já recebido: ${formatCurrency(indicators.received)}`}
                    />
                </div>

                <ChartCard
                    title={isRevenue ? "Faturamento ao longo do tempo" : "Vendas ao longo do tempo"}
                    subtitle={`${formatShortDate(period.start)} a ${formatShortDate(period.end)}, ${GRANULARITY_LABELS[granularity]}. Passe o mouse sobre as colunas para ver os valores.`}
                    actions={
                        <>
                            <Tabs size="small" label="Escolher o que mostrar no gráfico" tabs={TREND_METRICS} activeTab={trendMetric} onSelect={setTrendMetric} />
                            <span className={styles.separator} aria-hidden="true" />
                            <Tabs size="small" label="Escolher entre gráfico e tabela" tabs={TREND_MODES} activeTab={trendMode} onSelect={setTrendMode} />
                        </>
                    }
                >
                    <TrendChart
                        intervals={intervals}
                        values={trendValues}
                        mode={trendMode}
                        metricName={isRevenue ? "Faturamento" : "Nº de vendas"}
                        formatValue={isRevenue ? formatCurrency : (value) => `${formatNumber(value)} ${value === 1 ? "venda" : "vendas"}`}
                        formatAxis={isRevenue ? formatCompactMoney : formatNumber}
                    />
                </ChartCard>

                <div className={styles.doubleGrid}>
                    <ChartCard title="Produtos que mais faturaram" subtitle="Valor vendido de cada produto. Clique para filtrar.">
                        <RankingChart
                            items={products}
                            selected={filters.products}
                            onSelect={(id) => toggleFilterValue("products", id)}
                            formatValue={formatCurrency}
                            emptyText="Nenhum produto vendido neste período"
                        />
                    </ChartCard>

                    <ChartCard title="Clientes que mais compraram" subtitle="Total comprado por cliente. Clique para filtrar.">
                        <RankingChart
                            items={customers}
                            selected={filters.customers}
                            onSelect={(id) => toggleFilterValue("customers", id)}
                            formatValue={formatCurrency}
                            emptyText="Nenhum cliente comprou neste período"
                        />
                    </ChartCard>
                </div>

                <div className={styles.tripleGrid}>
                    <ChartCard
                        title="Situação das vendas"
                        subtitle="Em que etapa cada venda está."
                        footer={cancelledIncluded ? null : "As vendas canceladas não entram nos totais. Clique em “Cancelada” para vê-las."}
                    >
                        <DistributionChart
                            items={statuses}
                            colors={SALES_ORDER_STATUS_COLORS}
                            selected={highlightedStatuses}
                            onSelect={(id) => toggleFilterValue("statuses", id)}
                            formatValue={formatCurrency}
                        />
                    </ChartCard>

                    <ChartCard title="Recebimento" subtitle={`${Math.round(receivedShare * 100)}% do faturamento já foi recebido.`}>
                        <DistributionChart
                            items={paymentProgress}
                            colors={PAYMENT_PROGRESS_COLORS}
                            selected={filters.paymentProgress}
                            onSelect={(id) => toggleFilterValue("paymentProgress", id)}
                            formatValue={formatCurrency}
                        />
                    </ChartCard>

                    <ChartCard title="Vendas por dia da semana" subtitle="Faturamento somado de cada dia da semana.">
                        <WeekdayHeatmap days={weekDays} />
                    </ChartCard>
                </div>

                {userIsAdmin && (
                    <ChartCard title="Desempenho dos vendedores" subtitle="Total vendido por cada vendedor. Clique para filtrar.">
                        <RankingChart
                            items={sellers}
                            selected={filters.sellers}
                            onSelect={(id) => toggleFilterValue("sellers", id)}
                            formatValue={formatCurrency}
                            limit={5}
                            emptyText="Nenhuma venda neste período"
                        />
                    </ChartCard>
                )}
            </div>
        </div>
    );
}
