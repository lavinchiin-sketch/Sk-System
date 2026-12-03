const multer = require('multer');
const path = require('path');
const { randomUUID } = require('node:crypto');
const { databaseFiles, uploadDir, removeFile } = require('./fileStore');
const { pool } = require('../config/db');

const memory = multer.memoryStorage();
const postgresStorage = {
  _handleFile(req, file, callback) {
    memory._handleFile(req, file, (err, result) => {
      if (err) return callback(err);
      const filename = randomUUID() + path.extname(file.originalname).toLowerCase();
      pool.query('INSERT INTO uploaded_file (filename, contents) VALUES (?,?)', [filename, result.buffer])
        .then(() => callback(null, { filename, size: result.size }), callback);
    });
  },
  _removeFile(req, file, callback) {
    removeFile(file.filename).then(() => callback(null), callback);
  },
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const ALLOWED = /\.(jpe?g|png|webp|pdf|docx?|xlsx?|pptx?|txt|zip)$/i;
const upload = multer({
  storage: databaseFiles ? postgresStorage : storage,
  limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 8) * 1024 * 1024 },
  fileFilter: (req, file, cb) => (ALLOWED.test(file.originalname) ? cb(null, true) : cb(new Error('That file type is not allowed.'))),
});

module.exports = { upload, uploadDir };
