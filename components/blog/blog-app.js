import "./login/login.js";
import "./upload/upload.js";
import "./navigation-bar-blog/navigation-bar-blog.js";

import "./content/blog-index/blog-index.js";
import "./content/blog-display/blog-display.js"

import { auth } from '../UI/auth-status/auth.js'

export class BlogApp extends HTMLElement {
    initialContent = null
    currentView = null

    connectedCallback() {
        this.initialContent = this.innerHTML;

        this.updateView();

        window.addEventListener("auth-changed", () => this.updateView());
    }

    updateView() {

        const params = new URLSearchParams(window.location.search);

        const forceLogin = params.get("login") === "true";
        const forceUpload = params.get("upload") === "true";
        const postId = params.get("postId");
        const editId = params.get("edit");

        let view;

        if (editId && auth.authenticated) {
            view = `edit:${editId}`;
        } else if (forceUpload && auth.authenticated) {
            view = "upload";
        } else if (forceLogin && !auth.authenticated) {
            view = "login";
        } else if (postId) {
            view = `post:${postId}`;
        } else {
            view = "blog";
        }

        // The session check finishes in the background and fires "auth-changed" even when nothing
        // visible changes: do not tear down (and re-fetch) a view that is already correct.
        if (view === this.currentView) return;
        this.currentView = view;

        if (view.startsWith("edit:")) this.showUpload(editId);
        else if (view === "upload") this.showUpload();
        else if (view === "login") this.showLogin();
        else if (view === "blog") this.showBlog();
        else this.showPost(postId);
    }

    showUpload(editId = null) {
        this.innerHTML = `
            ${this.initialContent}
            <navigation-bar-blog></navigation-bar-blog>
            <div class="blog"></div>
        `;

        const upload = document.createElement("upload-component");
        if (editId) upload.setAttribute("postId", editId);
        this.querySelector(".blog").append(upload);
    }

    showLogin() {
        this.innerHTML = `
            ${this.initialContent}
            <navigation-bar-blog></navigation-bar-blog>
            <div class="blog">
                <login-component></login-component>
            </div>
        `;
    }


    showPost(postId) {
        const post = document.createElement("blog-display");
        post.setAttribute("postId", postId);

        this.innerHTML = `
            ${this.initialContent}
            <navigation-bar-blog></navigation-bar-blog>
            <div class="blog"></div>
        `;

        this.querySelector(".blog").append(post);
    }

    showBlog() {
        this.innerHTML = `
            ${this.initialContent}
            <navigation-bar-blog></navigation-bar-blog>
            <div class="blog">
                <blog-index></blog-index>
            </div>
        `;
    }
}


customElements.define(
    "blog-app",
    BlogApp
);
