import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getSalesOrdersApi({
    page = 0, size = 10, search = "", sortBy = "orderNumber", direction = "desc",
    customerIds = [], sellerIds = [], productIds = [], statuses = [], paymentProgress = [], deliveryProgress = [],
    startDate, endDate,
} = {}) {
    return apiFetch(`/sales-orders${buildQuery({
        page, size, sort: `${sortBy},${direction}`, search, customerIds, sellerIds, productIds, statuses,
        paymentProgress, deliveryProgress, startDate, endDate,
    })}`).then(normalizePage);
}

export function getSalesOrderApi(id) {
    return apiFetch(`/sales-orders/${id}`);
}

export function getSalesSummaryApi() {
    return apiFetch("/sales-orders/summary");
}

export function getSalesStatisticsApi({ startDate, endDate }) {
    return apiFetch(`/sales-orders/statistics${buildQuery({ startDate, endDate })}`);
}

export function createSalesOrderApi(data) {
    return apiFetch("/sales-orders", { method: "POST", body: toJson(data) });
}

export function updateSalesOrderApi(id, data) {
    return apiFetch(`/sales-orders/${id}`, { method: "PUT", body: toJson(data) });
}

export function confirmSalesOrderApi(id) {
    return apiFetch(`/sales-orders/${id}/confirm`, { method: "PATCH" });
}

export function cancelSalesOrderApi(id, reason) {
    return apiFetch(`/sales-orders/${id}/cancel`, { method: "PATCH", body: toJson({ reason }) });
}

export function generateContractApi(id) {
    return apiFetch(`/sales-orders/${id}/contracts`, { method: "POST" });
}

export function attachSignedContractApi(id, contractId, fileId) {
    return apiFetch(`/sales-orders/${id}/contracts/${contractId}/signed-file`, { method: "PUT", body: toJson({ fileId }) });
}
