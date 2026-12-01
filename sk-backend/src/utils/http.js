class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function getPage(req, defaultLimit = 20) {
  const all = req.query.all === '1';
  const limit = all ? 1000 : Math.min(Math.max(Number(req.query.limit) || defaultLimit, 1), 200);
  const page = all ? 1 : Math.max(Number(req.query.page) || 1, 1);
  return { page, limit, offset: (page - 1) * limit };
}
const pageResult = (data, total, pg) => ({
  data, total, page: pg.page, limit: pg.limit, pages: Math.max(Math.ceil(total / pg.limit), 1),
});

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');
const DEMO_EMAIL_SUFFIX = '@demo.sk';
const isAccountEmail = (email) => isEmail(email) && !email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX);
const blankToNull = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim());

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}.`);
}

const uploadUrl = (file) => (file ? `/uploads/${file.filename}` : null);

module.exports = { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, DEMO_EMAIL_SUFFIX, blankToNull, requireFields, uploadUrl };
