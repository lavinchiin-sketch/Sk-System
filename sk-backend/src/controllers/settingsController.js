const { validateTerm } = require('../utils/schedule');
const { pool, withTx } = require('../config/db');
const { HttpError, asyncHandler, blankToNull, requireFields } = require('../utils/http');

// ---------- SK Terms ----------
const listTerms = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT t.*, (SELECT COUNT(*) FROM Sk_official o WHERE o.term_id = t.term_id) AS officials
     FROM Sk_term t ORDER BY t.term_id DESC`);
  res.json(rows);
});

const createTerm = asyncHandler(async (req, res) => {
  requireFields(req.body, ['term_name']);
  validateTerm(req.body);
  const b = req.body;
  const id = await withTx(async (conn) => {
    if (b.is_active) await conn.query('UPDATE Sk_term SET is_active = FALSE');
    const [r] = await conn.query('INSERT INTO Sk_term (term_name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)',
      [b.term_name.trim(), blankToNull(b.start_date), blankToNull(b.end_date), !!b.is_active]);
    return r.insertId;
  });
  res.status(201).json({ term_id: id });
});

const activateTerm = asyncHandler(async (req, res) => {
  await withTx(async (conn) => {
    await conn.query('UPDATE Sk_term SET is_active = FALSE');
    const [r] = await conn.query('UPDATE Sk_term SET is_active = TRUE WHERE term_id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Term not found.');
  });
  res.json({ message: 'Term is now active.' });
});

// ---------- Barangay settings (single row) ----------
const getSettings = asyncHandler(async (req, res) => {
  const [[s]] = await pool.query('SELECT * FROM Barangay_settings ORDER BY setting_id LIMIT 1');
  res.json(s || { barangay_name: 'Barangay' });
});

const updateSettings = asyncHandler(async (req, res) => {
  const b = req.body;
  const [[existing]] = await pool.query('SELECT setting_id FROM Barangay_settings ORDER BY setting_id LIMIT 1');
  if (existing) {
    await pool.query(
      'UPDATE Barangay_settings SET updated_at=CURRENT_TIMESTAMP, barangay_name=?, city_municipality=?, province=?, contact_email=?, contact_phone=? WHERE setting_id=?',
      [b.barangay_name || 'Barangay', blankToNull(b.city_municipality), blankToNull(b.province), blankToNull(b.contact_email), blankToNull(b.contact_phone), existing.setting_id]);
  } else {
    await pool.query(
      'INSERT INTO Barangay_settings (barangay_name, city_municipality, province, contact_email, contact_phone) VALUES (?, ?, ?, ?, ?)',
      [b.barangay_name || 'Barangay', blankToNull(b.city_municipality), blankToNull(b.province), blankToNull(b.contact_email), blankToNull(b.contact_phone)]);
  }
  res.json({ message: 'Settings updated.' });
});

module.exports = { listTerms, createTerm, activateTerm, getSettings, updateSettings };
