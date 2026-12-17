import { parseIsoDate, toIsoDate } from "./format";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SHORT_MONTH_NAMES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const WEEK_DAYS = [
    { index: 0, short: "Dom", long: "Domingo" },
    { index: 1, short: "Seg", long: "Segunda-feira" },
    { index: 2, short: "Ter", long: "Terça-feira" },
    { index: 3, short: "Qua", long: "Quarta-feira" },
    { index: 4, short: "Qui", long: "Quinta-feira" },
    { index: 5, short: "Sex", long: "Sexta-feira" },
    { index: 6, short: "Sáb", long: "Sábado" },
];

// Drafts and cancelled orders are not sales yet, so the statistics start without them.
export const DEFAULT_STATISTICS_STATUSES = ["CONFIRMED", "COMPLETED"];

export const EMPTY_FILTERS = {
    customers: [],
    sellers: [],
    products: [],
    statuses: DEFAULT_STATISTICS_STATUSES,
    paymentProgress: [],
};

// ---------- Dates ----------

function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function daysInPeriod({ start, end }) {
    return Math.round((parseIsoDate(end) - parseIsoDate(start)) / MS_PER_DAY) + 1;
}

function formatDayMonth(date) {
    return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatShortDate(iso) {
    const date = parseIsoDate(iso);
    return `${formatDayMonth(date)}/${date.getFullYear()}`;
}

export const PERIODS = [
    {
        value: "last_30_days",
        label: "Últimos 30 dias",
        calculate: (now) => ({ start: toIsoDate(addDays(now, -29)), end: toIsoDate(now) }),
    },
    {
        value: "this_month",
        label: "Este mês",
        calculate: (now) => ({ start: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)), end: toIsoDate(now) }),
    },
    {
        value: "last_month",
        label: "Mês passado",
        calculate: (now) => ({
            start: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
            end: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 0)),
        }),
    },
    {
        value: "last_90_days",
        label: "Últimos 3 meses",
        calculate: (now) => ({ start: toIsoDate(addDays(now, -89)), end: toIsoDate(now) }),
    },
    {
        value: "this_year",
        label: "Este ano",
        calculate: (now) => ({ start: toIsoDate(new Date(now.getFullYear(), 0, 1)), end: toIsoDate(now) }),
    },
    {
        value: "last_12_months",
        label: "Últimos 12 meses",
        calculate: (now) => ({
            start: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 11, 1)),
            end: toIsoDate(now),
        }),
    },
];

export function choosePeriodGranularity(period) {
    const days = daysInPeriod(period);

    if (days <= 45) return "day";
    if (days <= 150) return "week";
    return "month";
}

export const GRANULARITY_LABELS = {
    day: "por dia",
    week: "por semana",
    month: "por mês",
};

// Splits the period into ranges (days, weeks or months) for the trend chart.
export function buildIntervals({ start, end }, granularity) {
    const intervals = [];
    const endDate = parseIsoDate(end);
    let cursor = parseIsoDate(start);

    while (cursor <= endDate) {
        let intervalEnd;
        let shortLabel;
        let longLabel;

        if (granularity === "day") {
            intervalEnd = cursor;
            shortLabel = formatDayMonth(cursor);
            longLabel = `${WEEK_DAYS[cursor.getDay()].long}, ${formatDayMonth(cursor)}/${cursor.getFullYear()}`;
        } else if (granularity === "week") {
            intervalEnd = addDays(cursor, 6) > endDate ? endDate : addDays(cursor, 6);
            shortLabel = formatDayMonth(cursor);
            longLabel = `Semana de ${formatDayMonth(cursor)} a ${formatDayMonth(intervalEnd)}`;
        } else {
            const lastDayOfMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
            intervalEnd = lastDayOfMonth > endDate ? endDate : lastDayOfMonth;
            shortLabel = `${SHORT_MONTH_NAMES[cursor.getMonth()]}/${String(cursor.getFullYear()).slice(2)}`;
            longLabel = `${MONTH_NAMES[cursor.getMonth()].replace(/^./, (c) => c.toUpperCase())} de ${cursor.getFullYear()}`;
        }

        intervals.push({ start: toIsoDate(cursor), end: toIsoDate(intervalEnd), shortLabel, longLabel });

        cursor = addDays(intervalEnd, 1);
    }

    return intervals;
}

export function isInPeriod(iso, { start, end }) {
    return iso >= start && iso <= end;
}

// ---------- Filters ----------

