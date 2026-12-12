ALTER TABLE sk_app.users DROP CONSTRAINT IF EXISTS users_role_check,
  ADD CONSTRAINT users_role_check CHECK (role IN ('super_admin','sk_official','youth','coordinator'));
