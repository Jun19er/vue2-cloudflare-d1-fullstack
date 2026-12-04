-- D1 database schema for ledger-db
-- Idempotent: safe to run multiple times.

CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'expense', -- 'expense' | 'income'
  remark TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ledger_created_at ON ledger (created_at);
CREATE INDEX IF NOT EXISTS idx_ledger_type ON ledger (type);
