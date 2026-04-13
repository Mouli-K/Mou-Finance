export const schemaStatements = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_profile (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  default_currency TEXT NOT NULL DEFAULT 'INR',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  institution TEXT NOT NULL,
  balance_minor INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS category_aliases (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  alias TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  direction TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS credit_cards (
  id TEXT PRIMARY KEY,
  issuer TEXT NOT NULL,
  nickname TEXT NOT NULL,
  last_four TEXT NOT NULL,
  limit_minor INTEGER NOT NULL DEFAULT 0,
  balance_minor INTEGER NOT NULL DEFAULT 0,
  apr REAL NOT NULL DEFAULT 0,
  minimum_due_minor INTEGER NOT NULL DEFAULT 0,
  due_day INTEGER NOT NULL,
  status TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS debts (
  id TEXT PRIMARY KEY,
  counterparty TEXT NOT NULL,
  debt_type TEXT NOT NULL,
  payment_frequency TEXT NOT NULL DEFAULT 'monthly',
  amount_minor INTEGER NOT NULL,
  outstanding_minor INTEGER NOT NULL,
  next_due_on TEXT NOT NULL,
  status TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_account_date
ON transactions(account_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_category_date
ON transactions(category_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at
ON transactions(occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_credit_cards_status_due_day
ON credit_cards(status, due_day);

CREATE INDEX IF NOT EXISTS idx_debts_date_status
ON debts(next_due_on, status);

CREATE INDEX IF NOT EXISTS idx_accounts_status
ON accounts(status);

INSERT OR IGNORE INTO app_meta(key, value) VALUES ('schema_version', '1');
`;
