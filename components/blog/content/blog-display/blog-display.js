import { marked } from "https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js";
import "../../../UI/text-label/text-label.js"
import { auth } from "../../../UI/auth-status/auth.js";
import {
    getStaticPosts,
    getFreshPosts,
    getFreshContent,
    invalidateBlogData,
    assetBaseFor,
    coverUrl,
    escapeHtml,
    loadCss
} from "../../blog-data.js";

export class BlogDisplay extends HTMLElement {

    async connectedCallback() {
        this.css = await loadCss("./components/blog/content/blog-display/blog-display.css");
        const postId = this.getAttribute("postId");

        // Normally the static files are enough. A post that was published or edited a moment ago
        // may not be on GitHub Pages yet; then it is read straight from the repository.
        const staticPosts = await getStaticPosts();
        let fresh = null;
        let metadata = staticPosts.find(p => p.id == postId);

        if (!metadata) {
            fresh = await getFreshPosts();
            metadata = fresh?.posts.find(p => p.id == postId);
        }

        if (!metadata) {
            this.renderNotFound();
            return;
        }

        const base = assetBaseFor(postId, staticPosts, fresh);
        const markdown = await fetch(`${base}data/blog/posts/${encodeURIComponent(postId)}/post.md`)
            .then(res => res.ok ? res.text() : null)
            .catch(() => null);

        if (markdown === null) {
            this.renderNotFound();
            return;
        }

        this.show(metadata, markdown, base);

        this.onAuthChanged = () => this.updateAdminActions();
        window.addEventListener("auth-changed", this.onAuthChanged);

        // The page came from the static copy: check in the background whether the post was edited
        // or removed since the last GitHub Pages build.
        if (!fresh) this.refreshFromBackend(postId, metadata, staticPosts);
    }

    disconnectedCallback() {
        window.removeEventListener("auth-changed", this.onAuthChanged);
    }

    async refreshFromBackend(postId, shownMetadata, staticPosts) {
        const fresh = await getFreshPosts();
        if (!fresh || !this.isConnected) return;

        const current = fresh.posts.find(p => p.id == postId);

        if (!current) {
            this.renderNotFound();
            return;
        }

        if ((current.updatedAt ?? 0) === (shownMetadata.updatedAt ?? 0)) return;

        const markdown = await getFreshContent(postId);
        if (markdown === null || !this.isConnected) return;

        this.show(current, markdown, assetBaseFor(postId, staticPosts, fresh));
    }

    show(metadata, markdown, base) {
        this.render(metadata.category, coverUrl(metadata, base));
        this.querySelector("#post__container").innerHTML = marked.parse(markdown);
        this.updateAdminActions();
    }

    renderNotFound() {
        this.innerHTML = `<style>${this.css}</style><center><h1>Post not found</h1><a class="post_action close_post" href="/blog.html">BACK</a></center>`;
    }

    // The session check finishes in the background, so the admin buttons appear (or go away)
    // whenever the auth state changes instead of being decided once at render time.
    updateAdminActions() {
        const container = this.querySelector("#admin_actions");
        if (!container) return;

        if (!auth.authenticated) {
            container.innerHTML = "";
            return;
        }

        const postId = this.getAttribute("postId");

        container.innerHTML = `
            <a class="post_action update_post" id="update_post" role="button"
               href="blog.html?edit=${encodeURIComponent(postId)}">UPD</a>
            <a class="post_action delete_post" id="delete_post" role="button">DEL</a>`;

        container.querySelector("#delete_post").addEventListener("click", () => this.deletePost());
    }

    async deletePost() {
        if (!confirm("Delete this post permanently?")) return;

        const postId = this.getAttribute("postId");

        try {
            const response = await auth.fetch("/blog/delete", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ postId })
            })

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error)
            }

            invalidateBlogData();
            window.location.replace("/blog.html")
        } catch (error) {
            alert(`Could not delete the post: ${error.message}`)
        }
    }

    render(category, postCoverPath) {
        this.innerHTML = `
            <style>
                ${this.css}
            </style>

            <div class="post_action_container">
                <div id="admin_actions" style="display: contents"></div>
                <a class="post_action close_post" href="/blog.html">BACK</a>
            </div>

            <text-label text="${escapeHtml(category)}"></text-label>
            <section>
                <div id="post__container"></div>
            </section>
            ${postCoverPath ? `
            <section class="image__section">
                <img src="${escapeHtml(postCoverPath)}">
            </section>` : ""}
        `;
    }
}

customElements.define(
    "blog-display",
    BlogDisplay
);
