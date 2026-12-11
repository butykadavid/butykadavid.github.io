import { backendBaseUrl } from "../../appsettings.js";

// Blog data comes from two places:
//  1. the static files published by GitHub Pages: fast (CDN), but stale for a minute or two
//     after every publish/delete while Pages rebuilds;
//  2. the backend, which reads the repository directly: always current, but slower.
// Pages render from (1) immediately and switch to (2) as soon as it arrives.

const FRESH_TIMEOUT_MS = 6000;
const STATIC_BASE = "./";

let staticPromise = null;
let freshPromise = null;

export function getStaticPosts() {
    staticPromise ??= fetch("./data/blog/posts.json", { cache: "no-cache" })
        .then(res => res.ok ? res.json() : [])
        .catch(() => []);

    return staticPromise;
}

// Resolves to { posts, assetBase } or null if the backend is unreachable.
export function getFreshPosts() {
    freshPromise ??= (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FRESH_TIMEOUT_MS);

        try {
            const res = await fetch(`${backendBaseUrl}/blog/posts`, {
                cache: "no-cache",
                signal: controller.signal
            });

            return res.ok ? await res.json() : null;
        } catch {
            return null;
        } finally {
            clearTimeout(timer);
        }
    })();

    return freshPromise;
}

// Call after publish/delete so the next page load asks the backend again.
export function invalidateBlogData() {
    staticPromise = null;
    freshPromise = null;
}

export const visiblePosts = posts =>
    posts
        .filter(post => post.published !== false)
        .sort((a, b) => b.timestamp - a.timestamp);

// Files of posts that GitHub Pages does not serve yet (new posts, or posts edited since the last
// Pages build) are read from the repository directly.
export function assetBaseFor(postId, staticPosts, fresh) {
    if (!fresh) return STATIC_BASE;

    const inStatic = staticPosts.find(p => p.id === postId);
    const current = fresh.posts.find(p => p.id === postId);

    const sameVersion = inStatic && (inStatic.updatedAt ?? 0) === (current?.updatedAt ?? 0);
    return sameVersion ? STATIC_BASE : fresh.assetBase;
}

export function coverUrl(post, base) {
    if (!post.cover) return "";

    // updatedAt in the query keeps browsers/CDNs from serving the previous cover of an edited post.
    const version = post.updatedAt ? `?v=${post.updatedAt}` : "";
    return `${base}data/blog/posts/${post.id}/${post.cover}${version}`;
}

// Latest markdown straight from the repository (via the backend). Resolves to null on failure.
export async function getFreshContent(postId) {
    try {
        const res = await fetch(`${backendBaseUrl}/blog/posts/${encodeURIComponent(postId)}/content`, {
            cache: "no-cache"
        });

        return res.ok ? (await res.json()).content : null;
    } catch {
        return null;
    }
}

export function postTimestampToDate(timestamp) {
    const value = Number(timestamp);
    // Older entries may hold seconds, newer ones milliseconds.
    return new Date(value < 1e12 ? value * 1000 : value);
}

export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[ch]);
}

const cssCache = new Map();

// Components are created many times per page (one card per post): fetch their stylesheet once.
export function loadCss(url) {
    if (!cssCache.has(url)) {
        cssCache.set(url, fetch(url).then(r => r.text()));
    }

    return cssCache.get(url);
}
