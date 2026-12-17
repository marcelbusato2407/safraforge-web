import { apiFetch, toJson } from "./api";

export function loginApi(email, password) {
    return apiFetch("/auth/login", { method: "POST", body: toJson({ email, password }) });
}

export function registerFarmApi(data) {
    return apiFetch("/auth/register", { method: "POST", body: toJson(data) });
}

export function forgotPasswordApi(email) {
    return apiFetch("/auth/password/forgot", { method: "POST", body: toJson({ email }) });
}

export function resetPasswordApi(token, newPassword) {
    return apiFetch("/auth/password/reset", { method: "POST", body: toJson({ token, newPassword }) });
}

export function getMeApi() {
    return apiFetch("/auth/me");
}

export function updateProfileApi(data) {
    return apiFetch("/auth/me", { method: "PUT", body: toJson(data) });
}

export function changePasswordApi(currentPassword, newPassword) {
    return apiFetch("/auth/me/password", { method: "PUT", body: toJson({ currentPassword, newPassword }) });
}
