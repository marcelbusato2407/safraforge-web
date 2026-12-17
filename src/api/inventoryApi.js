import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getStockPositionsApi({ page = 0, size = 10, search = "", sortBy = "name", direction = "asc", productIds = [], stockStatus = [] } = {}) {
    return apiFetch(`/inventory${buildQuery({ page, size, sort: `${sortBy},${direction}`, search, productIds, stockStatus })}`).then(normalizePage);
}

export function getInventorySummaryApi() {
    return apiFetch("/inventory/summary");
}

export function getStockMovementsApi({
    page = 0, size = 10, search = "", sortBy = "movementDate", direction = "desc",
    productIds = [], types = [], startDate, endDate,
} = {}) {
    return apiFetch(`/inventory/movements${buildQuery({
        page, size, sort: [`${sortBy},${direction}`, "id,desc"], search, productIds, types, startDate, endDate,
    })}`).then(normalizePage);
}

export function registerStockMovementApi(data) {
    return apiFetch("/inventory/movements", { method: "POST", body: toJson(data) });
}