const FILTER_FIELDS = {
    customers: (order, values) => values.includes(order.customerId),
    sellers: (order, values) => values.includes(order.sellerId),
    products: (order, values) => order.items.some((item) => values.includes(item.productId)),
    statuses: (order, values) => values.includes(order.status),
    paymentProgress: (order, values) => values.includes(order.paymentProgress),
};

// Applies every filter except the one in "ignore", so the chart that created a filter
// keeps showing all its options, with the selected one highlighted.
export function filterOrders(orders, filters, ignore = null) {
    return orders.filter((order) =>
        Object.entries(FILTER_FIELDS).every(([field, matches]) => {
            if (field === ignore) return true;
            const values = filters[field];
            return !values || values.length === 0 || matches(order, values);
        })
    );
}

export function countActiveFilters(filters) {
    return Object.entries(filters).filter(([field, values]) => {
        if (field === "statuses") {
            return values.length !== DEFAULT_STATISTICS_STATUSES.length
                || !DEFAULT_STATISTICS_STATUSES.every((status) => values.includes(status));
        }
        return values.length > 0;
    }).length;
}

// ---------- Indicators ----------

function openAmount(order) {
    if (order.status === "CANCELLED") return 0;
    return Math.max((Number(order.totalAmount) || 0) - (Number(order.paidAmount) || 0), 0);
}

export function calculateIndicators(orders) {
    const revenue = orders.reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);
    const receivable = orders.reduce((sum, order) => sum + openAmount(order), 0);
    const count = orders.length;

    return {
        revenue,
        count,
        biggestSale: orders.reduce((biggest, order) => Math.max(biggest, Number(order.totalAmount) || 0), 0),
        customers: new Set(orders.map((order) => order.customerId)).size,
        averageTicket: count > 0 ? revenue / count : 0,
        receivable,
        received: Math.max(revenue - receivable, 0),
    };
}

export function groupByInterval(orders, intervals) {
    const groups = intervals.map(() => ({ revenue: 0, count: 0 }));

    orders.forEach((order) => {
        const index = intervals.findIndex((interval) => isInPeriod(order.orderDate, interval));
        if (index === -1) return;

        groups[index].revenue += Number(order.totalAmount) || 0;
        groups[index].count += 1;
    });

    return groups;
}

function sortRanking(map) {
    return [...map.values()].sort((a, b) => b.value - a.value);
}

export function productRanking(orders) {
    const map = new Map();

    orders.forEach((order) => {
        order.items.forEach((item) => {
            const current = map.get(item.productId) ?? { id: item.productId, label: item.productName, value: 0, orders: new Set() };
            current.value += Number(item.totalAmount) || 0;
            current.orders.add(order.id);
            map.set(item.productId, current);
        });
    });

    return sortRanking(map).map((product) => ({ ...product, orders: product.orders.size }));
}

export function rankingByField(orders, idField, labelField) {
    const map = new Map();

    orders.forEach((order) => {
        const id = order[idField];
        const current = map.get(id) ?? { id, label: order[labelField] ?? "-", value: 0, orders: 0 };
        current.value += Number(order.totalAmount) || 0;
        current.orders += 1;
        map.set(id, current);
    });

    return sortRanking(map);
}

export function distributeByField(orders, field, options) {
    return options.map((option) => {
        const group = orders.filter((order) => order[field] === option.value);

        return {
            ...option,
            id: option.value,
            value: group.reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0),
            orders: group.length,
        };
    });
}

export function groupByWeekDay(orders) {
    const groups = WEEK_DAYS.map((day) => ({ ...day, value: 0, orders: 0 }));

    orders.forEach((order) => {
        const day = parseIsoDate(order.orderDate).getDay();
        groups[day].value += Number(order.totalAmount) || 0;
        groups[day].orders += 1;
    });

    return groups;
}

// ---------- Formatting ----------

export function formatCompactMoney(value) {
    const number = Number(value) || 0;
    const absolute = Math.abs(number);

    if (absolute >= 1_000_000) {
        return `R$ ${(number / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
    }

    if (absolute >= 1_000) {
        return `R$ ${(number / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
    }

    return `R$ ${number.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

export function formatNumber(value) {
    return (Number(value) || 0).toLocaleString("pt-BR");
}

export function formatPercentage(value, decimals = 0) {
    return (Number(value) || 0).toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: decimals });
}

export function pluralizeSales(count) {
    return `${formatNumber(count)} ${count === 1 ? "venda" : "vendas"}`;
}
