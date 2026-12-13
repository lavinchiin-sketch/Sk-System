const { pool } = require('../config/db');
const { asyncHandler, HttpError } = require('../utils/http');
const n = (v) => Number(v) || 0;

// GET /api/dashboard/admin — for super_admin and sk_official
const adminDashboard = asyncHandler(async (req, res) => {
  const [[youth]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN youth_classification='Out-of-School Youth' THEN 1 ELSE 0 END) AS osy,
            SUM(CASE WHEN is_registered_sk_voter THEN 1 ELSE 0 END) AS sk_voters FROM Youth_profile`);
  const [[pending]] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM Document_request WHERE status='pending') AS documents,
            (SELECT COUNT(*) FROM Scholarship_application WHERE status='pending') AS scholarships,
            (SELECT COUNT(*) FROM Event WHERE event_date >= CURRENT_DATE AND status IN ('planned','ongoing')) AS upcoming_events`);
  const [[officials]] = await pool.query("SELECT COUNT(*) AS total FROM Sk_official WHERE status='active'");
  const [[budget]] = await pool.query(
    `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS expense FROM Budget_transaction`);
  const [byClassification] = await pool.query('SELECT youth_classification AS label, COUNT(*) AS value FROM Youth_profile GROUP BY youth_classification');
  const [upcomingEvents] = await pool.query(
    "SELECT event_id, title, event_date, start_time, venue FROM Event WHERE event_date >= CURRENT_DATE AND status IN ('planned','ongoing') ORDER BY event_date, start_time, event_id LIMIT 5");
  const [activity] = await pool.query('SELECT a.log_id, a.action, a.details, a.created_at, u.full_name FROM Audit_log a LEFT JOIN Users u ON u.user_id = a.user_id ORDER BY a.log_id DESC LIMIT 8');
  const [term] = await pool.query('SELECT * FROM Sk_term WHERE is_active = TRUE LIMIT 1');
  res.json({
    assignment: req.user.role === "sk_official" ? { position: req.user.position, committee: req.user.committee } : null,
    youth: Object.fromEntries(Object.entries(youth).map(([k, v]) => [k, n(v)])),
    pending: Object.fromEntries(Object.entries(pending).map(([k, v]) => [k, n(v)])),
    officials: n(officials.total),
    budget: { income: n(budget.income), expense: n(budget.expense), balance: n(budget.income) - n(budget.expense) },
    byClassification, upcomingEvents, activity, term: term[0] || null,
  });
});

// GET /api/dashboard/reports — for charts
const reports = asyncHandler(async (req, res) => {
  const q = (sql) => pool.query(sql).then(([r]) => r);
  res.json({
    youthByClassification: await q('SELECT youth_classification AS label, COUNT(*) AS value FROM Youth_profile GROUP BY youth_classification'),
    youthByPurok: await q("SELECT purok_sitio AS label, COUNT(*) AS value FROM Youth_profile WHERE purok_sitio IS NOT NULL AND purok_sitio <> '' GROUP BY purok_sitio ORDER BY value DESC LIMIT 10"),
    youthBySex: await q('SELECT sex AS label, COUNT(*) AS value FROM Youth_profile WHERE sex IS NOT NULL GROUP BY sex'),
    eventsByCategory: await q('SELECT category AS label, COUNT(*) AS value FROM Event GROUP BY category'),
    eventsByStatus: await q('SELECT status AS label, COUNT(*) AS value FROM Event GROUP BY status'),
    documentsByStatus: await q('SELECT status AS label, COUNT(*) AS value FROM Document_request GROUP BY status'),
    scholarshipsByStatus: await q('SELECT status AS label, COUNT(*) AS value FROM Scholarship_application GROUP BY status'),
    projectsByStatus: await q('SELECT status AS label, COUNT(*) AS value FROM Program_project GROUP BY status'),
    budgetByCategory: await q(
      `SELECT c.category_name AS label, COALESCE(SUM(tx.amount),0) AS value FROM Budget_category c
       LEFT JOIN Budget_transaction tx ON tx.category_id = c.category_id AND tx.type='expense' GROUP BY c.category_id, c.category_name
       UNION ALL
       SELECT 'Unallocated' AS label, SUM(amount) AS value FROM Budget_transaction
       WHERE type='expense' AND category_id IS NULL HAVING COUNT(*) > 0
       ORDER BY value DESC`),
  });
});

// GET /api/dashboard/youth — the logged-in youth's own quick view
const youthDashboard = asyncHandler(async (req, res) => {
  if (!req.user.youth_id) throw new HttpError(404, 'No youth profile is linked to this account.');
  const yid = req.user.youth_id;
  const [[y]] = await pool.query('SELECT * FROM Youth_profile WHERE youth_id = ?', [yid]);
  const [[reqs]] = await pool.query("SELECT SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='processing' THEN 1 ELSE 0 END) AS processing, SUM(CASE WHEN status='ready' THEN 1 ELSE 0 END) AS ready, SUM(CASE WHEN status='released' THEN 1 ELSE 0 END) AS released FROM Document_request WHERE youth_id = ?", [yid]);
  const [[apps]] = await pool.query("SELECT SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS approved FROM Scholarship_application WHERE youth_id = ?", [yid]);
  const [[att]] = await pool.query('SELECT COUNT(*) AS total FROM Event_attendance WHERE youth_id = ?', [yid]);
  const [upcomingEvents] = await pool.query(
    `SELECT e.event_id, e.title, e.event_date, e.start_time, e.venue, r.event_id IS NOT NULL AS registered, w.event_id IS NOT NULL AS waitlisted
     FROM Event e LEFT JOIN Event_registration r ON r.event_id = e.event_id AND r.youth_id = ?
     LEFT JOIN Event_waitlist w ON w.event_id = e.event_id AND w.youth_id = ?
     WHERE e.event_date >= CURRENT_DATE AND e.status IN ('planned', 'ongoing')
     ORDER BY e.event_date, e.start_time, e.event_id LIMIT 5`, [yid, yid]);
  const [recentRequests] = await pool.query(
    'SELECT request_id, document_type, fee_status, barangay_received_at, requested_at, status, pickup_at, pickup_location, remarks, released_at FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC LIMIT 4', [yid]);
  const [recentApplications] = await pool.query(
    `SELECT a.application_id, s.name, a.applied_at, a.status FROM Scholarship_application a
     JOIN Scholarship s ON s.scholarship_id = a.scholarship_id
     WHERE a.youth_id = ? ORDER BY a.application_id DESC LIMIT 4`, [yid]);
  res.json({
    profile: y, document_requests: { pending: n(reqs.pending), processing: n(reqs.processing), ready: n(reqs.ready), released: n(reqs.released) },
    scholarship_applications: { pending: n(apps.pending), approved: n(apps.approved) },
    events_attended: n(att.total), upcoming_events: upcomingEvents, recent_requests: recentRequests, recent_applications: recentApplications,
  });
});

module.exports = { adminDashboard, reports, youthDashboard };
