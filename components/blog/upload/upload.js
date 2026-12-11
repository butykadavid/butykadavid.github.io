import { marked } from "https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js";
import { auth } from "../../UI/auth-status/auth.js";
import {
    getStaticPosts,
    getFreshPosts,
    getFreshContent,
    invalidateBlogData
} from "../blog-data.js";


export class UploadComponent extends HTMLElement {

    async connectedCallback() {
        const css = await fetch(
            "./components/blog/upload/upload.css"
        ).then(r => r.text());

        this.postId = this.getAttribute("postId");

        this.render(css);
        this.bindEvents();

        if (this.postId) await this.loadForEdit();
    }

    // Edit mode: prefill the form with the post's current state. Metadata and markdown are read
    // from the backend (the repository), never from the static copy, which can be a build behind
    // and would make a save overwrite newer edits.
    async loadForEdit() {
        this.querySelector("h1").textContent = "Edit post";

        const publishButton = this.querySelector("#publish");
        publishButton.disabled = true;
        publishButton.textContent = "Loading...";

        const [fresh, content] = await Promise.all([getFreshPosts(), getFreshContent(this.postId)]);
        let metadata = fresh?.posts.find(p => p.id === this.postId);

        // Backend unreachable: fall back to the static copy for reading, but do not allow saving it.
        if (!metadata || content === null) {
            const staticMetadata = (await getStaticPosts()).find(p => p.id === this.postId);
            this.querySelector(".upload__header h1").textContent = staticMetadata
                ? "Could not load the latest version of this post. Try again in a moment."
                : "Post not found";
            return;
        }

        this.querySelector("#title").value = metadata.title;
        this.querySelector("#description").value = metadata.description;
        this.querySelector("#category").value = metadata.category;
        this.querySelector("#tags").value = (metadata.tags ?? []).join(", ");

        const markdown = this.querySelector("#markdown");
        markdown.value = content;
        markdown.dispatchEvent(new Event("input"));

        if (metadata.cover) {
            this.querySelector("#cover-drop strong").textContent = `Current: ${metadata.cover} (click to replace)`;
            this.querySelector("#remove-cover-label").hidden = false;
        }

        publishButton.disabled = false;
        publishButton.textContent = "Save changes";
        this.editing = true;
    }

    render(css) {
        this.innerHTML = `
            <style>${css}</style>

            <div class="upload__container">

                <header class="upload__header">
                    <h1>Create post</h1>
                </header>

                <section class="post__metadata">
                    <label>
                        <span>Title</span>
                        <input
                            id="title"
                            type="text"
                            placeholder="Post title..."
                        >
                    </label>

                    <label>
                        <span>Description</span>
                        <textarea
                            id="description"
                            rows="3"
                            placeholder="Short description..."
                        ></textarea>
                    </label>

                    <div class="metadata__row">
                        <label>
                            <span>Category</span>

                            <select id="category">
                                <option value="development">
                                    Development
                                </option>
                                
                                <option value="engineering">
                                    Engineering
                                </option>

                                <option value="creativity">
                                    Creativity
                                </option>

                                <option value="career">
                                    Career
                                </option>

                                <option value="thoughts">
                                    Thoughts
                                </option>

                                <option value="tutorials">
                                    Tutorials
                                </option>

                                <option value="fun">
                                    Fun
                                </option>
                            </select>
                        </label>

                        <label class="tags__field">
                            <span>Tags</span>

                            <input
                                id="tags"
                                type="text"
                                placeholder="javascript, web-components, css"
                            >
                        </label>
                    </div>

                    <label class="img__upload">
                        <span>Cover image</span>

                        <div
                            id="cover-drop"
                            class="cover__drop"
                        >
                            <input
                                id="cover"
                                type="file"
                                accept="image/*"
                                hidden
                            >

                            <div>
                                <strong>Choose cover image</strong>
                                <small>
                                    PNG, JPG or WebP
                                </small>
                            </div>
                        </div>
                    </label>

                    <label id="remove-cover-label" hidden>
                        <input id="remove-cover" type="checkbox">
                        <span>Remove current cover</span>
                    </label>

                </section>


                <section class="editor">

                    <div class="editor__header">

                        <span>Markdown</span>

                        <div class="editor__actions">
                            <button
                                type="button"
                                data-action="bold"
                            >
                                B
                            </button>

                            <button
                                type="button"
                                data-action="italic"
                            >
                                I
                            </button>

                            <button
                                type="button"
                                data-action="heading"
                            >
                                H
                            </button>

                            <button
                                type="button"
                                data-action="code"
                            >
                                &lt;/&gt;
                            </button>

                        </div>

                    </div>


                    <div class="editor__workspace">

                        <textarea
                            id="markdown"
                            spellcheck="false"
                            placeholder="# Start writing..."
                        ></textarea>


                        <article
                            id="preview"
                            class="markdown__preview"
                        ></article>

                    </div>


                    <footer class="editor__footer">
                        <span id="word-count">
                            0 words
                        </span>

                        <span id="char-count">
                            0 characters
                        </span>
                    </footer>

                </section>

                <button
                        id="publish"
                        class="publish__button"
                    >
                        Publish
                    </button>

            </div>
        `;
    }

