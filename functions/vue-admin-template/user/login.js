// Cloudflare Pages Function: POST /vue-admin-template/user/login
// Same handler as /api/login - this file exists only so the frontend's
// mock-shaped request path (kept in src/api/user.js for dev-mock
// compatibility) is served directly by a Pages Function in production,
// with NO _redirects rewrite involved. A _redirects 200 rewrite was tried
// here first and returned 405 on this POST request - rewrites proved
// unreliable for non-GET calls, so this path is now a real Function route
// instead of relying on _redirects to forward it.
export { onRequestPost } from '../../api/login.js';
