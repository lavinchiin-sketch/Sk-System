const fs = require('node:fs');
const path = require('node:path');
const { HttpError } = require('../utils/http');
const { pool } = require('../config/db');

const databaseFiles = process.env.SK_FILE_STORE === 'postgres';
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
if (!databaseFiles) fs.mkdirSync(uploadDir, { recursive: true });

async function downloadFile(res, filename, title, next) {
  if (databaseFiles) {
    const [[file]] = await pool.query('SELECT contents FROM uploaded_file WHERE filename=?', [filename]);
    if (!file) throw new HttpError(404, 'File not found.');
    res.attachment(title).send(file.contents);
    return;
  }
  res.download(path.join(uploadDir, filename), title, err => {
    if (err) next(err.status === 404 ? new HttpError(404, 'File not found.') : err);
  });
}

async function removeFile(filename) {
  if (databaseFiles) {
    await pool.query('DELETE FROM uploaded_file WHERE filename=?', [filename]);
    return;
  }
  await fs.promises.unlink(path.join(uploadDir, filename)).catch(err => {
    if (err.code !== 'ENOENT') throw err;
  });
}

module.exports = { databaseFiles, uploadDir, downloadFile, removeFile };
