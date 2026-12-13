-- Complete the Lucero cohort. Never reset, reactivate or reassign an existing login.
-- These are random one-time password verifiers. The recipients receive passwords privately.
INSERT INTO sk_app.users (full_name, email, role, password, must_change_password)
SELECT a.full_name, a.email, a.role, a.verifier, TRUE
FROM (VALUES
  ('Lucero SK Coordinator', 'coordinator@sk-lucero.invalid', 'coordinator', '$2a$10$sE24E/JKUjM51ZchB4VqFuNBSYqoIO.gszRsx6zJJQYdaZWfHCyuq'),
  ('Lucero Barangay Receiving Officer', 'barangay.inbox@lucero.invalid', 'barangay', '$2a$10$MsSWaaAilgrF582FzjwCJeh3zZ5B8dYRoECrY.onai9P.iEE8exfe')
) AS a(full_name, email, role, verifier)
WHERE NOT EXISTS (
  SELECT 1 FROM sk_app.users u WHERE lower(u.email) = lower(a.email)
)
ON CONFLICT (email) DO NOTHING;
