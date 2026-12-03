CREATE TABLE IF NOT EXISTS sk_app.uploaded_file (
  filename text PRIMARY KEY,
  contents bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE sk_app.uploaded_file ENABLE ROW LEVEL SECURITY;
