// Enum values sent by the API with their Portuguese labels. Each list keeps the order shown in selects.

export const APP_MODULES = [
    { value: "SALES", label: "Vendas" },
    { value: "DELIVERIES", label: "Entregas" },
    { value: "PAYMENTS", label: "Recebimentos" },
    { value: "CUSTOMERS", label: "Clientes" },
    { value: "PRODUCTS", label: "Produtos" },
    { value: "INVENTORY", label: "Estoque" },
    { value: "REPORTS", label: "Relatórios" },
    { value: "USERS", label: "Administrador (usuários e configurações)" },
];

export const CUSTOMER_TYPES = [
    { value: "INDIVIDUAL", label: "Pessoa física" },
    { value: "LEGAL_ENTITY", label: "Pessoa jurídica" },
];

export const UNITS = [
    { value: "BALE", label: "Fardo", short: "fardos" },
    { value: "ROUND_BALE", label: "Rolo", short: "rolos" },
    { value: "KG", label: "Quilo (kg)", short: "kg" },
    { value: "TON", label: "Tonelada (t)", short: "t" },
    { value: "UNIT", label: "Unidade", short: "un." },
];

export const PAYMENT_METHODS = [
    { value: "PIX", label: "Pix" },
    { value: "CASH", label: "Dinheiro" },
    { value: "BOLETO", label: "Boleto" },
    { value: "BANK_TRANSFER", label: "Transferência" },
    { value: "DEBIT_CARD", label: "Cartão de débito" },
    { value: "CREDIT_CARD", label: "Cartão de crédito" },
    { value: "CHECK", label: "Cheque" },
    { value: "OTHER", label: "Outra" },
];

export const PAYMENT_STATUSES = [
    { value: "PENDING", label: "Pendente", className: "warning" },
    { value: "PAID", label: "Pago", className: "success" },
    { value: "CANCELLED", label: "Cancelado", className: "neutral" },
    { value: "REFUNDED", label: "Estornado", className: "danger" },
];

export const SALES_ORDER_STATUSES = [
    { value: "DRAFT", label: "Rascunho", className: "neutral" },
    { value: "CONFIRMED", label: "Confirmada", className: "info" },
    { value: "COMPLETED", label: "Concluída", className: "success" },
    { value: "CANCELLED", label: "Cancelada", className: "danger" },
];

export const PAYMENT_PROGRESS = [
    { value: "UNPAID", label: "Não pago", className: "warning" },
    { value: "PARTIALLY_PAID", label: "Parcialmente pago", className: "info" },
    { value: "PAID", label: "Pago", className: "success" },
];

export const DELIVERY_PROGRESS = [
    { value: "NOT_DELIVERED", label: "Não entregue", className: "warning" },
    { value: "PARTIALLY_DELIVERED", label: "Parcialmente entregue", className: "info" },
    { value: "DELIVERED", label: "Entregue", className: "success" },
];

export const DELIVERY_STATUSES = [
    { value: "PLANNED", label: "Programada", className: "neutral" },
    { value: "IN_TRANSIT", label: "Em trânsito", className: "info" },
    { value: "DELIVERED", label: "Entregue", className: "success" },
    { value: "FAILED", label: "Não realizada", className: "danger" },
    { value: "CANCELLED", label: "Cancelada", className: "neutral" },
];

export const RETURN_DESTINATIONS = [
    { value: "RESTOCK", label: "Voltou para o estoque" },
    { value: "LOSS", label: "Perda (descartar)" },
];

export const MOVEMENT_TYPES = [
    { value: "ENTRY", label: "Entrada" },
    { value: "SALE", label: "Venda" },
    { value: "SALE_REVERSAL", label: "Estorno de venda" },
    { value: "OWN_USE", label: "Uso próprio" },
    { value: "LOSS", label: "Perda" },
    { value: "ADJUSTMENT", label: "Ajuste" },
];

// Types the user can register by hand (sales and reversals come from the orders).
export const MANUAL_MOVEMENT_TYPES = MOVEMENT_TYPES.filter((type) => !type.value.startsWith("SALE"));

export const STOCK_STATUSES = [
    { value: "OK", label: "Normal", className: "success" },
    { value: "BELOW_MINIMUM", label: "Abaixo do mínimo", className: "warning" },
    { value: "OUT_OF_STOCK", label: "Sem estoque", className: "danger" },
];

export function findOption(list, value) {
    return list.find((option) => option.value === value);
}

export function labelOf(list, value) {
    return findOption(list, value)?.label ?? value ?? "";
}

// Used by the "Situação" column of customers, products and users (the API filter takes "true"/"false").
export const ACTIVE_STATUSES = [
    { value: "true", label: "Ativo", className: "success" },
    { value: "false", label: "Inativo", className: "neutral" },
];
