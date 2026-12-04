-- D1 database schema for ledger-db
-- Idempotent: safe to run multiple times.
-- Table order matters here: aws_accounts must exist before ledger, since
-- ledger.aws_account_id references it.

-- AWS account inventory: remark + application time + sold status.
CREATE TABLE IF NOT EXISTS aws_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  remark TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',  -- AWS account login email (required by the API)
  apply_time TEXT NOT NULL,       -- application/created date for the AWS account itself
  sold INTEGER NOT NULL DEFAULT 0, -- 0 = not sold (default), 1 = sold
  created_by TEXT NOT NULL DEFAULT '', -- username of the operator who created this row
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aws_accounts_sold ON aws_accounts (sold);
CREATE INDEX IF NOT EXISTS idx_aws_accounts_created_at ON aws_accounts (created_at);
CREATE INDEX IF NOT EXISTS idx_aws_accounts_email ON aws_accounts (email);

-- Migration note: if aws_accounts already existed without `email`, run once:
--   ALTER TABLE aws_accounts ADD COLUMN email TEXT NOT NULL DEFAULT '';
--   CREATE INDEX IF NOT EXISTS idx_aws_accounts_email ON aws_accounts (email);
-- then backfill real emails for existing rows - the API requires it going forward.

-- Users: account management + credential login.
-- password_hash = SHA-256( password + salt ), hex-encoded. salt is random per user.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  name TEXT DEFAULT '',
  roles TEXT NOT NULL DEFAULT 'editor', -- comma-separated, e.g. 'admin,editor'
  status INTEGER NOT NULL DEFAULT 1,    -- 1 = enabled, 0 = disabled
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_status ON users (status);

-- Login sessions: random opaque token -> user, with expiry.
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);

-- Ledger entries, optionally bound to an AWS account (aws_account_id is
-- nullable: a ledger entry does not have to relate to one).
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'expense', -- 'expense' | 'income'
  remark TEXT DEFAULT '',
  aws_account_id INTEGER DEFAULT NULL REFERENCES aws_accounts(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ledger_created_at ON ledger (created_at);
CREATE INDEX IF NOT EXISTS idx_ledger_type ON ledger (type);
CREATE INDEX IF NOT EXISTS idx_ledger_aws_account_id ON ledger (aws_account_id);

-- Migration note: if ledger already existed without aws_account_id
-- (i.e. this schema.sql ran before this column was added), run once:
--   ALTER TABLE ledger ADD COLUMN aws_account_id INTEGER DEFAULT NULL REFERENCES aws_accounts(id);
--   CREATE INDEX IF NOT EXISTS idx_ledger_aws_account_id ON ledger (aws_account_id);
