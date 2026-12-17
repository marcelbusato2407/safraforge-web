import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getPaymentsApi({
    page = 0, size = 10, search = "", sortBy = "dueDate", direction = "asc",
    statuses = [], overdue, customerIds = [], salesOrderId, dueFrom, dueTo,
} = {}) {
    return apiFetch(`/payments${buildQuery({
        page, size, sort: [`${sortBy},${direction}`, "id,asc"], search, statuses, overdue, customerIds, salesOrderId, dueFrom, dueTo,
    })}`).then(normalizePage);
}

export function getPaymentSummaryApi() {
    return apiFetch("/payments/summary");
}

export function getOpenOrdersApi() {
    return apiFetch("/payments/open-orders");
}

export function createInstallmentPlanApi(salesOrderId, plan) {
    return apiFetch(`/payments/sales-orders/${salesOrderId}/plan`, { method: "POST", body: toJson(plan) });
}

export function createInstallmentApi(salesOrderId, data) {
    return apiFetch(`/payments/sales-orders/${salesOrderId}`, { method: "POST", body: toJson(data) });
}

export function updateInstallmentApi(id, data) {
    return apiFetch(`/payments/${id}`, { method: "PUT", body: toJson(data) });
}

export function receivePaymentApi(id, data) {
    return apiFetch(`/payments/${id}/receive`, { method: "PATCH", body: toJson(data) });
}

export function undoPaymentApi(id) {
    return apiFetch(`/payments/${id}/undo`, { method: "PATCH" });
}

export function refundPaymentApi(id, reason) {
    return apiFetch(`/payments/${id}/refund`, { method: "PATCH", body: toJson({ reason }) });
}

export function cancelPaymentApi(id, reason) {
    return apiFetch(`/payments/${id}/cancel`, { method: "PATCH", body: toJson({ reason }) });
}

export function setPaymentReceiptApi(id, fileId) {
    return apiFetch(`/payments/${id}/receipt-file`, { method: "PUT", body: toJson({ fileId }) });
}
