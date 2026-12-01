const { pool, withTx } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');

const EVENT_SELECT = `
  SELECT e.*, t.term_name,
    (SELECT COUNT(*) FROM Event_attendance a WHERE a.event_id = e.event_id) AS attendee_count,
    (SELECT COUNT(*) FROM Event_registration r WHERE r.event_id = e.event_id) AS registration_count,
    (e.event_date >= CURDATE() AND e.status IN ('planned', 'ongoing')) AS registration_open
  FROM Event e LEFT JOIN Sk_term t ON t.term_id = e.term_id`;

const listEvents = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = []; const params = [];
  if (q.search) { where.push('e.title LIKE ?'); params.push(`%${q.search}%`); }
  if (q.status) { where.push('e.status = ?'); params.push(q.status); }
  if (q.category) { where.push('e.category = ?'); params.push(q.category); }
  if (q.from) { where.push('e.event_date >= ?'); params.push(q.from); }
  if (q.to) { where.push('e.event_date <= ?'); params.push(q.to); }
  if (q.upcoming === '1') where.push("e.event_date >= CURDATE() AND e.status != 'cancelled'");
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Event e ${W}`, params);
  const [rows] = await pool.query(`${EVENT_SELECT} ${W} ORDER BY e.event_date DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const getEvent = asyncHandler(async (req, res) => {
  const [[e]] = await pool.query(`${EVENT_SELECT} WHERE e.event_id = ?`, [req.params.id]);
  if (!e) throw new HttpError(404, 'Event not found.');
  if (req.user.role === 'youth') {
    const [[registration]] = await pool.query('SELECT 1 FROM Event_registration WHERE event_id = ? AND youth_id = ?', [e.event_id, req.user.youth_id ?? null]);
    return res.json({ ...e, registered: !!registration });
  }
  const [registrations] = await pool.query(
    `SELECT y.youth_id, y.full_name FROM Event_registration r
     JOIN Youth_profile y ON y.youth_id = r.youth_id WHERE r.event_id = ? ORDER BY y.full_name, y.youth_id`,
    [e.event_id]
  );
  const [attendees] = await pool.query(
    `SELECT a.attendance_id, a.attended_at, y.youth_id, y.full_name, y.purok_sitio
     FROM Event_attendance a JOIN Youth_profile y ON y.youth_id = a.youth_id WHERE a.event_id = ? ORDER BY y.full_name`, [e.event_id]);
  res.json({ ...e, attendees, registrations });
});

const setRegistration = asyncHandler(async (req, res) => {
  const youthId = req.user.youth_id;
  if (!youthId) throw new HttpError(403, 'This account needs a youth profile.');
  const eventId = Number(req.params.id);
  const registered = req.method === 'POST';
  await withTx(async (conn) => {
    const [[event]] = await conn.query(
      "SELECT (event_date >= CURDATE() AND status IN ('planned', 'ongoing')) AS registration_open FROM Event WHERE event_id = ? FOR UPDATE",
      [eventId]
    );
    if (!event) throw new HttpError(404, 'Event not found.');
    if (!event.registration_open) throw new HttpError(409, 'Registration is closed for this event.');
    if (registered) {
      const [[profile]] = await conn.query('SELECT status FROM Youth_profile WHERE youth_id = ? FOR UPDATE', [youthId]);
      if (profile?.status !== 'active') throw new HttpError(403, 'Only active youth profiles can register.');
      await conn.query(
        'INSERT INTO Event_registration (event_id, youth_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE registered_at = registered_at',
        [eventId, youthId]
      );
    } else {
      await conn.query('DELETE FROM Event_registration WHERE event_id = ? AND youth_id = ?', [eventId, youthId]);
    }
  });
  res.json({ registered });
});

function fields(b) {
  return [blankToNull(b.term_id), b.title.trim(), blankToNull(b.description), b.category || 'Other', blankToNull(b.venue),
    b.event_date, blankToNull(b.start_time), blankToNull(b.end_time), Number(b.budget_allocated) || 0];
}

const createEvent = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'event_date']);
  const [r] = await pool.query(
    `INSERT INTO Event (term_id, title, description, category, venue, event_date, start_time, end_time, budget_allocated, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...fields(req.body), req.user.user_id]);
  await audit(req.user.user_id, 'event.create', 'Event', r.insertId, req.body.title);
  res.status(201).json({ event_id: r.insertId });
});

const updateEvent = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'event_date']);
  const [r] = await pool.query(
    `UPDATE Event SET term_id=?, title=?, description=?, category=?, venue=?, event_date=?, start_time=?, end_time=?, budget_allocated=?,
       status = COALESCE(?, status) WHERE event_id = ?`,
    [...fields(req.body), ['planned', 'ongoing', 'completed', 'cancelled'].includes(req.body.status) ? req.body.status : null, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Event not found.');
  await audit(req.user.user_id, 'event.update', 'Event', Number(req.params.id), req.body.title);
  res.json({ message: 'Event updated.' });
});

// POST /api/events/:id/attendance  { youth_ids: [...] } — mark multiple at once (walk-in sign-in)
const markAttendance = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.youth_ids) ? req.body.youth_ids : [];
  if (!ids.length) throw new HttpError(400, 'Select at least one youth.');
  let marked = 0;
  for (const yid of ids) {
    try { await pool.query('INSERT INTO Event_attendance (event_id, youth_id) VALUES (?, ?)', [req.params.id, yid]); marked++; }
    catch (e) { if (e.code !== 'ER_DUP_ENTRY') throw e; }
  }
  res.json({ marked });
});

const removeAttendance = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM Event_attendance WHERE event_id = ? AND youth_id = ?', [req.params.id, req.params.youthId]);
  res.json({ message: 'Removed.' });
});

module.exports = { listEvents, getEvent, setRegistration, createEvent, updateEvent, markAttendance, removeAttendance };
