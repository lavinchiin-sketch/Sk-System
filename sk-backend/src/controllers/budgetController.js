const { pool } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require('../utils/http');
const { audit } = require('../utils/audit');

function amount(value, allowZero = false) {
  const raw = String(value ?? '').trim() || (allowZero ? '0' : '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(raw) || (!allowZero && !Number(raw))) {
    throw new HttpError(400, 'Enter a ' + (allowZero ? 'non-negative' : 'positive') + ' amount with up to two decimal places.');
  }
  return Number(raw);
}

// ---------- Categories ----------
const listCategories = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, t.term_name,
       (SELECT COALESCE(SUM(amount),0) FROM Budget_transaction tx WHERE tx.category_id = c.category_id AND tx.type='expense') AS spent
     FROM Budget_category c LEFT JOIN Sk_term t ON t.term_id = c.term_id ORDER BY c.category_id DESC`);
  res.json(rows);
});

const createCategory = asyncHandler(async (req, res) => {
  requireFields(req.body, ['category_name']);
  const [r] = await pool.query('INSERT INTO Budget_category (term_id, category_name, allocated_amount) VALUES (?, ?, ?)',
    [req.body.term_id || null, req.body.category_name.trim(), amount(req.body.allocated_amount, true)]);
  await audit(req.user.user_id, 'budget_category.create', 'Budget_category', r.insertId, req.body.category_name);
  res.status(201).json({ category_id: r.insertId });
});

const updateCategory = asyncHandler(async (req, res) => {
  requireFields(req.body, ['category_name']);
  const [r] = await pool.query('UPDATE Budget_category SET category_name = ?, allocated_amount = ? WHERE category_id = ?',
    [req.body.category_name.trim(), amount(req.body.allocated_amount, true), req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Category not found.');
  res.json({ message: 'Category updated.' });
});

// ---------- Transactions ----------
const TX_SELECT = `
  SELECT tx.*, c.category_name, e.title AS event_title, p.title AS project_title, u.full_name AS recorded_by_name
  FROM Budget_transaction tx
  LEFT JOIN Budget_category c ON c.category_id = tx.category_id
  LEFT JOIN Event e ON e.event_id = tx.event_id
  LEFT JOIN Program_project p ON p.project_id = tx.project_id
  LEFT JOIN Users u ON u.user_id = tx.recorded_by`;

const listTransactions = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = []; const params = [];
  if (q.type) { where.push('tx.type = ?'); params.push(q.type); }
  if (q.category_id) { where.push('tx.category_id = ?'); params.push(q.category_id); }
  if (q.from) { where.push('tx.transaction_date >= ?'); params.push(q.from); }
  if (q.to) { where.push('tx.transaction_date <= ?'); params.push(q.to); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Budget_transaction tx ${W}`, params);
  const [[sum]] = await pool.query(
    `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS total_income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS total_expense
     FROM Budget_transaction tx ${W}`, params);
  const [rows] = await pool.query(`${TX_SELECT} ${W} ORDER BY tx.transaction_date DESC, tx.transaction_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json({ ...pageResult(rows, total, pg), summary: sum });
});

const createTransaction = asyncHandler(async (req, res) => {
  requireFields(req.body, ['type', 'amount', 'description', 'transaction_date']);
  if (!['income', 'expense'].includes(req.body.type)) throw new HttpError(400, "type must be 'income' or 'expense'.");
  const [r] = await pool.query(
    `INSERT INTO Budget_transaction (category_id, event_id, project_id, type, amount, description, transaction_date, receipt_path, recorded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.body.category_id || null, req.body.event_id || null, req.body.project_id || null, req.body.type,
     amount(req.body.amount), req.body.description.trim(), req.body.transaction_date, uploadUrl(req.file), req.user.user_id]);
  await audit(req.user.user_id, 'transaction.create', 'Budget_transaction', r.insertId, `${req.body.type} ${req.body.amount}`);
  res.status(201).json({ transaction_id: r.insertId });
});

const deleteTransaction = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM Budget_transaction WHERE transaction_id = ?', [req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Transaction not found.');
  await audit(req.user.user_id, 'transaction.delete', 'Budget_transaction', Number(req.params.id));
  res.json({ message: 'Deleted.' });
});

module.exports = { listCategories, createCategory, updateCategory, listTransactions, createTransaction, deleteTransaction };
