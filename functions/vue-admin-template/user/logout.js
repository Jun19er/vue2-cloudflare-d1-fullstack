// Cloudflare Pages Function: POST /vue-admin-template/user/logout
// Same handler as /api/logout - see login.js in this folder for why this
// mirrors the mock-shaped path directly instead of going through _redirects.
export { onRequestPost } from '../../api/logout.js';
