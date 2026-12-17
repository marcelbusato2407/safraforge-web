// Palettes checked for color blindness and contrast (fixed order: the color follows the category, never the position).

export const MAIN_SERIES_COLOR = "#1E8048";
export const HIGHLIGHT_SERIES_COLOR = "#145A33";
export const PREVIOUS_SERIES_COLOR = "#7B7B7B";

export const PAYMENT_METHOD_COLORS = {
    PIX: "#8A63C7",
    CASH: "#C25A2C",
    BOLETO: "#1E8048",
    BANK_TRANSFER: "#3A78C2",
    DEBIT_CARD: "#2E9AA6",
    CREDIT_CARD: "#D9A400",
    CHECK: "#8C6D46",
    OTHER: "#8C8C8C",
};

export const SALES_ORDER_STATUS_COLORS = {
    DRAFT: "#8C8C8C",
    CONFIRMED: "#3A78C2",
    COMPLETED: "#1E8048",
    CANCELLED: "#C8372D",
};

export const DELIVERY_PROGRESS_COLORS = {
    NOT_DELIVERED: "#D9A400",
    PARTIALLY_DELIVERED: "#3A78C2",
    DELIVERED: "#1E8048",
};

export const PAYMENT_PROGRESS_COLORS = {
    UNPAID: "#D9A400",
    PARTIALLY_PAID: "#3A78C2",
    PAID: "#1E8048",
};

// Single-hue scale (green), from the lowest to the highest value.
export const GREEN_SCALE = ["#84BF92", "#5AA973", "#3A9259", "#22743F", "#145A33"];

export function scaleColor(ratio) {
    const index = Math.min(GREEN_SCALE.length - 1, Math.floor(ratio * GREEN_SCALE.length));
    return { background: GREEN_SCALE[index], lightText: index >= 2 };
}
