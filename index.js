import { auth } from "./components/UI/auth-status/auth.js";

// Session check runs in the background: the backend can be slow (cold start, GitHub), and the
// public site must not wait for it. Components react to the "auth-changed" event it fires.
auth.init();

await import("./components/portfolio-app.js");
await import("./components/blog/blog-app.js");
await import("./components/UI/auth-status/auth-status.js");

// page specific .js
await import("./stash/page-stuff/home/home.js");
await import("./stash/page-stuff/about/about.js");
await import("./stash/page-stuff/contact/contact.js");
