import { apiFetch, apiFetchFile } from "./api";

// Uploads an image (JPG, PNG, WebP up to 5 MB) or a PDF (up to 10 MB) and returns { id, ... }.
export function uploadFileApi(file) {
    const body = new FormData();
    body.append("file", file);
    return apiFetch("/files", { method: "POST", body });
}

export function getFileApi(fileId) {
    return apiFetchFile(`/files/${fileId}`);
}