    bindEvents() {
        const markdown = this.querySelector("#markdown");
        const preview = this.querySelector("#preview");

        markdown.addEventListener("input", () => {
            preview.innerHTML = marked.parse(markdown.value);
            this.updateStats();
        });

        this.querySelector("#publish").addEventListener("click", () => this.publish());
        this.querySelector("#cover-drop").addEventListener("click", () => this.querySelector("#cover").click());
        this.querySelector("#cover").addEventListener("change", (event) => this.handleCover(event));

        this.querySelectorAll("[data-action]").forEach(button => {
            button.addEventListener("click", () => this.applyMarkdown(button.dataset.action));
        });
    }

    updateStats() {
        const text = this.querySelector("#markdown").value;

        const words = text.trim() ? text.trim().split(/\s+/).length : 0;

        this.querySelector("#word-count").textContent = `${words} words`;

        this.querySelector("#char-count").textContent = `${text.length} characters`;
    }

    handleCover(event) {
        const file = event.target.files[0];

        if (!file) return;

        const drop = this.querySelector("#cover-drop");

        drop.querySelector("strong").textContent = file.name;
    }

    applyMarkdown(action) {
        const editor = this.querySelector("#markdown");

        const start = editor.selectionStart;
        const end = editor.selectionEnd;

        const selected = editor.value.substring(start, end);

        let replacement = selected;

        switch (action) {
            case "bold":
                replacement = `**${selected || "bold text"}**`;
                break;

            case "italic":
                replacement = `*${selected || "italic text"}*`;
                break;

            case "heading":
                replacement = `## ${selected || "Heading"}`;
                break;

            case "code":
                replacement = `\`${selected || "code"}\``;
                break;
        }

        editor.setRangeText(replacement, start, end, "select");

        editor.dispatchEvent(new Event("input"));

        editor.focus();
    }

    async publish() {
        const button = this.querySelector("#publish");
        if (button.disabled) return;

        const formData = new FormData()

        formData.append("title", this.querySelector("#title").value.trim());
        formData.append("description", this.querySelector("#description").value.trim());
        formData.append("category", this.querySelector("#category").value);
        formData.append("tags", JSON.stringify(this.querySelector("#tags").value.split(",").map(tag => tag.trim()).filter(Boolean)));
        const cover = this.querySelector("#cover").files[0];
        if (cover) formData.append("cover", cover);
        formData.append("content", this.querySelector("#markdown").value);

        const editing = Boolean(this.postId);
        if (editing) {
            formData.append("postId", this.postId);
            formData.append("removeCover", String(this.querySelector("#remove-cover").checked));
        }

        // Saving takes a few seconds (GitHub): block double submits and show progress.
        const idleLabel = button.textContent;
        button.disabled = true;
        button.textContent = editing ? "Saving..." : "Publishing...";

        try {
            const res = await auth.fetch(editing ? "/blog/update" : "/blog/publish", {
                method: editing ? "PUT" : "POST",
                body: formData
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(res.status === 401 ? "Your session expired, please log in again." : data.error ?? res.statusText);
            }

            invalidateBlogData();
            window.location.replace(editing ? `/blog.html?postId=${encodeURIComponent(this.postId)}` : "/blog.html")
        } catch (error) {
            alert(`Failed to ${editing ? "save" : "upload"} post: ${error.message}`);
            button.disabled = false;
            button.textContent = idleLabel;
        }
    }
}

customElements.define(
    "upload-component",
    UploadComponent
);