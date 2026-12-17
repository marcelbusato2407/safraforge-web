import { apiFetch, toJson } from "./api";

export function getUsersApi() {
    return apiFetch("/users");
}

export function getUserOptionsApi() {
    return apiFetch("/users/options");
}

export function createUserApi(data) {
    return apiFetch("/users", { method: "POST", body: toJson(data) });
}

export function updateUserApi(id, data) {
    return apiFetch(`/users/${id}`, { method: "PUT", body: toJson(data) });
}

export function resetUserPasswordApi(id, password) {
    return apiFetch(`/users/${id}/password`, { method: "PUT", body: toJson({ newPassword: password }) });
}

export function setUserActiveApi(id, active) {
    return apiFetch(`/users/${id}/${active ? "activate" : "deactivate"}`, { method: "PATCH" });
}
