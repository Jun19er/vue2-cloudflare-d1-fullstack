// Cloudflare Pages Function: POST /api/logout
// Deletes the session so the token can no longer be used.

export async function onRequestPost(context) {
  try {
    const url = new URL(context.request.url);
    let token = url.searchParams.get('token');

    if (!token) {
      // support a JSON body { token } too, in case the caller sends it that way
      try {
        const body = await context.request.json();
        token = body && body.token;
      } catch (_) {
        // no body / not JSON - ignore
      }
    }

    if (token) {
      await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    }

    return Response.json({ code: 20000, data: 'success' });
  } catch (err) {
    return Response.json({ code: 50000, message: err.message }, { status: 500 });
  }
}
