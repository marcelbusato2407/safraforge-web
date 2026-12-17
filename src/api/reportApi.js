import { apiFetch, apiFetchFile, toJson } from "./api";

export function getReportCatalogApi() {
    return apiFetch("/reports/catalog");
}

export function generateReportApi(key, filters) {
    return apiFetchFile(`/reports/${key}`, { method: "POST", body: toJson(filters) });
}
