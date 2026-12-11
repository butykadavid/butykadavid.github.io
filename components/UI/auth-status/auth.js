import { backendBaseUrl } from "../../../appsettings.js";

const STATUS_TIMEOUT_MS = 8000;

// Session state shared by all components. The credential is an httpOnly cookie set by the backend,
// which JavaScript never sees.
export const auth = {
    authenticated: false,
    user: null,

    setSession(user) {
        this.authenticated = true;
        this.user = user;
        this.notify();
    },

    clearSession() {
        const changed = this.authenticated;

        this.authenticated = false;
        this.user = null;

        if (changed) this.notify();
    },

    notify() {
        window.dispatchEvent(new Event("auth-changed"));
    },

    // fetch() against the backend: sends the cookie, and resets the local session when the backend
    // says it is no longer valid.
    async fetch(path, options = {}) {
        const response = await fetch(`${backendBaseUrl}${path}`, {
            ...options,
            credentials: "include"
        });

        if (response.status === 401 && path !== "/auth/login") this.clearSession();

        return response;
    },

    // Never blocks page rendering: callers should not await this before showing the page.
    // The backend may be cold-starting, so a timeout keeps a hung request from lingering.
    async init() {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);

        try {
            const response = await this.fetch("/auth/status", { signal: controller.signal });

            if (!response.ok) throw new Error();

            const data = await response.json();
            this.setSession(data.user);
        } catch {
            // Offline/timeout must not log the admin out; only a 401 does (handled in fetch()).
        } finally {
            clearTimeout(timer);
        }
    },

    async logout() {
        try {
            await this.fetch("/auth/logout", { method: "POST" });
        } finally {
            this.clearSession();
        }
    }
};
