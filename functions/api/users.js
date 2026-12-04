// Cloudflare Pages Function: /api/users
// Account management: list/create/update/delete, incl. disable via status flag.
// Never returns password_hash or salt. Every operation requires the caller
// to be an authenticated admin - this is the real security boundary; the
// frontend only hides the menu/UI for non-admins as a convenience.

import { hashPassword, randomHex, getCurrentUser, isAdmin } from '../_lib/auth.js';

const SAFE_COLUMNS = 'id, username, name, roles, status, created_at';

async function requireAdmin(context) {
  const currentUser = await getCurrentUser(context);
  if (!currentUser) {
    return Response.json({ code: 50008, message: 'Login required.' }, { status: 401 });
  }
  if (!isAdmin(currentUser)) {
    return Response.json({ code: 40300, message: 'Admin privileges required.' }, { status: 403 });
  }
  return null; // null = authorized, proceed
}

export async function onRequestGet(context) {
  try {
    const denied = await requireAdmin(context);
    if (denied) return denied;

    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');

    if (id) {
      const row = await context.env.DB.prepare(
        `SELECT ${SAFE_COLUMNS} FROM users WHERE id = ?`
      ).bind(id).first();
      return Response.json({ code: 20000, data: row });
    }

    const username = url.searchParams.get('username');
    const status = url.searchParams.get('status');
    const page = Math.max(Number(url.searchParams.get('page')) || 1, 1);
    const limit = Math.max(Number(url.searchParams.get('limit')) || 10, 1);
    const offset = (page - 1) * limit;

    const conditions = [];
    const binds = [];

    if (username) {
      conditions.push('username LIKE ?');
      binds.push(`%${username}%`);
    }
    if (status !== null && status !== '') {
      conditions.push('status = ?');
      binds.push(Number(status));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = await context.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM users ${whereClause}`
    ).bind(...binds).first();

    const { results } = await context.env.DB.prepare(
      `SELECT ${SAFE_COLUMNS} FROM users ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`
    ).bind(...binds, limit, offset).all();

    return Response.json({
      code: 20000,
      data: { items: results, total: countRow ? countRow.total : 0 }
    });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestPost(context) {
  try {
    const denied = await requireAdmin(context);
    if (denied) return denied;

    const body = await context.request.json();
    const username = (body.username || '').trim();
    const password=[REDACTED_PASSWORD] || '';

    if (!username || !password) {
      return Response.json({ code: 50000, message: 'username and password are required' }, { status: 400 });
    }

    const existing = await context.env.DB.prepare(
      'SELECT id FROM users WHERE username = ?'
    ).bind(username).first();

    if (existing) {
      return Response.json({ code: 50000, message: 'username already exists' }, { status: 409 });
    }

    const salt = randomHex(16);
    const passwordHash = await hashPassword(password, salt);

    const info = await context.env.DB.prepare(
      'INSERT INTO users (username, password_hash, salt, name, roles, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(
      username,
      passwordHash,
      salt,
      body.name || username,
      body.roles || 'editor',
      body.status === 0 ? 0 : 1
    ).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  try {
    const denied = await requireAdmin(context);
    if (denied) return denied;

    const body = await context.request.json();

    if (!body.id) {
      return Response.json({ code: 50000, message: 'id is required' }, { status: 400 });
    }

    const existing = await context.env.DB.prepare(
      'SELECT * FROM users WHERE id = ?'
    ).bind(body.id).first();

    if (!existing) {
      return Response.json({ code: 50000, message: 'user not found' }, { status: 404 });
    }

    // Partial update: only re-hash the password when a new one was provided.
    let passwordHash = existing.password_hash;
    let salt = existing.salt;
    if (body.password) {
      salt = randomHex(16);
      passwordHash = await hashPassword(body.password, salt);
    }

    const name = body.name !== undefined ? body.name : existing.name;
    const roles = body.roles !== undefined ? body.roles : existing.roles;
    const status = body.status !== undefined ? Number(body.status) : existing.status;

    const info = await context.env.DB.prepare(
      'UPDATE users SET name = ?, roles = ?, status = ?, password_hash = ?, salt = ? WHERE id = ?'
    ).bind(name, roles, status, passwordHash, salt, body.id).run();

    // Disabling a user invalidates all of their existing sessions immediately.
    if (status === 0) {
      await context.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(body.id).run();
    }

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestDelete(context) {
  try {
    const denied = await requireAdmin(context);
    if (denied) return denied;

    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return Response.json({ code: 50000, message: 'id is required' }, { status: 400 });
    }

    await context.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
    const info = await context.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
