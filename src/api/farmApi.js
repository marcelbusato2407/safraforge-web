import { apiFetch, toJson } from "./api";

export function getFarmApi() {
    return apiFetch("/farm");
}

export function updateFarmApi(data) {
    return apiFetch("/farm", { method: "PUT", body: toJson(data) });
}
