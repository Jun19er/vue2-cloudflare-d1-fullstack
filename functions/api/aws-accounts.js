// Cloudflare Pages Function: /api/aws-accounts
// AWS account inventory: email + apply_time (required), remark (optional),
// sold flag (default not sold), created_by/created_at are always server-assigned.

import { getCurrentUser } from '../_lib/auth.js';

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');

    if (id) {
      const row = await context.env.DB.prepare(
        'SELECT * FROM aws_accounts WHERE id = ?'
      ).bind(id).first();
      return Response.json({ code: 20000, data: row });
    }

    const remark = url.searchParams.get('remark');
    const email = url.searchParams.get('email');
    const q = url.searchParams.get('q'); // free-text search: matches remark OR email
    const sold = url.searchParams.get('sold');
    const startDate = url.searchParams.get('start_date'); // created_at >= start_date (YYYY-MM-DD)
    const endDate = url.searchParams.get('end_date'); // created_at <= end_date (YYYY-MM-DD, inclusive of the whole day)
    const page = Math.max(Number(url.searchParams.get('page')) || 1, 1);
    const limit = Math.max(Number(url.searchParams.get('limit')) || 10, 1);
    const offset = (page - 1) * limit;

    const conditions = [];
    const binds = [];

    if (remark) {
      conditions.push('remark LIKE ?');
      binds.push(`%${remark}%`);
    }
    if (email) {
      conditions.push('email LIKE ?');
      binds.push(`%${email}%`);
    }
    if (q) {
      conditions.push('(remark LIKE ? OR email LIKE ?)');
      binds.push(`%${q}%`, `%${q}%`);
    }
    if (sold !== null && sold !== '') {
      conditions.push('sold = ?');
      binds.push(Number(sold));
    }
    if (startDate) {
      conditions.push('created_at >= ?');
      binds.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      conditions.push('created_at <= ?');
      binds.push(`${endDate} 23:59:59`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = await context.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM aws_accounts ${whereClause}`
    ).bind(...binds).first();

    const { results } = await context.env.DB.prepare(
      `SELECT * FROM aws_accounts ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`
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
    const body = await context.request.json();

    if (!body.email) {
      return Response.json({ code: 50000, message: 'email is required' }, { status: 400 });
    }
    if (!body.apply_time) {
      return Response.json({ code: 50000, message: 'apply_time is required' }, { status: 400 });
    }

    // created_by is always server-derived from the session, never trusted
    // from the request body - this keeps the audit trail honest.
    const currentUser = await getCurrentUser(context);
    if (!currentUser) {
      return Response.json({ code: 50008, message: 'Login required.' }, { status: 401 });
    }

    const info = await context.env.DB.prepare(
      'INSERT INTO aws_accounts (remark, email, apply_time, sold, created_by) VALUES (?, ?, ?, ?, ?)'
    ).bind(
      body.remark || '',
      body.email,
      body.apply_time,
      body.sold === 1 ? 1 : 0,
      currentUser.name || currentUser.username
    ).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  try {
    const body = await context.request.json();

    if (!body.id) {
      return Response.json({ code: 50000, message: 'id is required' }, { status: 400 });
    }
    if (!body.email) {
      return Response.json({ code: 50000, message: 'email is required' }, { status: 400 });
    }
    if (!body.apply_time) {
      return Response.json({ code: 50000, message: 'apply_time is required' }, { status: 400 });
    }

    // created_by / created_at are immutable once set - updates never touch them.
    const info = await context.env.DB.prepare(
      'UPDATE aws_accounts SET remark = ?, email = ?, apply_time = ?, sold = ? WHERE id = ?'
    ).bind(
      body.remark || '',
      body.email,
      body.apply_time,
      body.sold === 1 ? 1 : 0,
      body.id
    ).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestDelete(context) {
  try {
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return Response.json({ code: 50000, message: 'id is required' }, { status: 400 });
    }

    const info = await context.env.DB.prepare(
      'DELETE FROM aws_accounts WHERE id = ?'
    ).bind(id).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
