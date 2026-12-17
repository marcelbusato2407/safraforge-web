import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getProductsApi({ page = 0, size = 10, search = "", sortBy = "name", direction = "asc", units = [], active = [] } = {}) {
    return apiFetch(`/products${buildQuery({ page, size, sort: `${sortBy},${direction}`, search, units, active })}`).then(normalizePage);
}

export function getProductOptionsApi() {
    return apiFetch("/products/options");
}

export function createProductApi(data) {
    return apiFetch("/products", { method: "POST", body: toJson(data) });
}

export function updateProductApi(id, data) {
    return apiFetch(`/products/${id}`, { method: "PUT", body: toJson(data) });
}

export function setProductActiveApi(id, active) {
    return apiFetch(`/products/${id}/${active ? "activate" : "deactivate"}`, { method: "PATCH" });
}
