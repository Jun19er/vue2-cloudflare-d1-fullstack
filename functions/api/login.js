// Cloudflare Pages Function: POST /api/login
// Real credential (username + password) login, backed by D1 `users` + `sessions`.

import { hashPassword, createSession } from '../_lib/auth.js';

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const username = (body.username || '').trim();
    const password = body.password || '';

    if (!username || !password) {
      return Response.json({ code: 50000, message: 'username and password are required' }, { status: 400 });
    }

    const user = await context.env.DB.prepare(
      'SELECT * FROM users WHERE username = ?'
    ).bind(username).first();

    if (!user) {
      return Response.json({ code: 60204, message: 'Account and password are incorrect.' }, { status: 401 });
    }

    if (user.status !== 1) {
      return Response.json({ code: 60205, message: 'This account has been disabled.' }, { status: 403 });
    }

    const computedHash = await hashPassword(password, user.salt);
    if (computedHash !== user.password_hash) {
      return Response.json({ code: 60204, message: 'Account and password are incorrect.' }, { status: 401 });
    }

    const token = await createSession(context.env.DB, user.id);

    return Response.json({ code: 20000, data: { token } });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
