import { auth } from "../../UI/auth-status/auth.js"

export class LoginComponent extends HTMLElement {

    async connectedCallback() {
        const css = await fetch("./components/blog/login/login.css")
            .then(r => r.text());

        this.render(css);

        this.querySelector("form")
            .addEventListener("submit", this.login.bind(this));
    }

    async login(event) {
        event.preventDefault();

        const username = this.querySelector("#username").value;
        const password = this.querySelector("#password").value;

        const submit = this.querySelector("button[type=submit]");
        submit.disabled = true;

        try {
            const response = await auth.fetch("/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error);
            }

            // Fires "auth-changed"; the blog app then leaves the login view.
            window.history.replaceState(null, "", "/blog.html");
            auth.setSession(data.user);
        } catch (error) {
            const errorContainer = this.querySelector("#error-message");
            errorContainer.style.display = "flex";
            errorContainer.textContent = `Login failed: ${error.message}`;
        } finally {
            submit.disabled = false;
        }
    }

    render(css) {
        this.innerHTML = `
            <style>${css}</style>

            <div class="login__container">
                <h1>Welcome, admin!</h1>
                <form>
                    <input 
                        id="username"
                        type="text"
                        placeholder="Username"
                        autocomplete="username"
                        required
                    />

                    <input 
                        id="password"
                        type="password"
                        placeholder="Password"
                        autocomplete="current-password"
                        required
                    />

                    <button type="submit">
                        Login
                    </button>
                    
                    <p id="error-message">Login failed</p>
                </form>
            </div>
        `;
    }
}

customElements.define(
    "login-component",
    LoginComponent
);