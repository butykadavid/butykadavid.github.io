import { auth } from "./auth.js"

export class AuthStatus extends HTMLElement {

    async connectedCallback() {
        this.css = await fetch("./components/UI/auth-status/auth-status.css").then(r => r.text());
        this.render();

        this.onAuthChanged = () => this.render();
        window.addEventListener("auth-changed", this.onAuthChanged);
    }

    disconnectedCallback() {
        window.removeEventListener("auth-changed", this.onAuthChanged);
    }

    async logout() {
        await auth.logout();
    }

    render() {
        if (!auth.authenticated) {
            this.innerHTML = "";
            return;
        }

        this.innerHTML = `
        <style>${this.css}</style>

        <div>
            <span>🟩 Admin mode</span>
            <div class="button__container">
                <a href="blog.html?upload=true" class="ghost__button">New post</a>
                <button id="logout" class="ghost__button">Log out</button>
            </div>
        </div>
        `;

        this.querySelector("#logout").addEventListener("click", () => this.logout());
    }
}


customElements.define(
    "auth-status",
    AuthStatus
);
