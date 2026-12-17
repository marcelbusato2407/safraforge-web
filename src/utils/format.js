// pt-BR formatting helpers used by tables, cards and forms.

const currencyFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const compactCurrencyFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
const quantityFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const percentFormat = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function formatCurrency(value) {
    return currencyFormat.format(Number(value ?? 0));
}

export function formatCompactCurrency(value) {
    return compactCurrencyFormat.format(Number(value ?? 0));
}

export function formatQuantity(value) {
    return quantityFormat.format(Number(value ?? 0));
}

export function formatPercent(value) {
    return percentFormat.format(Number(value ?? 0));
}

// "2026-12-14" -> "14/12/2026" (dates come from the API without time zone).
export function formatDate(value) {
    if (!value) return "";
    const [year, month, day] = String(value).slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
}

export function formatDateTime(value) {
    if (!value) return "";
    return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// Today's date as "yyyy-MM-dd" in the local time zone.
export function today() {
    return toIsoDate(new Date());
}

export function toIsoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDate(value) {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function addDays(isoDate, days) {
    const date = parseIsoDate(isoDate);
    date.setDate(date.getDate() + days);
    return toIsoDate(date);
}

export function onlyDigits(value) {
    return String(value ?? "").replace(/\D/g, "");
}

// (11)91234-5678 while typing; the API receives only the digits.
export function formatPhone(value) {
    const digits = onlyDigits(value).slice(0, 11);

    if (digits.length <= 2) return digits ? `(${digits}` : "";
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

// CPF (11 digits) or CNPJ (14 digits) with the usual punctuation.
export function formatDocument(value) {
    const digits = onlyDigits(value).slice(0, 14);

    if (digits.length <= 11) {
        return digits
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }

    return digits
        .replace(/(\d{2})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1/$2")
        .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function formatPostalCode(value) {
    const digits = onlyDigits(value).slice(0, 8);
    return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

// Accepts "1.234,56" or "1234.56" typed by the user and returns a number (or null when empty).
export function parseDecimal(value) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "number") return value;

    const text = String(value).trim();
    const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
    const number = Number(normalized);
    return Number.isNaN(number) ? null : number;
}

export function unitShort(unit) {
    return { BALE: "fardos", ROUND_BALE: "rolos", KG: "kg", TON: "t", UNIT: "un." }[unit] ?? "";
}

export function formatQuantityWithUnit(value, unit) {
    return `${formatQuantity(value)} ${unitShort(unit)}`.trim();
}
