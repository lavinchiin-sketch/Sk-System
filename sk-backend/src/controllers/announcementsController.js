const { pool } = require('../config/db');
const { asyncHandler, HttpError, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');
const { notify } = require('../utils/notify');

const list = asyncHandler(async (req, res) => {
  const pg = getPage(req, 30);
  const search = String(req.query.search || '').trim();
  const where = ['a.is_published = TRUE'];
  const params = [];
  if (search) {
    where.push('(a.title LIKE ? OR a.message LIKE ? OR a.category LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const W = `WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Announcements a ${W}`, params);
  const [rows] = await pool.query(
    `SELECT a.announcement_id, a.term_id, a.title, a.message, a.category, a.publish_at, a.created_at,
            u.full_name AS author_name
     FROM Announcements a LEFT JOIN Users u ON u.user_id = a.created_by
     ${W} ORDER BY a.publish_at DESC, a.announcement_id DESC LIMIT ? OFFSET ?`,
    [...params, pg.limit, pg.offset]
  );
  res.json(pageResult(rows, total, pg));
});

const create = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title', 'message']);
  const title = String(req.body.title).trim();
  const message = String(req.body.message).trim();
  if (!title || !message) throw new HttpError(400, 'Title and message are required.');
  if (title.length > 150 || message.length > 1000) throw new HttpError(400, 'Title must be 150 characters or fewer and message 1,000 characters or fewer.');
  const [[activeTerm]] = await pool.query('SELECT term_id FROM Sk_term WHERE is_active = TRUE LIMIT 1');
  const termId = blankToNull(req.body.term_id) || activeTerm?.term_id || null;
  const category = String(req.body.category || 'Community').trim().slice(0, 60) || 'Community';
  const [result] = await pool.query(
    'INSERT INTO Announcements (term_id, title, message, category, created_by, is_published) VALUES (?, ?, ?, ?, ?, TRUE)',
    [termId, title, message, category, req.user.user_id]
  );
  await audit(req.user.user_id, 'announcement.create', 'Announcement', result.insertId, title);
  const [youthAccounts] = await pool.query("SELECT user_id FROM Users WHERE role='youth' AND is_active=TRUE");
  await Promise.all(youthAccounts.map(({ user_id }) => notify(user_id, {
    title: 'New SK Lucero announcement', message: title, type: 'announcement', link: '/announcements',
  })));
  res.status(201).json({ announcement_id: result.insertId });
});

const remove = asyncHandler(async (req, res) => {
  const [result] = await pool.query('UPDATE Announcements SET is_published = FALSE WHERE announcement_id = ?', [req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, 'Announcement not found.');
  await audit(req.user.user_id, 'announcement.archive', 'Announcement', Number(req.params.id), 'Archived announcement');
  res.json({ message: 'Announcement archived.' });
});

module.exports = { list, create, remove };
