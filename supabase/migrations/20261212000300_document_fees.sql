-- Portal default for Lucero: free indigency certificates. Other types require confirmation.
CREATE TABLE IF NOT EXISTS sk_app.document_fee_policy (
  document_type VARCHAR(60) PRIMARY KEY,
  is_free BOOLEAN NOT NULL DEFAULT FALSE,
  revision INT NOT NULL DEFAULT 0
);
ALTER TABLE sk_app.document_fee_policy ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sk_app.document_fee_policy FROM PUBLIC;
INSERT INTO sk_app.document_fee_policy (document_type) VALUES
  ('Certificate of Indigency'), ('Certificate of Residency'), ('Good Moral Certificate'),
  ('SK Clearance'), ('Barangay ID Endorsement')
ON CONFLICT (document_type) DO NOTHING;

-- Preserve the decision at filing even when a future policy changes.
ALTER TABLE sk_app.document_request
  ADD COLUMN IF NOT EXISTS fee_status VARCHAR(16) CHECK (fee_status IN ('free', 'unconfirmed'));

ALTER TABLE sk_app.document_request
  ADD COLUMN IF NOT EXISTS barangay_received_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS barangay_received_by INT REFERENCES sk_app.users(user_id) ON DELETE SET NULL;
UPDATE sk_app.document_fee_policy SET is_free = TRUE
 WHERE document_type = 'Certificate of Indigency' AND is_free = FALSE;
UPDATE sk_app.document_request SET fee_status = 'free'
 WHERE document_type = 'Certificate of Indigency' AND status IN ('pending','processing','ready')
 AND (fee_status IS NULL OR fee_status <> 'free');
