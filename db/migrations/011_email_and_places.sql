-- Вход по почте и письма: адрес, подтверждение, одноразовые ссылки (подтвердить почту, сбросить пароль).
-- Место: регион → район уже задаётся кодом района; добавляем джамоат/кишлак текстом.

ALTER TABLE users
  ADD COLUMN email text CHECK (email IS NULL OR (email = lower(email) AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 254)),
  ADD COLUMN email_verified_at timestamptz,
  ADD COLUMN locality text NOT NULL DEFAULT '' CHECK (length(locality) <= 100),
  -- Язык писем: письмо владельцу техники приходит на его языке, а не на языке арендатора
  ADD COLUMN lang text NOT NULL DEFAULT 'tj' CHECK (lang IN ('tj', 'ru', 'en'));

-- Почта хранится в нижнем регистре; у старых пользователей её может не быть
CREATE UNIQUE INDEX users_email_key ON users (email) WHERE email IS NOT NULL;

ALTER TABLE equipment
  ADD COLUMN locality text NOT NULL DEFAULT '' CHECK (length(locality) <= 100);

-- В таблице только SHA-256 от токена: утечка базы не даёт рабочих ссылок
CREATE TABLE email_tokens (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose     text NOT NULL CHECK (purpose IN ('verify', 'reset')),
  token_hash  text NOT NULL UNIQUE,
  email       text NOT NULL,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX email_tokens_user_idx ON email_tokens (user_id, purpose);
