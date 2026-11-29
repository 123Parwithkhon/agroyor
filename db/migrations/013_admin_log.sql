-- Журнал действий админов: кто, что и над чем сделал (видно на /admin)
CREATE TABLE admin_log (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id   integer NOT NULL REFERENCES users(id),
  action     text NOT NULL CHECK (length(action) <= 40),
  target     text NOT NULL DEFAULT '' CHECK (length(target) <= 200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_log_created_idx ON admin_log (created_at DESC);
