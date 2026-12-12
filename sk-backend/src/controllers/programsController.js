const { pool } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');

const listLeads = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT o.official_id, u.full_name, o.committee
    FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
    WHERE o.status='active' AND u.is_active=TRUE AND u.role='sk_official' ORDER BY u.full_name`);
  res.json(rows);
});

const PROJECT_SELECT = `
  SELECT p.*, t.term_name, u.full_name AS lead_official_name,
    (SELECT COALESCE(SUM(amount),0) FROM Budget_transaction tx WHERE tx.project_id = p.project_id AND tx.type='expense') AS spent
  FROM Program_project p
  LEFT JOIN Sk_term t ON t.term_id = p.term_id
  LEFT JOIN Sk_official o ON o.official_id = p.lead_official_id
  LEFT JOIN Users u ON u.user_id = o.user_id`;

const listProjects = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = []; const params = [];
  if (q.search) { where.push('p.title LIKE ?'); params.push(`%${q.search}%`); }
  if (q.status) { where.push('p.status = ?'); params.push(q.status); }
  if (q.category) { where.push('p.category = ?'); params.push(q.category); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Program_project p ${W}`, params);
  const [rows] = await pool.query(`${PROJECT_SELECT} ${W} ORDER BY p.project_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const getProject = asyncHandler(async (req, res) => {
  const [[p]] = await pool.query(`${PROJECT_SELECT} WHERE p.project_id = ?`, [req.params.id]);
  if (!p) throw new HttpError(404, 'Project not found.');
  if (req.user.role !== 'sk_official') return res.json({ ...p, transactions: [] });
  const [transactions] = await pool.query('SELECT * FROM Budget_transaction WHERE project_id = ? ORDER BY transaction_date DESC', [p.project_id]);
  res.json({ ...p, transactions });
});

function fields(b) {
  return [blankToNull(b.term_id), b.title.trim(), blankToNull(b.description), b.category || 'Social Inclusion',
    blankToNull(b.target_beneficiaries), Number(b.budget_allocated) || 0, blankToNull(b.start_date), blankToNull(b.end_date), blankToNull(b.lead_official_id)];
}

const createProject = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title']);
  const [r] = await pool.query(
    `INSERT INTO Program_project (term_id, title, description, category, target_beneficiaries, budget_allocated, start_date, end_date, lead_official_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, fields(req.body));
  await audit(req.user.user_id, 'project.create', 'Program_project', r.insertId, req.body.title);
  res.status(201).json({ project_id: r.insertId });
});

const updateProject = asyncHandler(async (req, res) => {
  requireFields(req.body, ['title']);
  const [r] = await pool.query(
    `UPDATE Program_project SET term_id=?, title=?, description=?, category=?, target_beneficiaries=?, budget_allocated=?, start_date=?, end_date=?, lead_official_id=?,
       status = COALESCE(?, status) WHERE project_id = ?`,
    [...fields(req.body), ['proposed', 'ongoing', 'completed', 'cancelled'].includes(req.body.status) ? req.body.status : null, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Project not found.');
  await audit(req.user.user_id, 'project.update', 'Program_project', Number(req.params.id), req.body.title);
  res.json({ message: 'Project updated.' });
});

module.exports = { listLeads, listProjects, getProject, createProject, updateProject };
