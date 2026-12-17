import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getDeliveriesApi({
    page = 0, size = 10, search = "", sortBy = "deliveryNumber", direction = "desc",
    statuses = [], customerIds = [], salesOrderId, scheduledFrom, scheduledTo,
} = {}) {
    return apiFetch(`/deliveries${buildQuery({
        page, size, sort: `${sortBy},${direction}`, search, statuses, customerIds, salesOrderId, scheduledFrom, scheduledTo,
    })}`).then(normalizePage);
}

export function getDeliveryApi(id) {
    return apiFetch(`/deliveries/${id}`);
}

export function getDeliverySummaryApi() {
    return apiFetch("/deliveries/summary");
}

export function getPendingDeliveryItemsApi(salesOrderId) {
    return apiFetch(`/deliveries/pending-items${buildQuery({ salesOrderId })}`);
}

export function createDeliveryApi(data) {
    return apiFetch("/deliveries", { method: "POST", body: toJson(data) });
}

export function updateDeliveryApi(id, data) {
    return apiFetch(`/deliveries/${id}`, { method: "PUT", body: toJson(data) });
}

export function dispatchDeliveryApi(id, data = {}) {
    return apiFetch(`/deliveries/${id}/dispatch`, { method: "PATCH", body: toJson(data) });
}

export function completeDeliveryApi(id, data) {
    return apiFetch(`/deliveries/${id}/complete`, { method: "PATCH", body: toJson(data) });
}

export function failDeliveryApi(id, reason) {
    return apiFetch(`/deliveries/${id}/fail`, { method: "PATCH", body: toJson({ reason }) });
}

export function cancelDeliveryApi(id, reason) {
    return apiFetch(`/deliveries/${id}/cancel`, { method: "PATCH", body: toJson({ reason }) });
}

export function setDeliveryReceiptApi(id, fileId) {
    return apiFetch(`/deliveries/${id}/signed-receipt`, { method: "PUT", body: toJson({ fileId }) });
}
