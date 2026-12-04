// Shared helpers for Cloudflare Pages Functions under /functions/api/*.js
// Uses the Workers runtime's Web Crypto API (no Node 'crypto' module available).

// Generate a random hex string of the given byte length.
export function randomHex(byteLength) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

// SHA-256(password + salt), hex-encoded.
export async function hashPassword(password, salt) {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password}${salt}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Create a new opaque session token for a user, stored in D1 with an expiry.
// Default TTL: 7 days.
export async function createSession(db, userId, ttlSeconds = 7 * 24 * 60 * 60) {
  const token = randomHex(32);
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  await db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
  ).bind(token, userId, expiresAt).run();
  return token;
}

// Look up a session token and return the associated, non-expired user row
// (password fields stripped). Returns null if missing/expired/disabled.
export async function getUserBySessionToken(db, token) {
  if (!token) return null;

  const session = await db.prepare(
    'SELECT * FROM sessions WHERE token = ?'
  ).bind(token).first();

  if (!session) return null;

  if (new Date(session.expires_at).getTime() < Date.now()) {
    // expired: clean up lazily
    await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    return null;
  }

  const user = await db.prepare(
    'SELECT id, username, name, roles, status, created_at FROM users WHERE id = ?'
  ).bind(session.user_id).first();

  if (!user || user.status !== 1) return null;

  return user;
}

// Resolve the current operator from the 'X-Token' header that
// src/utils/request.js attaches to every authenticated request.
// Returns the user row (see getUserBySessionToken) or null if
// missing/invalid/expired/disabled.
export async function getCurrentUser(context) {
  const token = context.request.headers.get('X-Token');
  return getUserBySessionToken(context.env.DB, token);
}

// True if the resolved user (see getCurrentUser) has the 'admin' role.
// roles is stored as a comma-separated string, e.g. 'admin,editor'.
export function isAdmin(user) {
  if (!user || !user.roles) return false;
  return user.roles.split(',').map(r => r.trim()).includes('admin');
}
