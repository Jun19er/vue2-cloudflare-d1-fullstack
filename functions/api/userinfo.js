// Cloudflare Pages Function: GET /api/userinfo?token=...
// Mirrors the mock '/vue-admin-template/user/info' contract: { name, avatar, roles }.

import { getUserBySessionToken } from '../_lib/auth.js';

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const token = url.searchParams.get('token');

    const user = await getUserBySessionToken(context.env.DB, token);

    if (!user) {
      return Response.json({ code: 50008, message: 'Login failed, unable to get user details.' }, { status: 401 });
    }

    return Response.json({
      code: 20000,
      data: {
        name: user.name || user.username,
        avatar: 'https://wpimg.wallstcn.com/f778738c-e4f8-4870-b634-56703b4acafe.gif',
        roles: (user.roles || 'editor').split(',').map(r => r.trim()).filter(Boolean)
      }
    });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
