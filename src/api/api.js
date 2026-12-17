import { getToken, logout } from "../utils/session";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

const PUBLIC_ROUTES = ["/auth/login", "/auth/register", "/auth/password/forgot", "/auth/password/reset"];

// Sends the authenticated request and handles expired sessions and errors; the caller decides how to read the body.
async function request(url, options = {}) {
    const sendingFormData = options.body instanceof FormData;
    const token = getToken();

    let response;

    try {
        response = await fetch(API_URL + url, {
            ...options,
            headers: {
                ...(!sendingFormData && { "Content-Type": "application/json" }),
                ...(token && { Authorization: `Bearer ${token}` }),
                ...options.headers,
            },
        });
    } catch (networkError) {
        const error = new Error("Não foi possível conectar ao servidor", { cause: networkError });
        error.status = 0;
        error.offline = true;
        throw error;
    }

    if (response.status === 401 && !PUBLIC_ROUTES.includes(url)) {
        logout();
        window.location.href = "/";

        const error = new Error("Sessão expirada");
        error.status = 401;
        error.sessionExpired = true;
        throw error;
    }

    if (!response.ok) {
        const serverMessage = await readErrorMessage(response);
        const error = new Error(serverMessage ?? `Erro ${response.status}`);
        error.status = response.status;
        error.serverMessage = serverMessage;
        throw error;
    }

    return response;
}

export async function apiFetch(url, options = {}) {
    const response = await request(url, options);

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// For binary responses (PDF reports, uploaded files).
export async function apiFetchFile(url, options = {}) {
    const response = await request(url, options);
    return response.blob();
}

export function toJson(body) {
    return JSON.stringify(body);
}

// Builds "?a=1&b=2&b=3" skipping empty values; arrays become repeated parameters.
export function buildQuery(params) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;

        if (Array.isArray(value)) {
            value.forEach((item) => query.append(key, item));
        } else {
            query.append(key, value);
        }
    });

    const text = query.toString();
    return text ? `?${text}` : "";
}

async function readErrorMessage(response) {
    try {
        const body = await response.json();
        return typeof body?.message === "string" ? body.message : null;
    } catch {
        return null;
    }
}

export function normalizePage(page) {
    return {
        content: page.content,
        number: page.page.number,
        totalPages: page.page.totalPages,
        totalElements: page.page.totalElements,
    };
}
