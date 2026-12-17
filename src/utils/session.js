const STORAGE_KEY = "safraforge.session";

// The session keeps the JWT and the logged-in user (with the modules they can access).
export function saveSession({ token, user }) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
}

export function updateSessionUser(user) {
    const session = getSession();
    if (session) saveSession({ ...session, user });
}

export function getSession() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
}

export function getToken() {
    return getSession()?.token ?? null;
}

export function getSessionUser() {
    return getSession()?.user ?? null;
}

export function isAdmin() {
    return Boolean(getSessionUser()?.admin);
}

export function hasModule(module) {
    return Boolean(getSessionUser()?.modules?.includes(module));
}

export function isAuthenticated() {
    const token = getToken();
    return Boolean(token) && !isTokenExpired(token);
}

export function logout() {
    localStorage.removeItem(STORAGE_KEY);
}

function isTokenExpired(token) {
    try {
        const payload = JSON.parse(decodeBase64Url(token.split(".")[1]));
        return Date.now() >= payload.exp * 1000;
    } catch {
        return true;
    }
}

function decodeBase64Url(base64Url) {
    let base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");

    while (base64.length % 4 !== 0) {
        base64 += "=";
    }

    return atob(base64);
}
