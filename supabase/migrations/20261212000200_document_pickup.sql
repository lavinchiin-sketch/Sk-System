-- Philippine local wall time, YYYY-MM-DDTHH:MM, matching datetime-local inputs.
ALTER TABLE sk_app.document_request
  ADD COLUMN IF NOT EXISTS pickup_at VARCHAR(16),
  ADD COLUMN IF NOT EXISTS pickup_location VARCHAR(160);
