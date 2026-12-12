const { eventSchedule } = require('../utils/schedule');
const { isPostgres, pool, withTx } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');
const { notify } = require('../utils/notify');

const EVENT_SELECT = `
  SELECT e.*, t.term_name, c.capacity,
    (SELECT COUNT(*) FROM Event_waitlist w WHERE w.event_id=e.event_id) AS waitlist_count,
    (SELECT COUNT(*) FROM Event_attendance a WHERE a.event_id = e.event_id) AS attendee_count,
    (SELECT COUNT(*) FROM Event_registration r WHERE r.event_id = e.event_id) AS registration_count,
    (e.event_date >= CURRENT_DATE AND e.status IN ('planned', 'ongoing')) AS registration_open
  FROM Event e LEFT JOIN Sk_term t ON t.term_id = e.term_id
  LEFT JOIN Event_capacity c ON c.event_id = e.event_id`;

const listEvents = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = []; const params = [];
  if (q.search) { where.push('e.title LIKE ?'); params.push(`%${q.search}%`); }
  if (q.status) { where.push('e.status = ?'); params.push(q.status); }
  if (q.category) { where.push('e.category = ?'); params.push(q.category); }
  if (q.from) { where.push('e.event_date >= ?'); params.push(q.from); }
  if (q.to) { where.push('e.event_date <= ?'); params.push(q.to); }
  if (q.upcoming === '1') where.push("e.event_date >= CURRENT_DATE AND e.status IN ('planned','ongoing')");
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Event e ${W}`, params);
  const direction = q.upcoming === '1' ? 'ASC' : 'DESC';
  const [rows] = await pool.query(`${EVENT_SELECT} ${W} ORDER BY e.event_date ${direction}, e.start_time, e.event_id LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const getEvent = asyncHandler(async (req, res) => {
  const [[e]] = await pool.query(`${EVENT_SELECT} WHERE e.event_id = ?`, [req.params.id]);
  if (!e) throw new HttpError(404, 'Event not found.');
  if (req.user.role === 'youth') {
    const [[registration]] = await pool.query('SELECT 1 FROM Event_registration WHERE event_id = ? AND youth_id = ?', [e.event_id, req.user.youth_id ?? null]);
    const [[queued]] = await pool.query('SELECT 1 FROM Event_waitlist WHERE event_id = ? AND youth_id = ?', [e.event_id, req.user.youth_id ?? null]);
    return res.json({ ...e, registered: !!registration, waitlisted: !!queued });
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

async function openEvent(conn, id) {
  const [[event]] = await conn.query(
    "SELECT e.title, c.capacity, (e.event_date >= CURRENT_DATE AND e.status IN ('planned','ongoing')) AS registration_open FROM Event e LEFT JOIN Event_capacity c ON c.event_id=e.event_id WHERE e.event_id=? FOR UPDATE" + (isPostgres ? ' OF e' : ''), [id]);
  return event;
}

async function registrationCount(conn, id) {
  const [[row]] = await conn.query('SELECT COUNT(*) AS total FROM Event_registration WHERE event_id=?', [id]);
  return Number(row.total);
}

// The event row must be locked by the caller before evaluating availability or promoting.
async function promoteWaitlist(conn, id, event) {
  if (!event.registration_open) return [];
  const spaces = event.capacity == null ? null : event.capacity - await registrationCount(conn, id);
  if (spaces !== null && spaces <= 0) return [];
  const [rows] = await conn.query(
    `SELECT w.youth_id,y.user_id FROM Event_waitlist w JOIN Youth_profile y ON y.youth_id=w.youth_id
     JOIN Users u ON u.user_id=y.user_id
     WHERE w.event_id=? AND y.status='active' AND u.is_active=TRUE ORDER BY w.waitlist_id`, [id]);
  const selected = spaces === null ? rows : rows.slice(0, spaces);
  for (const member of selected) {
    await conn.query('INSERT INTO Event_registration (event_id,youth_id) VALUES (?,?)', [id, member.youth_id]);
    await conn.query('DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?', [id, member.youth_id]);
  }
  return selected.map((member) => member.user_id);
}

async function notifyPromoted(users, title) {
  await Promise.allSettled(users.map((user) => notify(user, {
    title: 'Your event spot is confirmed', message: title, type: 'event', link: '/events',
  })));
}

const setRegistration = asyncHandler(async (req, res) => {
  const youthId = req.user.youth_id;
  if (!youthId) throw new HttpError(403, 'This account needs a youth profile.');
  const eventId = Number(req.params.id);
  const wantsSpot = req.method === 'POST';
  const result = await withTx(async (conn) => {
    const event = await openEvent(conn, eventId);
    if (!event) throw new HttpError(404, 'Event not found.');
    if (!event.registration_open) throw new HttpError(409, 'Registration is closed for this event.');
    if (!wantsSpot) {
      await conn.query('DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?', [eventId, youthId]);
      await conn.query('DELETE FROM Event_registration WHERE event_id=? AND youth_id=?', [eventId, youthId]);
      return { registered: false, waitlisted: false, promoted: await promoteWaitlist(conn, eventId, event), title: event.title };
    }
    const [[profile]] = await conn.query('SELECT status FROM Youth_profile WHERE youth_id = ? FOR UPDATE', [youthId]);
    if (profile?.status !== 'active') throw new HttpError(403, 'Only active youth profiles can register.');
    const promoted = await promoteWaitlist(conn, eventId, event);
    const [[existing]] = await conn.query('SELECT 1 FROM Event_registration WHERE event_id=? AND youth_id=?', [eventId, youthId]);
    if (existing) return { registered: true, waitlisted: false, promoted, title: event.title };
    const full = event.capacity !== null && await registrationCount(conn, eventId) >= event.capacity;
    if (full) {
      await conn.query('INSERT INTO Event_waitlist (event_id,youth_id) VALUES (?,?) ' + (isPostgres ? 'ON CONFLICT (event_id, youth_id) DO NOTHING' : 'ON DUPLICATE KEY UPDATE waitlist_id=waitlist_id'), [eventId, youthId]);
    } else {
      await conn.query('INSERT INTO Event_registration (event_id,youth_id) VALUES (?,?)', [eventId, youthId]);
      await conn.query('DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?', [eventId, youthId]);
    }
    return { registered: !full, waitlisted: full, promoted, title: event.title };
  });
  await notifyPromoted(result.promoted, result.title);
  res.json({ registered: result.registered, waitlisted: result.waitlisted });
});

async function saveCapacity(conn, id, value) {
  if (value === undefined) return;
  if (value === null || value === '') {
    await conn.query('DELETE FROM Event_capacity WHERE event_id=?', [id]);
    return;
  }
  const capacity = Number(value);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
    throw new HttpError(400, 'Capacity must be a whole number from 1 to 100,000.');
  }
  if (capacity < await registrationCount(conn, id)) throw new HttpError(409, 'Capacity cannot be lower than the number already signed up.');
  await conn.query(
    'INSERT INTO Event_capacity (event_id, capacity) VALUES (?,?) ' + (isPostgres ? 'ON CONFLICT (event_id) DO UPDATE SET capacity=?' : 'ON DUPLICATE KEY UPDATE capacity=?'),
    [id, capacity, capacity]);
}

function fields(b) {
  const { start, end, budget } = eventSchedule(b);
  return [blankToNull(b.term_id), b.title.trim(), blankToNull(b.description), b.category || 'Other', blankToNull(b.venue),
    b.event_date, start, end, budget];
}

const createEvent = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'event_date']);
  const eventId = await withTx(async (conn) => {
    const [row] = await conn.query(
      `INSERT INTO Event (term_id, title, description, category, venue, event_date, start_time, end_time, budget_allocated, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...fields(req.body), req.user.user_id]);
    await saveCapacity(conn, row.insertId, req.body.capacity);
    return row.insertId;
  });
  await audit(req.user.user_id, 'event.create', 'Event', eventId, req.body.title);
  res.status(201).json({ event_id: eventId });
});

const updateEvent = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'event_date']);
  const id = Number(req.params.id);
  const result = await withTx(async (conn) => {
    const [row] = await conn.query(
      `UPDATE Event SET term_id=?, title=?, description=?, category=?, venue=?, event_date=?, start_time=?, end_time=?, budget_allocated=?,
         status = COALESCE(?, status) WHERE event_id = ?`,
      [...fields(req.body), ['planned', 'ongoing', 'completed', 'cancelled'].includes(req.body.status) ? req.body.status : null, id]);
    if (!row.affectedRows) throw new HttpError(404, 'Event not found.');
    await saveCapacity(conn, id, req.body.capacity);
    const event = await openEvent(conn, id);
    return { title: event.title, promoted: await promoteWaitlist(conn, id, event) };
  });
  await notifyPromoted(result.promoted, result.title);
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
