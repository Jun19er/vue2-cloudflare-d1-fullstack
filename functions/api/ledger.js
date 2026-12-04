// Cloudflare Pages Function: /api/ledger
// Bound D1 database: context.env.DB (Database Name: ledger-db)

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');

    if (id) {
      const row = await context.env.DB.prepare(
        `SELECT l.*, a.remark AS aws_account_remark, a.email AS aws_account_email
         FROM ledger l
         LEFT JOIN aws_accounts a ON a.id = l.aws_account_id
         WHERE l.id = ?`
      ).bind(id).first();
      return Response.json({ code: 20000, data: row });
    }

    const type = url.searchParams.get('type');
    const title = url.searchParams.get('title');
    const startDate = url.searchParams.get('start_date'); // created_at >= start_date (YYYY-MM-DD)
    const endDate = url.searchParams.get('end_date'); // created_at <= end_date (YYYY-MM-DD, inclusive of the whole day)
    const page = Math.max(Number(url.searchParams.get('page')) || 1, 1);
    const limit = Math.max(Number(url.searchParams.get('limit')) || 10, 1);
    const offset = (page - 1) * limit;

    const conditions = [];
    const binds = [];

    if (type) {
      conditions.push('l.type = ?');
      binds.push(type);
    }
    if (title) {
      conditions.push('l.title LIKE ?');
      binds.push(`%${title}%`);
    }
    if (startDate) {
      conditions.push('l.created_at >= ?');
      binds.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      conditions.push('l.created_at <= ?');
      binds.push(`${endDate} 23:59:59`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = await context.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM ledger l ${whereClause}`
    ).bind(...binds).first();

    const { results } = await context.env.DB.prepare(
      `SELECT l.*, a.remark AS aws_account_remark, a.email AS aws_account_email
       FROM ledger l
       LEFT JOIN aws_accounts a ON a.id = l.aws_account_id
       ${whereClause}
       ORDER BY l.id DESC LIMIT ? OFFSET ?`
    ).bind(...binds, limit, offset).all();

    return Response.json({
      code: 20000,
      data: {
        items: results,
        total: countRow ? countRow.total : 0
      }
    });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();

    if (!body.title) {
      return Response.json({ code: 50000, message: 'title is required' }, { status: 400 });
    }
    if (!body.aws_account_id) {
      return Response.json({ code: 50000, message: 'aws_account_id is required' }, { status: 400 });
    }

    const info = await context.env.DB.prepare(
      'INSERT INTO ledger (title, amount, type, remark, aws_account_id) VALUES (?, ?, ?, ?, ?)'
    ).bind(
      body.title,
      Number(body.amount) || 0,
      body.type || 'expense',
      body.remark || '',
      body.aws_account_id
    ).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  try {
    const body = await context.request.json();

    if (!body.id || !body.title) {
      return Response.json({ code: 50000, message: 'id and title are required' }, { status: 400 });
    }
    if (!body.aws_account_id) {
      return Response.json({ code: 50000, message: 'aws_account_id is required' }, { status: 400 });
    }

    const info = await context.env.DB.prepare(
      'UPDATE ledger SET title = ?, amount = ?, type = ?, remark = ?, aws_account_id = ? WHERE id = ?'
    ).bind(
      body.title,
      Number(body.amount) || 0,
      body.type || 'expense',
      body.remark || '',
      body.aws_account_id,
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
      'DELETE FROM ledger WHERE id = ?'
    ).bind(id).run();

    return Response.json({ code: 20000, data: info });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
