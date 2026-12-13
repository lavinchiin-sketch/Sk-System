require('dotenv').config();
const express = require('express');
const path = require('node:path');
const { pool } = require('./config/db');
const { asyncHandler, HttpError } = require('./utils/http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { corsOptions } = require('./config/cors');
const { uploadDir, databaseFiles, downloadFile } = require('./middleware/fileStore');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions()));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'tiny' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', asyncHandler(async (req, res, next) => {
  let filename;
  try { filename = path.posix.basename(decodeURIComponent(req.path)); }
  catch { throw new HttpError(400, 'Invalid file path.'); }
  const uploadPath = `/uploads/${filename}`;
  const [[record]] = await pool.query(
    'SELECT 1 FROM Sk_record WHERE file_path = ? UNION ALL SELECT 1 FROM Scholarship_application WHERE document_path = ? LIMIT 1',
    [uploadPath, uploadPath]);
  if (record) throw new HttpError(404, 'File not found.');
  if (databaseFiles) {
    const [[receipt]] = await pool.query('SELECT 1 FROM Budget_transaction WHERE receipt_path=? LIMIT 1', [uploadPath]);
    if (!receipt) throw new HttpError(404, 'File not found.');
    return downloadFile(res, filename, filename, next);
  }
  next();
}), express.static(uploadDir, { maxAge: '7d' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'SK Management System API', version: '1.0.0', time: new Date() }));
app.get('/api/ready', asyncHandler(async (req, res) => {
  await pool.query('SELECT user_id FROM Users LIMIT 0');
  await pool.query('SELECT r.fee_status, r.barangay_received_at, r.barangay_received_by, p.is_free, p.revision FROM Document_request r CROSS JOIN Document_fee_policy p LIMIT 0');
  await pool.query('SELECT delivery_id FROM Record_delivery LIMIT 0');
  res.set('Cache-Control', 'no-store').json({ status: 'ready' });
}));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);
module.exports = app;
