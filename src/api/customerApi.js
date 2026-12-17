import { apiFetch, buildQuery, normalizePage, toJson } from "./api";

export function getCustomersApi({ page = 0, size = 10, search = "", sortBy = "name", direction = "asc", types = [], active = [] } = {}) {
    return apiFetch(`/customers${buildQuery({ page, size, sort: `${sortBy},${direction}`, search, types, active })}`).then(normalizePage);
}

export function getCustomerOptionsApi() {
    return apiFetch("/customers/options");
}

export function getCustomerApi(id) {
    return apiFetch(`/customers/${id}`);
}

export function createCustomerApi(data) {
    return apiFetch("/customers", { method: "POST", body: toJson(data) });
}

export function updateCustomerApi(id, data) {
    return apiFetch(`/customers/${id}`, { method: "PUT", body: toJson(data) });
}

export function setCustomerActiveApi(id, active) {
    return apiFetch(`/customers/${id}/${active ? "activate" : "deactivate"}`, { method: "PATCH" });
}
