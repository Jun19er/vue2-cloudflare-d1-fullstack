// Cloudflare Pages Function: GET /vue-admin-template/user/info?token=...
// Same handler as /api/userinfo - see login.js in this folder for why this
// mirrors the mock-shaped path directly instead of going through _redirects.
export { onRequestGet } from '../../api/userinfo.js';
