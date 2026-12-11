import { escapeHtml, loadCss, postTimestampToDate } from "../../blog-data.js";

export class BlogCard extends HTMLElement {

    async connectedCallback() {
        const css = await loadCss("./components/blog/content/blog-card/blog-card.css");

        const id = this.getAttribute("id");
        const title = this.getAttribute("title");
        const description = this.getAttribute("description");
        const timestamp = this.getAttribute("timestamp");
        const category = this.getAttribute("category");
        const tags = (this.getAttribute("tags") ?? "").split(";").filter(Boolean);
        const size = this.getAttribute("size");
        const coverSrc = this.getAttribute("cover-src") || null;

        const date = postTimestampToDate(timestamp).toDateString();

        this.render(css, { title, description, date, category, tags, coverSrc, size });

        this.classList.add("blog-card");
        if (size) this.classList.add(size);

        const article = this.querySelector(".blog__article__card")
        article.addEventListener("click", () => {
            window.location.href = `/blog.html?postId=${encodeURIComponent(id)}`
        })
    }

    render(css, post) {
        this.innerHTML = `
            <style>
                ${css}
            </style>

            <article class="blog__article__card">
                <div class="blog__article__container">
                    ${post.coverSrc ? `<img src="${escapeHtml(post.coverSrc)}" alt="${escapeHtml(post.title)}" loading="lazy">` : ``}
                    <div class="blog-card__content">
                        <span class="tag">${escapeHtml(post.category)}</span>
                        <h2>${escapeHtml(post.title)}</h2>
                        <p>${escapeHtml(post.description)}</p>
                        <time>${escapeHtml(post.date)}</time>
                    </div>
                </div>
            </article>
        `;
    }
}

customElements.define(
    "blog-card",
    BlogCard
);
