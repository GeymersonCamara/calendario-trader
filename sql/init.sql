CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  display_name text,
  password_hash text NOT NULL,
  initial_balance numeric(14, 2),
  weekly_goal numeric(14, 2) NOT NULL DEFAULT 650.00,
  monthly_goal numeric(14, 2) NOT NULL DEFAULT 2600.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  date date NOT NULL,
  amount numeric(14, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT entries_user_date_unique UNIQUE (user_id, date)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS weekly_goal numeric(14, 2) NOT NULL DEFAULT 650.00;
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_goal numeric(14, 2) NOT NULL DEFAULT 2600.00;

CREATE TABLE IF NOT EXISTS partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  user_id uuid REFERENCES users (id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  invested_amount numeric(14, 2) NOT NULL,
  joined_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT partners_operator_email_unique UNIQUE (operator_id, email)
);

CREATE TABLE IF NOT EXISTS month_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  month text NOT NULL,
  amount numeric(14, 2) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT month_goals_user_month_unique UNIQUE (user_id, month)
);
