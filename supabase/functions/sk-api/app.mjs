// Generated from sk-backend/src by npm run build:edge.
import { edgeEnv } from "./env.mjs";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// no-env-file:dotenv
var require_dotenv = __commonJS({
  "no-env-file:dotenv"(exports) {
    exports.config = () => ({});
  }
});

// dependency:express
import dep from "npm:express@4.22.3";
var require_express = __commonJS({
  "dependency:express"(exports, module) {
    module.exports = dep;
  }
});

// dependency:node:path
import dep2 from "node:path";
var require_node_path = __commonJS({
  "dependency:node:path"(exports, module) {
    module.exports = dep2;
  }
});

// dependency:pg
import dep3 from "npm:pg@8.23.1";
var require_pg = __commonJS({
  "dependency:pg"(exports, module) {
    module.exports = dep3;
  }
});

// src/config/postgres.js
var require_postgres = __commonJS({
  "src/config/postgres.js"(exports, module) {
    var { Pool, types } = require_pg();
    var url = new URL(edgeEnv.DATABASE_URL);
    var isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    var dbConfig = {
      host: url.hostname.replace(/^\[|\]$/g, ""),
      port: Number(url.port || 5432),
      database: decodeURIComponent(url.pathname.slice(1)) || "postgres",
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password)
    };
    var ca = edgeEnv.DB_SSL_CA?.replace(/\\n/g, "\n");
    var native = new Pool({
      ...dbConfig,
      ssl: isLocal && edgeEnv.NODE_ENV !== "production" ? false : { rejectUnauthorized: true, ca },
      max: 5,
      connectionTimeoutMillis: 1e4,
      onConnect: async (client) => {
        await client.query("SET search_path TO sk_app");
        await client.query("SET TIME ZONE 'Asia/Manila'");
      }
    });
    native.on("error", (err) => console.error("[Postgres]", err.message));
    for (const oid of [1082, 1114]) types.setTypeParser(oid, (value) => value);
    for (const oid of [20, 1700]) types.setTypeParser(oid, Number);
    var primaryKeys = {
      users: "user_id",
      sk_term: "term_id",
      sk_official: "official_id",
      youth_profile: "youth_id",
      event: "event_id",
      budget_category: "category_id",
      budget_transaction: "transaction_id",
      program_project: "project_id",
      scholarship: "scholarship_id",
      scholarship_application: "application_id",
      record_delivery: "delivery_id",
      document_request: "request_id",
      sk_record: "record_id",
      announcements: "announcement_id"
    };
    async function query(client, sql, values = []) {
      let position = 0;
      let statement = sql.replace(/\?/g, () => "$" + ++position).replace(/\bLIKE\b/gi, "ILIKE");
      const table = /^\s*INSERT INTO (\w+)/i.exec(sql)?.[1].toLowerCase();
      const key = primaryKeys[table];
      if (key) statement += " RETURNING " + key;
      try {
        const result = await client.query(statement, values);
        if (result.command === "SELECT") return [result.rows];
        return [{ affectedRows: result.rowCount, insertId: key && result.rows[0]?.[key] }];
      } catch (err) {
        if (err.code === "23505") err.code = "ER_DUP_ENTRY";
        if (err.code === "23503") err.code = "ER_NO_REFERENCED_ROW_2";
        throw err;
      }
    }
    var pool = {
      query: (sql, values) => query(native, sql, values),
      end: () => native.end(),
      async getConnection() {
        const client = await native.connect();
        return {
          query: (sql, values) => query(client, sql, values),
          beginTransaction: () => client.query("BEGIN"),
          commit: () => client.query("COMMIT"),
          rollback: () => client.query("ROLLBACK"),
          release: () => client.release()
        };
      }
    };
    async function initialize(sql) {
      const client = await native.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
        await native.end();
      }
    }
    module.exports = { pool, dbConfig, initialize };
  }
});

// empty:unused-mysql
var require_unused_mysql = __commonJS({
  "empty:unused-mysql"(exports, module) {
    module.exports = {};
  }
});

// src/config/db.js
var require_db = __commonJS({
  "src/config/db.js"(exports, module) {
    require_dotenv().config();
    var isPostgres = /^postgres(?:ql)?:\/\//i.test(edgeEnv.DATABASE_URL || "");
    var { pool, dbConfig } = isPostgres ? require_postgres() : require_unused_mysql();
    async function testConnection() {
      try {
        const conn = await pool.getConnection();
        console.log(`[DB] Connected to ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
        conn.release();
      } catch (err) {
        console.error("[DB] Connection failed:", err.message);
        process.exit(1);
      }
    }
    async function withTx(fn) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const result = await fn(conn);
        await conn.commit();
        return result;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }
    module.exports = { pool, withTx, dbConfig, testConnection, isPostgres };
  }
});

// src/utils/http.js
var require_http = __commonJS({
  "src/utils/http.js"(exports, module) {
    var HttpError = class extends Error {
      constructor(status, message) {
        super(message);
        this.status = status;
      }
    };
    var asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
    function getPage(req, defaultLimit = 20) {
      const all = req.query.all === "1";
      const limit = all ? 1e3 : Math.min(Math.max(Number(req.query.limit) || defaultLimit, 1), 200);
      const page = all ? 1 : Math.max(Number(req.query.page) || 1, 1);
      return { page, limit, offset: (page - 1) * limit };
    }
    var pageResult = (data, total, pg) => ({
      data,
      total,
      page: pg.page,
      limit: pg.limit,
      pages: Math.max(Math.ceil(total / pg.limit), 1)
    });
    var isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");
    var DEMO_EMAIL_SUFFIX = "@demo.sk";
    var isAccountEmail = (email) => isEmail(email) && !email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX);
    var blankToNull = (v) => v === void 0 || v === null || String(v).trim() === "" ? null : String(v).trim();
    function requireFields(body, fields) {
      const missing = fields.filter((f) => body[f] === void 0 || body[f] === null || String(body[f]).trim() === "");
      if (missing.length) throw new HttpError(400, `Missing required field(s): ${missing.join(", ")}.`);
    }
    var uploadUrl = (file) => file ? `/uploads/${file.filename}` : null;
    module.exports = { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, DEMO_EMAIL_SUFFIX, blankToNull, requireFields, uploadUrl };
  }
});

// dependency:cors
import dep4 from "npm:cors@2.8.6";
var require_cors = __commonJS({
  "dependency:cors"(exports, module) {
    module.exports = dep4;
  }
});

// dependency:helmet
import dep5 from "npm:helmet@7.2.0";
var require_helmet = __commonJS({
  "dependency:helmet"(exports, module) {
    module.exports = dep5;
  }
});

// dependency:morgan
import dep6 from "npm:morgan@1.12.1";
var require_morgan = __commonJS({
  "dependency:morgan"(exports, module) {
    module.exports = dep6;
  }
});

// src/config/cors.js
var require_cors2 = __commonJS({
  "src/config/cors.js"(exports, module) {
    function corsOptions() {
      const list = (edgeEnv.CORS_ORIGINS || "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
      if (list.length === 0) return { origin: true };
      return {
        origin(origin, cb) {
          if (!origin || list.includes(origin.replace(/\/$/, ""))) return cb(null, true);
          cb(new Error("Not allowed by CORS"));
        }
      };
    }
    module.exports = { corsOptions };
  }
});

// dependency:node:fs
import dep7 from "node:fs";
var require_node_fs = __commonJS({
  "dependency:node:fs"(exports, module) {
    module.exports = dep7;
  }
});

// src/middleware/fileStore.js
var require_fileStore = __commonJS({
  "src/middleware/fileStore.js"(exports, module) {
    var fs = require_node_fs();
    var path = require_node_path();
    var { HttpError } = require_http();
    var { pool } = require_db();
    var databaseFiles = edgeEnv.SK_FILE_STORE === "postgres";
    var uploadDir = path.resolve(edgeEnv.UPLOAD_DIR || "uploads");
    if (!databaseFiles) fs.mkdirSync(uploadDir, { recursive: true });
    async function downloadFile(res, filename, title, next) {
      if (databaseFiles) {
        const [[file]] = await pool.query("SELECT contents FROM uploaded_file WHERE filename=?", [filename]);
        if (!file) throw new HttpError(404, "File not found.");
        res.attachment(title).send(file.contents);
        return;
      }
      res.download(path.join(uploadDir, filename), title, (err) => {
        if (err) next(err.status === 404 ? new HttpError(404, "File not found.") : err);
      });
    }
    async function removeFile(filename) {
      if (databaseFiles) {
        await pool.query("DELETE FROM uploaded_file WHERE filename=?", [filename]);
        return;
      }
      await fs.promises.unlink(path.join(uploadDir, filename)).catch((err) => {
        if (err.code !== "ENOENT") throw err;
      });
    }
    module.exports = { databaseFiles, uploadDir, downloadFile, removeFile };
  }
});

// dependency:express-rate-limit
import dep8 from "npm:express-rate-limit@7.5.1";
var require_express_rate_limit = __commonJS({
  "dependency:express-rate-limit"(exports, module) {
    module.exports = dep8;
  }
});

// dependency:jsonwebtoken
import dep9 from "npm:jsonwebtoken@9.0.3";
var require_jsonwebtoken = __commonJS({
  "dependency:jsonwebtoken"(exports, module) {
    module.exports = dep9;
  }
});

// src/middleware/auth.js
var require_auth = __commonJS({
  "src/middleware/auth.js"(exports, module) {
    var jwt = require_jsonwebtoken();
    var { pool } = require_db();
    var { HttpError, asyncHandler } = require_http();
    async function loadUser(userId) {
      const [rows] = await pool.query(
        `SELECT u.user_id, u.full_name, u.email, u.phone_number, u.role, u.is_active, u.must_change_password,
            o.official_id, o.committee, o.position, o.status AS official_status, y.youth_id
     FROM Users u
     LEFT JOIN Sk_official o ON o.user_id = u.user_id
     LEFT JOIN Youth_profile y ON y.user_id = u.user_id
     WHERE u.user_id = ?`,
        [userId]
      );
      return rows[0] || null;
    }
    function build(allowMustChange) {
      return asyncHandler(async (req, res, next) => {
        const header = req.headers.authorization || "";
        if (!header.startsWith("Bearer ")) throw new HttpError(401, "Please sign in.");
        let decoded;
        try {
          decoded = jwt.verify(header.slice(7), edgeEnv.JWT_SECRET);
        } catch {
          throw new HttpError(401, "Your session expired. Please sign in again.");
        }
        const user = await loadUser(decoded.user_id);
        if (!user || !user.is_active || user.role === "sk_official" && user.official_status !== "active") throw new HttpError(401, "This account is not active.");
        if (user.must_change_password && !allowMustChange) {
          const err = new HttpError(403, "You must change your temporary password first.");
          err.code = "PASSWORD_CHANGE_REQUIRED";
          throw err;
        }
        res.set("Cache-Control", "private, no-store");
        req.user = user;
        next();
      });
    }
    module.exports = { authenticate: build(false), authenticateLoose: build(true), loadUser };
  }
});

// src/middleware/rbac.js
var require_rbac = __commonJS({
  "src/middleware/rbac.js"(exports, module) {
    var { HttpError } = require_http();
    var authorize = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : next(new HttpError(403, `Access denied. Requires role: ${roles.join(" or ")}.`));
    module.exports = authorize;
  }
});

// dependency:multer
import dep10 from "npm:multer@2.5.0";
var require_multer = __commonJS({
  "dependency:multer"(exports, module) {
    module.exports = dep10;
  }
});

// dependency:path
import dep11 from "node:path";
var require_path = __commonJS({
  "dependency:path"(exports, module) {
    module.exports = dep11;
  }
});

// dependency:node:crypto
import dep12 from "node:crypto";
var require_node_crypto = __commonJS({
  "dependency:node:crypto"(exports, module) {
    module.exports = dep12;
  }
});

// src/middleware/upload.js
var require_upload = __commonJS({
  "src/middleware/upload.js"(exports, module) {
    var multer = require_multer();
    var path = require_path();
    var { randomUUID } = require_node_crypto();
    var { databaseFiles, uploadDir, removeFile } = require_fileStore();
    var { pool } = require_db();
    var memory = multer.memoryStorage();
    var postgresStorage = {
      _handleFile(req, file, callback) {
        memory._handleFile(req, file, (err, result) => {
          if (err) return callback(err);
          const filename = randomUUID() + path.extname(file.originalname).toLowerCase();
          pool.query("INSERT INTO uploaded_file (filename, contents) VALUES (?,?)", [filename, result.buffer]).then(() => callback(null, { filename, size: result.size }), callback);
        });
      },
      _removeFile(req, file, callback) {
        removeFile(file.filename).then(() => callback(null), callback);
      }
    };
    var storage = multer.diskStorage({
      destination: (req, file, cb) => cb(null, uploadDir),
      filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
      }
    });
    var ALLOWED = /\.(jpe?g|png|webp|pdf|docx?|xlsx?|pptx?|txt|zip)$/i;
    var upload = multer({
      storage: databaseFiles ? postgresStorage : storage,
      limits: { fileSize: (Number(edgeEnv.MAX_FILE_SIZE_MB) || 8) * 1024 * 1024 },
      fileFilter: (req, file, cb) => ALLOWED.test(file.originalname) ? cb(null, true) : cb(new Error("That file type is not allowed."))
    });
    module.exports = { upload, uploadDir };
  }
});

// dependency:bcryptjs
import dep13 from "npm:bcryptjs@2.4.3";
var require_bcryptjs = __commonJS({
  "dependency:bcryptjs"(exports, module) {
    module.exports = dep13;
  }
});

// src/utils/password.js
var require_password = __commonJS({
  "src/utils/password.js"(exports, module) {
    var { randomInt } = require_node_crypto();
    var bcrypt = require_bcryptjs();
    var hash = (plain) => bcrypt.hash(plain, 10);
    var compare = (plain, hashed) => bcrypt.compare(plain, hashed);
    function generatePassword(length = 16) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
      let out = "";
      for (let i = 0; i < length; i++) out += chars[randomInt(chars.length)];
      return out;
    }
    module.exports = { hash, compare, generatePassword };
  }
});

// src/controllers/authController.js
var require_authController = __commonJS({
  "src/controllers/authController.js"(exports, module) {
    var jwt = require_jsonwebtoken();
    var { pool } = require_db();
    var { loadUser } = require_auth();
    var { hash, compare } = require_password();
    var { HttpError, asyncHandler, blankToNull } = require_http();
    var sessionUser = (u) => ({
      user_id: u.user_id,
      full_name: u.full_name,
      email: u.email,
      phone_number: u.phone_number,
      role: u.role,
      must_change_password: !!u.must_change_password,
      official_id: u.official_id || void 0,
      youth_id: u.youth_id || void 0
    });
    var login = asyncHandler(async (req, res) => {
      const email = String(req.body.email || "").trim().toLowerCase();
      const password = String(req.body.password || "");
      if (!email || !password) throw new HttpError(400, "Enter your email and password.");
      const [rows] = await pool.query("SELECT * FROM Users WHERE email = ? LIMIT 1", [email]);
      const u = rows[0];
      if (!u || !await compare(password, u.password)) throw new HttpError(401, "Incorrect email or password.");
      if (!u.is_active) throw new HttpError(403, "This account has been deactivated.");
      if (req.body.role !== void 0 && req.body.role !== u.role) {
        throw new HttpError(403, "This account belongs to a different portal. Choose the role assigned by your SK office.");
      }
      const account = await loadUser(u.user_id);
      if (!account || !account.is_active || account.role === "sk_official" && account.official_status !== "active") {
        throw new HttpError(403, "This account is not active.");
      }
      await pool.query("UPDATE Users SET last_login_at = NOW() WHERE user_id = ?", [u.user_id]);
      const token = jwt.sign({ user_id: u.user_id, role: u.role }, edgeEnv.JWT_SECRET, { expiresIn: edgeEnv.JWT_EXPIRES_IN || "8h" });
      res.json({ token, user: sessionUser(account) });
    });
    var me = asyncHandler(async (req, res) => res.json(sessionUser(req.user)));
    var updateMe = asyncHandler(async (req, res) => {
      const name = blankToNull(req.body.full_name);
      if (req.body.full_name !== void 0 && !name) throw new HttpError(400, "Enter your full name.");
      await pool.query(
        "UPDATE Users SET full_name = COALESCE(?, full_name), phone_number = ? WHERE user_id = ?",
        [name, blankToNull(req.body.phone_number), req.user.user_id]
      );
      res.json(sessionUser(await loadUser(req.user.user_id)));
    });
    var changePassword = asyncHandler(async (req, res) => {
      const { current_password, new_password } = req.body;
      if (!current_password || !new_password) throw new HttpError(400, "Enter your current and new password.");
      if (String(new_password).length < 8) throw new HttpError(400, "The new password must be at least 8 characters.");
      if (new_password === current_password) throw new HttpError(400, "The new password must be different from the current one.");
      const [[u]] = await pool.query("SELECT password FROM Users WHERE user_id = ?", [req.user.user_id]);
      if (!await compare(current_password, u.password)) throw new HttpError(400, "Your current password is incorrect.");
      await pool.query("UPDATE Users SET password = ?, must_change_password = FALSE WHERE user_id = ?", [await hash(new_password), req.user.user_id]);
      res.json({ message: "Password updated.", user: sessionUser(await loadUser(req.user.user_id)) });
    });
    module.exports = { login, me, updateMe, changePassword };
  }
});

// src/utils/audit.js
var require_audit = __commonJS({
  "src/utils/audit.js"(exports, module) {
    var { pool } = require_db();
    async function audit(userId, action, entity = null, entityId = null, details = null) {
      try {
        await pool.query(
          "INSERT INTO Audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)",
          [userId || null, action, entity, entityId, details ? String(details).slice(0, 500) : null]
        );
      } catch (e) {
        console.error("[audit]", e.message);
      }
    }
    module.exports = { audit };
  }
});

// src/controllers/youthController.js
var require_youthController = __commonJS({
  "src/controllers/youthController.js"(exports, module) {
    var { pool, withTx } = require_db();
    var { hash, generatePassword } = require_password();
    var { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, blankToNull, requireFields } = require_http();
    var { audit } = require_audit();
    var YOUTH_SELECT = `
  SELECT y.*, u.email AS login_email, u.is_active AS account_active,
         (SELECT COUNT(*) FROM Event_attendance a WHERE a.youth_id = y.youth_id) AS events_attended,
         (SELECT COUNT(*) FROM Document_request d WHERE d.youth_id = y.youth_id AND d.status = 'pending') AS pending_requests
  FROM Youth_profile y LEFT JOIN Users u ON u.user_id = y.user_id`;
    function calcAge(birthdate) {
      if (!birthdate) return null;
      const b = new Date(birthdate);
      const t = /* @__PURE__ */ new Date();
      let age = t.getFullYear() - b.getFullYear();
      if (t.getMonth() < b.getMonth() || t.getMonth() === b.getMonth() && t.getDate() < b.getDate()) age--;
      return age;
    }
    var listYouth = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = [];
      const params = [];
      if (q.search) {
        where.push("(y.full_name LIKE ? OR y.contact_number LIKE ? OR y.email LIKE ?)");
        params.push(...Array(3).fill(`%${q.search}%`));
      }
      if (q.classification) {
        where.push("y.youth_classification = ?");
        params.push(q.classification);
      }
      if (q.purok_sitio) {
        where.push("y.purok_sitio = ?");
        params.push(q.purok_sitio);
      }
      if (q.sex) {
        where.push("y.sex = ?");
        params.push(q.sex);
      }
      if (q.status) {
        where.push("y.status = ?");
        params.push(q.status);
      }
      if (q.has_account === "1") where.push("y.user_id IS NOT NULL");
      if (q.has_account === "0") where.push("y.user_id IS NULL");
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Youth_profile y ${W}`, params);
      const [rows] = await pool.query(`${YOUTH_SELECT} ${W} ORDER BY y.full_name LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var getYouth = asyncHandler(async (req, res) => {
      const [[y]] = await pool.query(`${YOUTH_SELECT} WHERE y.youth_id = ?`, [req.params.id]);
      if (!y) throw new HttpError(404, "Youth profile not found.");
      const [applications] = await pool.query(
        `SELECT a.*, s.name AS scholarship_name FROM Scholarship_application a JOIN Scholarship s ON s.scholarship_id = a.scholarship_id WHERE a.youth_id = ? ORDER BY a.application_id DESC`,
        [y.youth_id]
      );
      const [requests] = await pool.query("SELECT * FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC", [y.youth_id]);
      res.json({ ...y, applications, document_requests: requests });
    });
    var getMe = asyncHandler(async (req, res) => {
      if (!req.user.youth_id) throw new HttpError(404, "No youth profile is linked to this account.");
      const [[y]] = await pool.query(`${YOUTH_SELECT} WHERE y.youth_id = ?`, [req.user.youth_id]);
      res.json(y);
    });
    function youthFields(b) {
      const age = b.birthdate ? calcAge(String(b.birthdate).slice(0, 10)) : b.age ? Number(b.age) : null;
      return [
        b.full_name.trim(),
        blankToNull(b.birthdate),
        age,
        b.sex || null,
        b.civil_status || "Single",
        blankToNull(b.purok_sitio),
        blankToNull(b.contact_number),
        blankToNull(b.email),
        b.youth_classification || "In-School Youth",
        b.educational_attainment || "High School",
        !!b.is_registered_sk_voter,
        !!b.is_registered_national_voter,
        !!b.has_voted_last_election,
        !!b.attended_kk_assembly
      ];
    }
    var createYouth = asyncHandler(async (req, res) => {
      requireFields(req.body, ["full_name"]);
      const [r] = await pool.query(
        `INSERT INTO Youth_profile (full_name, birthdate, age, sex, civil_status, purok_sitio, contact_number, email,
       youth_classification, educational_attainment, is_registered_sk_voter, is_registered_national_voter, has_voted_last_election, attended_kk_assembly, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...youthFields(req.body), req.user.user_id]
      );
      await audit(req.user.user_id, "youth.create", "Youth_profile", r.insertId, req.body.full_name);
      res.status(201).json({ youth_id: r.insertId });
    });
    var importYouth = asyncHandler(async (req, res) => {
      const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
      if (!rows.length) throw new HttpError(400, "No rows to import.");
      if (rows.length > 200) throw new HttpError(400, "Send at most 200 rows per request.");
      const created = [];
      const skipped = [];
      for (const [i, row] of rows.entries()) {
        try {
          if (!row.full_name) throw new HttpError(400, "Missing name.");
          const [r] = await pool.query(
            `INSERT INTO Youth_profile (full_name, birthdate, age, sex, purok_sitio, contact_number, youth_classification, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              row.full_name.trim(),
              blankToNull(row.birthdate),
              row.age ? Number(row.age) : calcAge(row.birthdate),
              row.sex || null,
              blankToNull(row.purok_sitio),
              blankToNull(row.contact_number),
              row.youth_classification || "In-School Youth",
              req.user.user_id
            ]
          );
          created.push({ youth_id: r.insertId, full_name: row.full_name });
        } catch (e) {
          skipped.push({ index: row._row ?? i, full_name: row.full_name, reason: e.message });
        }
      }
      if (created.length) await audit(req.user.user_id, "youth.import", "Youth_profile", null, `${created.length} created, ${skipped.length} skipped`);
      res.status(201).json({ created, skipped });
    });
    var updateYouth = asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const [[y]] = await pool.query("SELECT youth_id FROM Youth_profile WHERE youth_id = ?", [id]);
      if (!y) throw new HttpError(404, "Youth profile not found.");
      requireFields(req.body, ["full_name"]);
      await pool.query(
        `UPDATE Youth_profile SET full_name=?, birthdate=?, age=?, sex=?, civil_status=?, purok_sitio=?, contact_number=?, email=?,
       youth_classification=?, educational_attainment=?, is_registered_sk_voter=?, is_registered_national_voter=?, has_voted_last_election=?, attended_kk_assembly=?
     WHERE youth_id = ?`,
        [...youthFields(req.body), id]
      );
      await audit(req.user.user_id, "youth.update", "Youth_profile", id, req.body.full_name);
      res.json({ message: "Profile updated." });
    });
    var setYouthStatus = asyncHandler(async (req, res) => {
      const { status } = req.body;
      if (!["active", "inactive"].includes(status)) throw new HttpError(400, "Invalid status.");
      const [r] = await pool.query("UPDATE Youth_profile SET status = ? WHERE youth_id = ?", [status, req.params.id]);
      if (!r.affectedRows) throw new HttpError(404, "Youth profile not found.");
      res.json({ message: "Status updated." });
    });
    async function createYouthAccount(conn, id, credentials, createdBy) {
      const [[y]] = await conn.query("SELECT * FROM Youth_profile WHERE youth_id = ? FOR UPDATE", [id]);
      if (!y) throw new HttpError(404, "Youth profile not found.");
      if (y.user_id) throw new HttpError(409, "This youth already has a login account.");
      const email = String(credentials.email || y.email || "").trim().toLowerCase();
      if (!isAccountEmail(email)) throw new HttpError(400, "Enter a valid email for this account.");
      const [dup] = await conn.query("SELECT user_id FROM Users WHERE email = ?", [email]);
      if (dup.length) throw new HttpError(409, `An account with ${email} already exists.`);
      const temp = credentials.password || generatePassword();
      const [u] = await conn.query(
        `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, 'youth', TRUE, ?)`,
        [y.full_name, email, y.contact_number, await hash(temp), createdBy]
      );
      await conn.query("UPDATE Youth_profile SET user_id = ?, email = ? WHERE youth_id = ?", [u.insertId, email, id]);
      return { user_id: u.insertId, email, temp_password: temp };
    }
    var createAccountForYouth = asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const out = await withTx((conn) => createYouthAccount(conn, id, req.body, req.user.user_id));
      await audit(req.user.user_id, "youth.create_account", "Youth_profile", id, out.email);
      res.status(201).json(out);
    });
    var listPuroks = asyncHandler(async (req, res) => {
      const [rows] = await pool.query("SELECT DISTINCT purok_sitio FROM Youth_profile WHERE purok_sitio IS NOT NULL AND purok_sitio <> '' ORDER BY purok_sitio");
      res.json(rows.map((r) => r.purok_sitio));
    });
    module.exports = { listYouth, getYouth, getMe, createYouth, importYouth, updateYouth, setYouthStatus, createAccountForYouth, createYouthAccount, listPuroks };
  }
});

// src/controllers/usersController.js
var require_usersController = __commonJS({
  "src/controllers/usersController.js"(exports, module) {
    var { pool, withTx } = require_db();
    var { hash, generatePassword } = require_password();
    var { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, DEMO_EMAIL_SUFFIX, blankToNull, requireFields } = require_http();
    var { audit } = require_audit();
    var { createYouthAccount } = require_youthController();
    async function createOfficialAccount(conn, { full_name, email, phone_number, term_id, position, committee, purok_sitio, password }, createdBy) {
      const em = String(email).trim().toLowerCase();
      if (!isAccountEmail(em)) throw new HttpError(400, "Enter a valid email.");
      const [dup] = await conn.query("SELECT user_id FROM Users WHERE email = ?", [em]);
      if (dup.length) throw new HttpError(409, `An account with ${em} already exists.`);
      const temp = password || generatePassword();
      const [u] = await conn.query(
        `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, 'sk_official', TRUE, ?)`,
        [full_name.trim(), em, blankToNull(phone_number), await hash(temp), createdBy || null]
      );
      const [o] = await conn.query(
        "INSERT INTO Sk_official (user_id, term_id, position, committee, purok_sitio, date_assumed) VALUES (?, ?, ?, ?, ?, CURRENT_DATE)",
        [u.insertId, term_id || null, position || "SK Kagawad", blankToNull(committee), blankToNull(purok_sitio)]
      );
      return { user_id: u.insertId, official_id: o.insertId, email: em, temp_password: temp };
    }
    var createOfficial = asyncHandler(async (req, res) => {
      requireFields(req.body, ["full_name", "email"]);
      const out = await withTx((conn) => createOfficialAccount(conn, req.body, req.user.user_id));
      await audit(req.user.user_id, "official.create", "Sk_official", out.official_id, req.body.email);
      res.status(201).json(out);
    });
    var createMemberAccounts = (includeAdmin) => asyncHandler(async (req, res) => {
      const { official, youth, administrator } = req.body;
      requireFields(official || {}, ["full_name", "email"]);
      requireFields(youth || {}, ["youth_id", "email"]);
      if (includeAdmin) requireFields(administrator || {}, ["full_name", "email"]);
      const admin = req.user.user_id;
      const accounts = await withTx(async (conn) => {
        const staffAccount = await createOfficialAccount(conn, {
          full_name: official.full_name,
          email: official.email,
          position: "SK Member"
        }, admin);
        const youthAccount = await createYouthAccount(conn, youth.youth_id, { email: youth.email }, admin);
        const accounts2 = { official: staffAccount, youth: youthAccount };
        if (includeAdmin) {
          accounts2.administrator = await insertAdminAccount(conn, {
            full_name: administrator.full_name,
            email: administrator.email
          }, admin);
        }
        return accounts2;
      });
      await audit(admin, "official.create", "Sk_official", accounts.official.official_id, accounts.official.email);
      await audit(admin, "youth.create_account", "Youth_profile", youth.youth_id, accounts.youth.email);
      if (includeAdmin) await audit(admin, "admin.create", "Users", accounts.administrator.user_id, accounts.administrator.email);
      res.set("Cache-Control", "no-store").status(201).json(accounts);
    });
    async function insertAdminAccount(conn, { full_name, email, phone_number, password }, createdBy, role = "super_admin") {
      const em = String(email).trim().toLowerCase();
      if (!isAccountEmail(em)) throw new HttpError(400, "Enter a valid account email.");
      const temp = password || generatePassword();
      const [r] = await conn.query(
        `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, ?, TRUE, ?)`,
        [full_name.trim(), em, blankToNull(phone_number), await hash(temp), role, createdBy]
      );
      return { user_id: r.insertId, email: em, temp_password: temp };
    }
    var createSystemUser = (role) => asyncHandler(async (req, res) => {
      requireFields(req.body, ["full_name", "email"]);
      const account = await insertAdminAccount(pool, req.body, req.user.user_id, role);
      await audit(req.user.user_id, role + ".create", "Users", account.user_id, account.email);
      res.set("Cache-Control", "no-store").status(201).json(account);
    });
    var createAdmin = createSystemUser("super_admin");
    var createCoordinator = createSystemUser("coordinator");
    var createBarangay = createSystemUser("barangay");
    var team = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(
        `SELECT o.official_id, u.full_name, o.position, o.committee,
      (SELECT COUNT(*) FROM Program_project p WHERE p.lead_official_id=o.official_id AND p.status='ongoing') AS projects,
      (SELECT COUNT(*) FROM Event e WHERE e.created_by=u.user_id AND e.event_date>=CURRENT_DATE AND e.status IN ('planned','ongoing')) AS events
     FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
     WHERE u.role='sk_official' AND u.is_active=TRUE AND o.status='active' ORDER BY u.full_name`
      );
      res.json(rows);
    });
    var assignCommittee = asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const committee = typeof req.body.committee === "string" ? req.body.committee.trim() : "";
      if (!Number.isSafeInteger(id) || !committee || committee.length > 100)
        throw new HttpError(400, "Choose a member and enter a committee of up to 100 characters.");
      await withTx(async (conn) => {
        const [[member]] = await conn.query(
          `SELECT o.user_id FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
       WHERE o.official_id=? AND o.status='active' AND u.role='sk_official' AND u.is_active=TRUE FOR UPDATE`,
          [id]
        );
        if (!member) throw new HttpError(404, "Active SK member not found.");
        await conn.query("UPDATE Sk_official SET committee=? WHERE official_id=?", [committee, id]);
        await conn.query(
          "INSERT INTO Notifications (user_id,title,message) VALUES (?,?,?)",
          [member.user_id, "Committee assignment", "Your SK committee assignment was recorded for " + committee + "."]
        );
      });
      await audit(req.user.user_id, "committee.assign", "Sk_official", id, committee);
      res.json({ committee });
    });
    var listUsers = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const role = req.query.role || "sk_official";
      const where = role === "all" ? ["u.role IN ('sk_official','super_admin','coordinator','barangay')"] : ["u.role = ?"];
      const params = role === "all" ? [] : [role];
      where.push("u.email NOT LIKE ?");
      params.push(`%${DEMO_EMAIL_SUFFIX}`);
      if (req.query.search) {
        where.push("(u.full_name LIKE ? OR u.email LIKE ?)");
        params.push(`%${req.query.search}%`, `%${req.query.search}%`);
      }
      if (req.query.active === "1" || req.query.active === "0") {
        where.push("u.is_active = ?");
        params.push(Number(req.query.active));
      }
      const from = `FROM Users u LEFT JOIN Sk_official o ON o.user_id = u.user_id WHERE ${where.join(" AND ")}`;
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from}`, params);
      const [rows] = await pool.query(
        `SELECT u.user_id, u.full_name, u.email, u.phone_number, u.role, u.is_active, u.last_login_at, u.created_at,
            o.official_id, o.position, o.committee, o.purok_sitio, o.status AS official_status
     ${from} ORDER BY u.full_name LIMIT ? OFFSET ?`,
        [...params, pg.limit, pg.offset]
      );
      res.json(pageResult(rows, total, pg));
    });
    var updateUser = asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const [[u]] = await pool.query("SELECT * FROM Users WHERE user_id = ?", [id]);
      if (!u || u.email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX)) throw new HttpError(404, "User not found.");
      if (id === req.user.user_id && req.body.is_active === false) throw new HttpError(400, "You cannot deactivate your own account.");
      const b = req.body;
      if (b.email !== void 0 && !isAccountEmail(String(b.email).trim())) throw new HttpError(400, "Enter a valid email.");
      await withTx(async (conn) => {
        await conn.query(
          "UPDATE Users SET full_name = ?, email = ?, phone_number = ?, is_active = ? WHERE user_id = ?",
          [
            b.full_name ? b.full_name.trim() : u.full_name,
            b.email ? b.email.trim().toLowerCase() : u.email,
            b.phone_number !== void 0 ? blankToNull(b.phone_number) : u.phone_number,
            b.is_active !== void 0 ? !!b.is_active : u.is_active,
            id
          ]
        );
        if (u.role === "sk_official" && (b.position !== void 0 || b.committee !== void 0 || b.purok_sitio !== void 0)) {
          await conn.query(
            "UPDATE Sk_official SET position = COALESCE(?, position), committee = ?, purok_sitio = ? WHERE user_id = ?",
            [b.position || null, blankToNull(b.committee), blankToNull(b.purok_sitio), id]
          );
        }
      });
      await audit(req.user.user_id, b.is_active === false ? "user.deactivate" : "user.update", "Users", id, u.email);
      res.json({ message: "Account updated." });
    });
    var resetPassword = asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const [[u]] = await pool.query("SELECT user_id, email FROM Users WHERE user_id = ?", [id]);
      if (!u || u.email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX)) throw new HttpError(404, "User not found.");
      const temp = req.body.password || generatePassword();
      await pool.query("UPDATE Users SET password = ?, must_change_password = TRUE WHERE user_id = ?", [await hash(temp), id]);
      await audit(req.user.user_id, "user.reset_password", "Users", id, u.email);
      res.json({ email: u.email, temp_password: temp });
    });
    module.exports = { team, assignCommittee, createCoordinator, createBarangay, createOfficial, createMemberPair: createMemberAccounts(false), createRoleAccounts: createMemberAccounts(true), createAdmin, listUsers, updateUser, resetPassword, createOfficialAccount, insertAdminAccount };
  }
});

// src/utils/schedule.js
var require_schedule = __commonJS({
  "src/utils/schedule.js"(exports, module) {
    var { HttpError } = require_http();
    function checkDate(value) {
      if (!value) return;
      const date = /* @__PURE__ */ new Date(value + "T00:00:00Z");
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new HttpError(400, "Enter a valid calendar date.");
      }
    }
    function validateTerm({ start_date, end_date }) {
      checkDate(start_date);
      checkDate(end_date);
      if (start_date && end_date && end_date < start_date) throw new HttpError(400, "Term end must be on or after its start.");
    }
    function eventSchedule(b) {
      checkDate(b.event_date);
      const time = (value) => {
        if (!value) return null;
        if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value)) throw new HttpError(400, "Enter a valid event time.");
        return value.length === 5 ? value + ":00" : value;
      };
      const start = time(b.start_time), end = time(b.end_time);
      if (start && end && end <= start) throw new HttpError(400, "End time must be after the start time.");
      const budget = Number(b.budget_allocated || 0);
      if (!Number.isFinite(budget) || budget < 0) throw new HttpError(400, "Enter a non-negative event budget.");
      return { start, end, budget };
    }
    module.exports = { validateTerm, eventSchedule };
  }
});

// src/utils/notify.js
var require_notify = __commonJS({
  "src/utils/notify.js"(exports, module) {
    var { pool } = require_db();
    var io = null;
    var setIo = (instance) => {
      io = instance;
    };
    async function notify(userId, { title, message, type = "info", link = null }, conn = pool) {
      if (!userId) return;
      await conn.query("INSERT INTO Notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)", [userId, title, message, type, link]);
      if (io) io.to(`user:${userId}`).emit("notification", { title, message, type, link });
    }
    async function notifyAdmins(payload, conn = pool) {
      const [rows] = await conn.query("SELECT user_id FROM Users WHERE role IN ('super_admin','sk_official') AND is_active = TRUE");
      for (const r of rows) await notify(r.user_id, payload, conn);
    }
    module.exports = { notify, notifyAdmins, setIo };
  }
});

// src/controllers/eventsController.js
var require_eventsController = __commonJS({
  "src/controllers/eventsController.js"(exports, module) {
    var { eventSchedule } = require_schedule();
    var { isPostgres, pool, withTx } = require_db();
    var { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require_http();
    var { audit } = require_audit();
    var { notify } = require_notify();
    var EVENT_SELECT = `
  SELECT e.*, t.term_name, c.capacity,
    (SELECT COUNT(*) FROM Event_waitlist w WHERE w.event_id=e.event_id) AS waitlist_count,
    (SELECT COUNT(*) FROM Event_attendance a WHERE a.event_id = e.event_id) AS attendee_count,
    (SELECT COUNT(*) FROM Event_registration r WHERE r.event_id = e.event_id) AS registration_count,
    (e.event_date >= CURRENT_DATE AND e.status IN ('planned', 'ongoing')) AS registration_open
  FROM Event e LEFT JOIN Sk_term t ON t.term_id = e.term_id
  LEFT JOIN Event_capacity c ON c.event_id = e.event_id`;
    var listEvents = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = [];
      const params = [];
      if (q.search) {
        where.push("e.title LIKE ?");
        params.push(`%${q.search}%`);
      }
      if (q.status) {
        where.push("e.status = ?");
        params.push(q.status);
      }
      if (q.category) {
        where.push("e.category = ?");
        params.push(q.category);
      }
      if (q.from) {
        where.push("e.event_date >= ?");
        params.push(q.from);
      }
      if (q.to) {
        where.push("e.event_date <= ?");
        params.push(q.to);
      }
      if (q.upcoming === "1") where.push("e.event_date >= CURRENT_DATE AND e.status IN ('planned','ongoing')");
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Event e ${W}`, params);
      const direction = q.upcoming === "1" ? "ASC" : "DESC";
      const [rows] = await pool.query(`${EVENT_SELECT} ${W} ORDER BY e.event_date ${direction}, e.start_time, e.event_id LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var getEvent = asyncHandler(async (req, res) => {
      const [[e]] = await pool.query(`${EVENT_SELECT} WHERE e.event_id = ?`, [req.params.id]);
      if (!e) throw new HttpError(404, "Event not found.");
      if (req.user.role === "youth") {
        const [[registration]] = await pool.query("SELECT 1 FROM Event_registration WHERE event_id = ? AND youth_id = ?", [e.event_id, req.user.youth_id ?? null]);
        const [[queued]] = await pool.query("SELECT 1 FROM Event_waitlist WHERE event_id = ? AND youth_id = ?", [e.event_id, req.user.youth_id ?? null]);
        return res.json({ ...e, registered: !!registration, waitlisted: !!queued });
      }
      const [registrations] = await pool.query(
        `SELECT y.youth_id, y.full_name FROM Event_registration r
     JOIN Youth_profile y ON y.youth_id = r.youth_id WHERE r.event_id = ? ORDER BY y.full_name, y.youth_id`,
        [e.event_id]
      );
      const [attendees] = await pool.query(
        `SELECT a.attendance_id, a.attended_at, y.youth_id, y.full_name, y.purok_sitio
     FROM Event_attendance a JOIN Youth_profile y ON y.youth_id = a.youth_id WHERE a.event_id = ? ORDER BY y.full_name`,
        [e.event_id]
      );
      res.json({ ...e, attendees, registrations });
    });
    async function openEvent(conn, id) {
      const [[event]] = await conn.query(
        "SELECT e.title, c.capacity, (e.event_date >= CURRENT_DATE AND e.status IN ('planned','ongoing')) AS registration_open FROM Event e LEFT JOIN Event_capacity c ON c.event_id=e.event_id WHERE e.event_id=? FOR UPDATE" + (isPostgres ? " OF e" : ""),
        [id]
      );
      return event;
    }
    async function registrationCount(conn, id) {
      const [[row]] = await conn.query("SELECT COUNT(*) AS total FROM Event_registration WHERE event_id=?", [id]);
      return Number(row.total);
    }
    async function promoteWaitlist(conn, id, event) {
      if (!event.registration_open) return [];
      const spaces = event.capacity == null ? null : event.capacity - await registrationCount(conn, id);
      if (spaces !== null && spaces <= 0) return [];
      const [rows] = await conn.query(
        `SELECT w.youth_id,y.user_id FROM Event_waitlist w JOIN Youth_profile y ON y.youth_id=w.youth_id
     JOIN Users u ON u.user_id=y.user_id
     WHERE w.event_id=? AND y.status='active' AND u.is_active=TRUE ORDER BY w.waitlist_id`,
        [id]
      );
      const selected = spaces === null ? rows : rows.slice(0, spaces);
      for (const member of selected) {
        await conn.query("INSERT INTO Event_registration (event_id,youth_id) VALUES (?,?)", [id, member.youth_id]);
        await conn.query("DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?", [id, member.youth_id]);
      }
      return selected.map((member) => member.user_id);
    }
    async function notifyPromoted(users, title) {
      await Promise.allSettled(users.map((user) => notify(user, {
        title: "Your event spot is confirmed",
        message: title,
        type: "event",
        link: "/events"
      })));
    }
    var setRegistration = asyncHandler(async (req, res) => {
      const youthId = req.user.youth_id;
      if (!youthId) throw new HttpError(403, "This account needs a youth profile.");
      const eventId = Number(req.params.id);
      const wantsSpot = req.method === "POST";
      const result = await withTx(async (conn) => {
        const event = await openEvent(conn, eventId);
        if (!event) throw new HttpError(404, "Event not found.");
        if (!event.registration_open) throw new HttpError(409, "Registration is closed for this event.");
        if (!wantsSpot) {
          await conn.query("DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?", [eventId, youthId]);
          await conn.query("DELETE FROM Event_registration WHERE event_id=? AND youth_id=?", [eventId, youthId]);
          return { registered: false, waitlisted: false, promoted: await promoteWaitlist(conn, eventId, event), title: event.title };
        }
        const [[profile]] = await conn.query("SELECT status FROM Youth_profile WHERE youth_id = ? FOR UPDATE", [youthId]);
        if (profile?.status !== "active") throw new HttpError(403, "Only active youth profiles can register.");
        const promoted = await promoteWaitlist(conn, eventId, event);
        const [[existing]] = await conn.query("SELECT 1 FROM Event_registration WHERE event_id=? AND youth_id=?", [eventId, youthId]);
        if (existing) return { registered: true, waitlisted: false, promoted, title: event.title };
        const full = event.capacity !== null && await registrationCount(conn, eventId) >= event.capacity;
        if (full) {
          await conn.query("INSERT INTO Event_waitlist (event_id,youth_id) VALUES (?,?) " + (isPostgres ? "ON CONFLICT (event_id, youth_id) DO NOTHING" : "ON DUPLICATE KEY UPDATE waitlist_id=waitlist_id"), [eventId, youthId]);
        } else {
          await conn.query("INSERT INTO Event_registration (event_id,youth_id) VALUES (?,?)", [eventId, youthId]);
          await conn.query("DELETE FROM Event_waitlist WHERE event_id=? AND youth_id=?", [eventId, youthId]);
        }
        return { registered: !full, waitlisted: full, promoted, title: event.title };
      });
      await notifyPromoted(result.promoted, result.title);
      res.json({ registered: result.registered, waitlisted: result.waitlisted });
    });
    async function saveCapacity(conn, id, value) {
      if (value === void 0) return;
      if (value === null || value === "") {
        await conn.query("DELETE FROM Event_capacity WHERE event_id=?", [id]);
        return;
      }
      const capacity = Number(value);
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1e5) {
        throw new HttpError(400, "Capacity must be a whole number from 1 to 100,000.");
      }
      if (capacity < await registrationCount(conn, id)) throw new HttpError(409, "Capacity cannot be lower than the number already signed up.");
      await conn.query(
        "INSERT INTO Event_capacity (event_id, capacity) VALUES (?,?) " + (isPostgres ? "ON CONFLICT (event_id) DO UPDATE SET capacity=?" : "ON DUPLICATE KEY UPDATE capacity=?"),
        [id, capacity, capacity]
      );
    }
    function fields(b) {
      const { start, end, budget } = eventSchedule(b);
      return [
        blankToNull(b.term_id),
        b.title.trim(),
        blankToNull(b.description),
        b.category || "Other",
        blankToNull(b.venue),
        b.event_date,
        start,
        end,
        budget
      ];
    }
    var createEvent = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title", "event_date"]);
      const eventId = await withTx(async (conn) => {
        const [row] = await conn.query(
          `INSERT INTO Event (term_id, title, description, category, venue, event_date, start_time, end_time, budget_allocated, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [...fields(req.body), req.user.user_id]
        );
        await saveCapacity(conn, row.insertId, req.body.capacity);
        return row.insertId;
      });
      await audit(req.user.user_id, "event.create", "Event", eventId, req.body.title);
      res.status(201).json({ event_id: eventId });
    });
    var updateEvent = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title", "event_date"]);
      const id = Number(req.params.id);
      const result = await withTx(async (conn) => {
        const [row] = await conn.query(
          `UPDATE Event SET term_id=?, title=?, description=?, category=?, venue=?, event_date=?, start_time=?, end_time=?, budget_allocated=?,
         status = COALESCE(?, status) WHERE event_id = ?`,
          [...fields(req.body), ["planned", "ongoing", "completed", "cancelled"].includes(req.body.status) ? req.body.status : null, id]
        );
        if (!row.affectedRows) throw new HttpError(404, "Event not found.");
        await saveCapacity(conn, id, req.body.capacity);
        const event = await openEvent(conn, id);
        return { title: event.title, promoted: await promoteWaitlist(conn, id, event) };
      });
      await notifyPromoted(result.promoted, result.title);
      await audit(req.user.user_id, "event.update", "Event", Number(req.params.id), req.body.title);
      res.json({ message: "Event updated." });
    });
    var markAttendance = asyncHandler(async (req, res) => {
      const ids = Array.isArray(req.body.youth_ids) ? req.body.youth_ids : [];
      if (!ids.length) throw new HttpError(400, "Select at least one youth.");
      let marked = 0;
      for (const yid of ids) {
        try {
          await pool.query("INSERT INTO Event_attendance (event_id, youth_id) VALUES (?, ?)", [req.params.id, yid]);
          marked++;
        } catch (e) {
          if (e.code !== "ER_DUP_ENTRY") throw e;
        }
      }
      res.json({ marked });
    });
    var removeAttendance = asyncHandler(async (req, res) => {
      await pool.query("DELETE FROM Event_attendance WHERE event_id = ? AND youth_id = ?", [req.params.id, req.params.youthId]);
      res.json({ message: "Removed." });
    });
    module.exports = { listEvents, getEvent, setRegistration, createEvent, updateEvent, markAttendance, removeAttendance };
  }
});

// src/controllers/budgetController.js
var require_budgetController = __commonJS({
  "src/controllers/budgetController.js"(exports, module) {
    var { pool } = require_db();
    var { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require_http();
    var { audit } = require_audit();
    function amount(value, allowZero = false) {
      const raw = String(value ?? "").trim() || (allowZero ? "0" : "");
      if (!/^\d{1,10}(\.\d{1,2})?$/.test(raw) || !allowZero && !Number(raw)) {
        throw new HttpError(400, "Enter a " + (allowZero ? "non-negative" : "positive") + " amount with up to two decimal places.");
      }
      return Number(raw);
    }
    var listCategories = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(
        `SELECT c.*, t.term_name,
       (SELECT COALESCE(SUM(amount),0) FROM Budget_transaction tx WHERE tx.category_id = c.category_id AND tx.type='expense') AS spent
     FROM Budget_category c LEFT JOIN Sk_term t ON t.term_id = c.term_id ORDER BY c.category_id DESC`
      );
      res.json(rows);
    });
    var createCategory = asyncHandler(async (req, res) => {
      requireFields(req.body, ["category_name"]);
      const [r] = await pool.query(
        "INSERT INTO Budget_category (term_id, category_name, allocated_amount) VALUES (?, ?, ?)",
        [req.body.term_id || null, req.body.category_name.trim(), amount(req.body.allocated_amount, true)]
      );
      await audit(req.user.user_id, "budget_category.create", "Budget_category", r.insertId, req.body.category_name);
      res.status(201).json({ category_id: r.insertId });
    });
    var updateCategory = asyncHandler(async (req, res) => {
      requireFields(req.body, ["category_name"]);
      const [r] = await pool.query(
        "UPDATE Budget_category SET category_name = ?, allocated_amount = ? WHERE category_id = ?",
        [req.body.category_name.trim(), amount(req.body.allocated_amount, true), req.params.id]
      );
      if (!r.affectedRows) throw new HttpError(404, "Category not found.");
      res.json({ message: "Category updated." });
    });
    var TX_SELECT = `
  SELECT tx.*, c.category_name, e.title AS event_title, p.title AS project_title, u.full_name AS recorded_by_name
  FROM Budget_transaction tx
  LEFT JOIN Budget_category c ON c.category_id = tx.category_id
  LEFT JOIN Event e ON e.event_id = tx.event_id
  LEFT JOIN Program_project p ON p.project_id = tx.project_id
  LEFT JOIN Users u ON u.user_id = tx.recorded_by`;
    var listTransactions = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = [];
      const params = [];
      if (q.type) {
        where.push("tx.type = ?");
        params.push(q.type);
      }
      if (q.category_id) {
        where.push("tx.category_id = ?");
        params.push(q.category_id);
      }
      if (q.from) {
        where.push("tx.transaction_date >= ?");
        params.push(q.from);
      }
      if (q.to) {
        where.push("tx.transaction_date <= ?");
        params.push(q.to);
      }
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Budget_transaction tx ${W}`, params);
      const [[sum]] = await pool.query(
        `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS total_income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS total_expense
     FROM Budget_transaction tx ${W}`,
        params
      );
      const [rows] = await pool.query(`${TX_SELECT} ${W} ORDER BY tx.transaction_date DESC, tx.transaction_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
      res.json({ ...pageResult(rows, total, pg), summary: sum });
    });
    var createTransaction = asyncHandler(async (req, res) => {
      requireFields(req.body, ["type", "amount", "description", "transaction_date"]);
      if (!["income", "expense"].includes(req.body.type)) throw new HttpError(400, "type must be 'income' or 'expense'.");
      const [r] = await pool.query(
        `INSERT INTO Budget_transaction (category_id, event_id, project_id, type, amount, description, transaction_date, receipt_path, recorded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.body.category_id || null,
          req.body.event_id || null,
          req.body.project_id || null,
          req.body.type,
          amount(req.body.amount),
          req.body.description.trim(),
          req.body.transaction_date,
          uploadUrl(req.file),
          req.user.user_id
        ]
      );
      await audit(req.user.user_id, "transaction.create", "Budget_transaction", r.insertId, `${req.body.type} ${req.body.amount}`);
      res.status(201).json({ transaction_id: r.insertId });
    });
    var deleteTransaction = asyncHandler(async (req, res) => {
      const [r] = await pool.query("DELETE FROM Budget_transaction WHERE transaction_id = ?", [req.params.id]);
      if (!r.affectedRows) throw new HttpError(404, "Transaction not found.");
      await audit(req.user.user_id, "transaction.delete", "Budget_transaction", Number(req.params.id));
      res.json({ message: "Deleted." });
    });
    module.exports = { listCategories, createCategory, updateCategory, listTransactions, createTransaction, deleteTransaction };
  }
});

// src/controllers/programsController.js
var require_programsController = __commonJS({
  "src/controllers/programsController.js"(exports, module) {
    var { pool } = require_db();
    var { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require_http();
    var { audit } = require_audit();
    var listLeads = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(`SELECT o.official_id, u.full_name, o.committee
    FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
    WHERE o.status='active' AND u.is_active=TRUE AND u.role='sk_official' ORDER BY u.full_name`);
      res.json(rows);
    });
    var PROJECT_SELECT = `
  SELECT p.*, t.term_name, u.full_name AS lead_official_name,
    (SELECT COALESCE(SUM(amount),0) FROM Budget_transaction tx WHERE tx.project_id = p.project_id AND tx.type='expense') AS spent
  FROM Program_project p
  LEFT JOIN Sk_term t ON t.term_id = p.term_id
  LEFT JOIN Sk_official o ON o.official_id = p.lead_official_id
  LEFT JOIN Users u ON u.user_id = o.user_id`;
    var listProjects = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = [];
      const params = [];
      if (q.search) {
        where.push("p.title LIKE ?");
        params.push(`%${q.search}%`);
      }
      if (q.status) {
        where.push("p.status = ?");
        params.push(q.status);
      }
      if (q.category) {
        where.push("p.category = ?");
        params.push(q.category);
      }
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Program_project p ${W}`, params);
      const [rows] = await pool.query(`${PROJECT_SELECT} ${W} ORDER BY p.project_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var getProject = asyncHandler(async (req, res) => {
      const [[p]] = await pool.query(`${PROJECT_SELECT} WHERE p.project_id = ?`, [req.params.id]);
      if (!p) throw new HttpError(404, "Project not found.");
      if (req.user.role !== "sk_official") return res.json({ ...p, transactions: [] });
      const [transactions] = await pool.query("SELECT * FROM Budget_transaction WHERE project_id = ? ORDER BY transaction_date DESC", [p.project_id]);
      res.json({ ...p, transactions });
    });
    function fields(b) {
      return [
        blankToNull(b.term_id),
        b.title.trim(),
        blankToNull(b.description),
        b.category || "Social Inclusion",
        blankToNull(b.target_beneficiaries),
        Number(b.budget_allocated) || 0,
        blankToNull(b.start_date),
        blankToNull(b.end_date),
        blankToNull(b.lead_official_id)
      ];
    }
    var createProject = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title"]);
      const [r] = await pool.query(
        `INSERT INTO Program_project (term_id, title, description, category, target_beneficiaries, budget_allocated, start_date, end_date, lead_official_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        fields(req.body)
      );
      await audit(req.user.user_id, "project.create", "Program_project", r.insertId, req.body.title);
      res.status(201).json({ project_id: r.insertId });
    });
    var updateProject = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title"]);
      const [r] = await pool.query(
        `UPDATE Program_project SET term_id=?, title=?, description=?, category=?, target_beneficiaries=?, budget_allocated=?, start_date=?, end_date=?, lead_official_id=?,
       status = COALESCE(?, status) WHERE project_id = ?`,
        [...fields(req.body), ["proposed", "ongoing", "completed", "cancelled"].includes(req.body.status) ? req.body.status : null, req.params.id]
      );
      if (!r.affectedRows) throw new HttpError(404, "Project not found.");
      await audit(req.user.user_id, "project.update", "Program_project", Number(req.params.id), req.body.title);
      res.json({ message: "Project updated." });
    });
    module.exports = { listLeads, listProjects, getProject, createProject, updateProject };
  }
});

// src/controllers/scholarshipsController.js
var require_scholarshipsController = __commonJS({
  "src/controllers/scholarshipsController.js"(exports, module) {
    var path = require_node_path();
    var { downloadFile } = require_fileStore();
    var { pool, withTx } = require_db();
    var { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require_http();
    var { notify, notifyAdmins } = require_notify();
    var { audit } = require_audit();
    var listScholarships = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(
        `SELECT s.*, t.term_name, (s.application_deadline < CURRENT_DATE) AS expired, (SELECT COUNT(*) FROM Scholarship_application a WHERE a.scholarship_id = s.scholarship_id) AS applicants,
       (SELECT COUNT(*) FROM Scholarship_application a WHERE a.scholarship_id = s.scholarship_id AND a.status IN ('approved','disbursed')) AS approved_count
     FROM Scholarship s LEFT JOIN Sk_term t ON t.term_id = s.term_id ORDER BY s.scholarship_id DESC`
      );
      res.json(rows);
    });
    function fields(b) {
      return [
        blankToNull(b.term_id),
        b.name.trim(),
        blankToNull(b.description),
        Number(b.slots) || 0,
        Number(b.amount_per_slot) || 0,
        blankToNull(b.requirements),
        blankToNull(b.application_deadline)
      ];
    }
    var createScholarship = asyncHandler(async (req, res) => {
      requireFields(req.body, ["name"]);
      const [r] = await pool.query(
        "INSERT INTO Scholarship (term_id, name, description, slots, amount_per_slot, requirements, application_deadline) VALUES (?, ?, ?, ?, ?, ?, ?)",
        fields(req.body)
      );
      await audit(req.user.user_id, "scholarship.create", "Scholarship", r.insertId, req.body.name);
      res.status(201).json({ scholarship_id: r.insertId });
    });
    var updateScholarship = asyncHandler(async (req, res) => {
      requireFields(req.body, ["name"]);
      const [r] = await pool.query(
        `UPDATE Scholarship SET term_id=?, name=?, description=?, slots=?, amount_per_slot=?, requirements=?, application_deadline=?,
       status = COALESCE(?, status) WHERE scholarship_id = ?`,
        [...fields(req.body), ["open", "closed"].includes(req.body.status) ? req.body.status : null, req.params.id]
      );
      if (!r.affectedRows) throw new HttpError(404, "Scholarship not found.");
      res.json({ message: "Scholarship updated." });
    });
    var apply = asyncHandler(async (req, res) => {
      if (!req.user.youth_id) throw new HttpError(403, "No youth profile is linked to this account.");
      const [[s]] = await pool.query("SELECT *, (application_deadline < CURRENT_DATE) AS expired FROM Scholarship WHERE scholarship_id = ?", [req.params.id]);
      if (!s) throw new HttpError(404, "Scholarship not found.");
      if (s.status !== "open" || s.expired) throw new HttpError(409, "This scholarship is no longer accepting applications.");
      const [[dup]] = await pool.query("SELECT application_id FROM Scholarship_application WHERE scholarship_id = ? AND youth_id = ?", [req.params.id, req.user.youth_id]);
      if (dup) throw new HttpError(409, "You already applied for this scholarship.");
      const [r] = await pool.query(
        "INSERT INTO Scholarship_application (scholarship_id, youth_id, document_path) VALUES (?, ?, ?)",
        [req.params.id, req.user.youth_id, uploadUrl(req.file)]
      );
      await notifyAdmins({ title: "New scholarship application", message: `${req.user.full_name} applied for "${s.name}".`, type: "scholarship", link: "/scholarships" });
      res.status(201).json({ application_id: r.insertId });
    });
    var myApplications = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(
        `SELECT a.*, s.name AS scholarship_name, s.amount_per_slot FROM Scholarship_application a
     JOIN Scholarship s ON s.scholarship_id = a.scholarship_id WHERE a.youth_id = ? ORDER BY a.application_id DESC`,
        [req.user.youth_id || 0]
      );
      res.json(rows);
    });
    var listApplications = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = ["a.scholarship_id = ?"];
      const params = [req.params.id];
      if (q.status) {
        where.push("a.status = ?");
        params.push(q.status);
      }
      const W = `WHERE ${where.join(" AND ")}`;
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Scholarship_application a ${W}`, params);
      const [rows] = await pool.query(
        `SELECT a.*, y.full_name, y.purok_sitio, y.contact_number FROM Scholarship_application a
     JOIN Youth_profile y ON y.youth_id = a.youth_id ${W} ORDER BY (a.status='pending') DESC, a.application_id DESC LIMIT ? OFFSET ?`,
        [...params, pg.limit, pg.offset]
      );
      res.json(pageResult(rows, total, pg));
    });
    var downloadApplicationDocument = asyncHandler(async (req, res, next) => {
      const [[record]] = await pool.query(
        "SELECT document_path FROM Scholarship_application WHERE application_id=? AND (? <> 'youth' OR youth_id=?)",
        [req.params.id, req.user.role, req.user.youth_id ?? null]
      );
      if (!record?.document_path) throw new HttpError(404, "Application document not found.");
      const filename = path.basename(record.document_path);
      res.set("Cache-Control", "private, no-store");
      await downloadFile(res, filename, `application-${req.params.id}${path.extname(filename)}`, next);
    });
    var reviewApplication = asyncHandler(async (req, res) => {
      const { status, remarks } = req.body;
      if (!["approved", "rejected", "disbursed"].includes(status)) throw new HttpError(400, "Invalid status.");
      const note = String(remarks || "").trim();
      if (status === "rejected" && !note) throw new HttpError(400, "Give the applicant a reason for rejection.");
      if (note.length > 500) throw new HttpError(400, "Limit the note to 500 characters.");
      await withTx(async (conn) => {
        const [[a]] = await conn.query(
          `SELECT a.*, y.user_id, s.name AS scholarship_name, s.slots FROM Scholarship_application a
       JOIN Youth_profile y ON y.youth_id = a.youth_id JOIN Scholarship s ON s.scholarship_id = a.scholarship_id
       WHERE a.application_id = ? FOR UPDATE`,
          [req.params.id]
        );
        if (!a) throw new HttpError(404, "Application not found.");
        if (a.status !== (status === "disbursed" ? "approved" : "pending"))
          throw new HttpError(409, "This decision is unavailable for the current application status.");
        if (status === "approved" && a.slots > 0) {
          const [[{ total }]] = await conn.query(
            "SELECT COUNT(*) AS total FROM Scholarship_application WHERE scholarship_id=? AND status IN ('approved','disbursed')",
            [a.scholarship_id]
          );
          if (total >= a.slots) throw new HttpError(409, "All scholarship slots have been awarded.");
        }
        await conn.query(
          "UPDATE Scholarship_application SET status=?, remarks=?, reviewed_by=?, reviewed_at=NOW() WHERE application_id=?",
          [status, note || a.remarks, req.user.user_id, req.params.id]
        );
        if (a.user_id) await notify(a.user_id, {
          title: "Scholarship application " + status,
          message: [a.scholarship_name, note].filter(Boolean).join(" \xB7 "),
          type: "scholarship",
          link: "/scholarships"
        }, conn);
      });
      await audit(req.user.user_id, "scholarship_application.review", "Scholarship_application", Number(req.params.id), status);
      res.json({ message: `Application ${status}.` });
    });
    module.exports = { listScholarships, createScholarship, updateScholarship, apply, myApplications, listApplications, reviewApplication, downloadApplicationDocument };
  }
});

// src/utils/documentFees.js
var require_documentFees = __commonJS({
  "src/utils/documentFees.js"(exports, module) {
    var { HttpError, blankToNull } = require_http();
    var INDIGENCY = "Certificate of Indigency";
    var NAMED_TYPES = [INDIGENCY, "Certificate of Residency", "Good Moral Certificate", "SK Clearance", "Barangay ID Endorsement"];
    var DOC_TYPES = [...NAMED_TYPES, "Other"];
    function onlyFields(body, allowed) {
      if (Object.keys(body).some((key) => !allowed.includes(key))) {
        throw new HttpError(400, "Unexpected document fields. Payments are not accepted here.");
      }
    }
    function validateRequest(body) {
      onlyFields(body, ["document_type", "purpose", "policy_revision"]);
      if (!DOC_TYPES.includes(body.document_type)) throw new HttpError(400, "Invalid document type.");
      if (body.purpose != null && typeof body.purpose !== "string") throw new HttpError(400, "Enter a valid purpose.");
      const purpose = blankToNull(body.purpose);
      if (purpose?.length > 255) throw new HttpError(400, "Limit the purpose to 255 characters.");
      if (body.document_type === "Other" && !purpose) throw new HttpError(400, "Specify the document and purpose.");
      return purpose;
    }
    function validatePolicy(body) {
      onlyFields(body, ["document_type", "is_free", "revision"]);
      if (body.document_type === INDIGENCY) throw new HttpError(403, "Certificate of Indigency is always free.");
      if (!NAMED_TYPES.includes(body.document_type) || typeof body.is_free !== "boolean" || !Number.isSafeInteger(body.revision) || body.revision < 0) {
        throw new HttpError(400, "Select a listed document and a valid fee policy.");
      }
    }
    function filingStatus(policy, revision) {
      if (!policy || revision !== void 0 && policy.revision !== revision) {
        throw new HttpError(409, "The document policy changed. Review the fee and submit again.");
      }
      return policy.is_free ? "free" : "unconfirmed";
    }
    function reviewStatus(row, body) {
      onlyFields(body, ["status", "previous", "remarks", "pickup_at", "pickup_location", "confirm_free", "barangay_received"]);
      if (body.confirm_free !== void 0 && (body.confirm_free !== true || !["processing", "ready", "released"].includes(body.status))) {
        throw new HttpError(400, "Only a no-fee confirmation is allowed.");
      }
      const needsReceipt = row.document_type === INDIGENCY && !row.barangay_received_at && ["ready", "released"].includes(body.status);
      if (needsReceipt && body.barangay_received !== true) {
        throw new HttpError(400, "Confirm that SK received the certificate issued by the barangay.");
      }
      if (!needsReceipt && body.barangay_received !== void 0) {
        throw new HttpError(400, "A barangay receipt cannot be recorded at this step.");
      }
      return row.document_type === INDIGENCY || row.fee_status === "free" || body.confirm_free ? "free" : "unconfirmed";
    }
    module.exports = { INDIGENCY, DOC_TYPES, validateRequest, validatePolicy, filingStatus, reviewStatus };
  }
});

// src/utils/pickup.js
var require_pickup = __commonJS({
  "src/utils/pickup.js"(exports, module) {
    var { INDIGENCY } = require_documentFees();
    var { HttpError } = require_http();
    var transitions = {
      pending: ["processing", "rejected"],
      processing: ["processing", "ready", "rejected"],
      ready: ["ready", "released"]
    };
    function planUpdate(row, body, now = Date.now()) {
      const { status } = body;
      if (!transitions[row.status]?.includes(status) || body.previous && body.previous !== row.status) {
        throw new HttpError(409, "This request has changed or the action is unavailable. Refresh the list.");
      }
      const remarks = String(body.remarks ?? "").trim();
      if (remarks.length > 500) throw new HttpError(400, "Limit the note to 500 characters.");
      if (status === "rejected" && !remarks) throw new HttpError(400, "Explain why the request was rejected.");
      if (status === "released") return { at: row.pickup_at, place: row.pickup_location, remarks: remarks || row.remarks };
      if (status === "rejected") return { at: null, place: null, remarks };
      const at = String(body.pickup_at || "");
      const place = String(body.pickup_location || "").trim();
      const time = Date.parse(at + "+08:00");
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at) || !Number.isFinite(time) || new Date(time + 8 * 36e5).toISOString().slice(0, 16) !== at || time < now - 6e4) {
        throw new HttpError(400, "Enter a current or future pickup time in Philippine time.");
      }
      if (!place || place.length > 160) throw new HttpError(400, "Enter the pickup location (up to 160 characters).");
      return { at, place, remarks: body.remarks === void 0 ? row.remarks : remarks };
    }
    function pickupMessage(row, status, { at, place, remarks }) {
      const barangay = row.document_type === INDIGENCY;
      const label = { processing: barangay ? "SK coordinating with barangay" : "Approved \xB7 Preparing", ready: "Ready for pickup", released: "Released", rejected: "Rejected" }[status];
      const when = status === "processing" || status === "ready" ? (/* @__PURE__ */ new Date(at + "+08:00")).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }) : "";
      const schedule = when ? (status === "ready" ? "Collect from " : "Estimated pickup \xB7 ") + when + " PHT at " + place + "." : "";
      const fee = row.fee_status === "free" ? "Libre \xB7 \u20B10.00. No payment required." : status === "released" ? "Fee not confirmed." : "Document fee unconfirmed. Check with the SK office.";
      const summary = [
        row.document_type,
        barangay && status === "ready" && "SK received the barangay-issued certificate.",
        status !== "rejected" && fee,
        schedule,
        status === "processing" && "Wait for the ready notification before visiting."
      ].filter(Boolean).join(" \xB7 ");
      const message = remarks ? summary + " \xB7 " + remarks : summary;
      return {
        title: "Request #" + row.request_id + " \xB7 " + label,
        message: message.length <= 500 ? message : summary + " \xB7 Open the request for the full office note.",
        type: "document",
        link: "/documents?request=" + row.request_id
      };
    }
    module.exports = { planUpdate, pickupMessage };
  }
});

// src/controllers/documentsController.js
var require_documentsController = __commonJS({
  "src/controllers/documentsController.js"(exports, module) {
    var { pool, withTx } = require_db();
    var { HttpError, asyncHandler, getPage, pageResult } = require_http();
    var { notify, notifyAdmins } = require_notify();
    var { planUpdate, pickupMessage } = require_pickup();
    var { audit } = require_audit();
    var { INDIGENCY, DOC_TYPES, validateRequest, validatePolicy, filingStatus, reviewStatus } = require_documentFees();
    var feePolicies = asyncHandler(async (req, res) => {
      const [rows] = await pool.query("SELECT document_type, is_free, revision FROM Document_fee_policy ORDER BY document_type");
      res.set("Cache-Control", "no-store").json(rows.map((row) => ({ ...row, is_free: row.document_type === INDIGENCY || !!row.is_free })));
    });
    var updateFeePolicy = asyncHandler(async (req, res) => {
      validatePolicy(req.body);
      const { document_type, is_free, revision } = req.body;
      await withTx(async (conn) => {
        const [change] = await conn.query(
          "UPDATE Document_fee_policy SET is_free=?, revision=revision+1 WHERE document_type=? AND revision=? AND is_free<>?",
          [is_free, document_type, revision, is_free]
        );
        if (!change.affectedRows) throw new HttpError(409, "This policy changed. Review the latest list.");
        await conn.query(
          "INSERT INTO Audit_log (user_id, action, entity, details) VALUES (?, ?, ?, ?)",
          [req.user.user_id, "document_fee.update", "Document_fee_policy", document_type + " \xB7 " + (is_free ? "free" : "unconfirmed")]
        );
      });
      res.json({ document_type, is_free, revision: revision + 1 });
    });
    var REQUEST_SELECT = `
  SELECT r.*, y.full_name, y.purok_sitio, u.full_name AS released_by_name, receiver.full_name AS received_by_name
  FROM Document_request r JOIN Youth_profile y ON y.youth_id = r.youth_id LEFT JOIN Users u ON u.user_id = r.released_by
  LEFT JOIN Users receiver ON receiver.user_id = r.barangay_received_by`;
    var createRequest = asyncHandler(async (req, res) => {
      if (!req.user.youth_id) throw new HttpError(403, "No youth profile is linked to this account.");
      const purpose = validateRequest(req.body);
      const { document_type, policy_revision } = req.body;
      const result = await withTx(async (conn) => {
        let fee = "unconfirmed";
        if (document_type !== "Other") {
          const [[policy]] = await conn.query("SELECT is_free, revision FROM Document_fee_policy WHERE document_type=? FOR UPDATE", [document_type]);
          fee = filingStatus(policy, policy_revision);
          if (document_type === INDIGENCY) fee = "free";
        }
        const [record] = await conn.query(
          "INSERT INTO Document_request (youth_id, document_type, purpose, fee_status) VALUES (?, ?, ?, ?)",
          [req.user.youth_id, document_type, purpose, fee]
        );
        await conn.query(
          "INSERT INTO Document_request_history (request_id, status, recorded_at) SELECT request_id, status, requested_at FROM Document_request WHERE request_id = ?",
          [record.insertId]
        );
        await notifyAdmins({
          title: "New document request",
          message: `${req.user.full_name} requested ${document_type}.`,
          type: "document",
          link: "/documents"
        }, conn);
        return { request_id: record.insertId, fee_status: fee };
      });
      res.status(201).json(result);
    });
    var myRequests = asyncHandler(async (req, res) => {
      const youthId = req.user.youth_id || 0;
      const [rows] = await pool.query(`SELECT request_id, document_type, purpose, status, remarks, requested_at, released_at, pickup_at, pickup_location,
      fee_status, barangay_received_at FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC`, [youthId]);
      const [history] = await pool.query(
        `SELECT h.request_id, h.status, h.recorded_at
     FROM Document_request_history h JOIN Document_request r ON r.request_id = h.request_id
     WHERE r.youth_id = ? ORDER BY h.history_id`,
        [youthId]
      );
      const byRequest = /* @__PURE__ */ new Map();
      for (const item of history) {
        if (!byRequest.has(item.request_id)) byRequest.set(item.request_id, []);
        byRequest.get(item.request_id).push(item);
      }
      res.json(rows.map((record) => ({
        ...record,
        history: byRequest.get(record.request_id) || [{ status: "pending", recorded_at: record.requested_at }]
      })));
    });
    var listRequests = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const q = req.query;
      const where = [];
      const params = [];
      if (q.status) {
        where.push("r.status = ?");
        params.push(q.status);
      }
      if (q.search) {
        where.push("y.full_name LIKE ?");
        params.push(`%${q.search}%`);
      }
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Document_request r JOIN Youth_profile y ON y.youth_id = r.youth_id ${W}`, params);
      const [rows] = await pool.query(`${REQUEST_SELECT} ${W} ORDER BY (r.status='pending') DESC, r.request_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var updateRequest = asyncHandler(async (req, res) => {
      const { status } = req.body;
      const record = await withTx(async (conn) => {
        const [[official]] = await conn.query(
          "SELECT official_id FROM Sk_official WHERE user_id=? AND status='active' FOR UPDATE",
          [req.user.user_id]
        );
        if (!official) throw new HttpError(403, "Only an active SK official may process document requests.");
        const [[row]] = await conn.query(
          "SELECT req.*, y.user_id FROM Document_request req JOIN Youth_profile y ON y.youth_id = req.youth_id WHERE req.request_id = ? FOR UPDATE",
          [req.params.id]
        );
        if (!row) throw new HttpError(404, "Request not found.");
        const plan = planUpdate(row, req.body);
        const fee = reviewStatus(row, req.body);
        const confirmed = fee === "free" && row.fee_status !== "free";
        const released = status === "released";
        const sameStatus = row.status === status;
        if (sameStatus && !confirmed && plan.at === row.pickup_at && plan.place === row.pickup_location && (plan.remarks || "") === (row.remarks || "")) {
          throw new HttpError(400, "Change the schedule or note before sending an update.");
        }
        await conn.query(
          `UPDATE Document_request SET status=?, remarks=?, pickup_at=?, pickup_location=?, fee_status=?,
      released_by=?, released_at=CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END WHERE request_id=?`,
          [status, plan.remarks || null, plan.at, plan.place, fee, released ? req.user.user_id : null, released, row.request_id]
        );
        if (req.body.barangay_received === true) {
          await conn.query(
            "UPDATE Document_request SET barangay_received_at=CURRENT_TIMESTAMP, barangay_received_by=? WHERE request_id=?",
            [req.user.user_id, row.request_id]
          );
          await conn.query(
            "INSERT INTO Audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)",
            [req.user.user_id, "document_request.received", "Document_request", row.request_id, "SK confirmed receipt from barangay"]
          );
        }
        if (row.user_id) await notify(row.user_id, pickupMessage({ ...row, fee_status: fee }, status, plan), conn);
        if (!sameStatus) {
          await conn.query(
            `INSERT INTO Document_request_history (request_id, status, recorded_at)
         SELECT ?, 'pending', ? WHERE NOT EXISTS (SELECT 1 FROM Document_request_history WHERE request_id = ?)`,
            [row.request_id, row.requested_at, row.request_id]
          );
          await conn.query("INSERT INTO Document_request_history (request_id, status) VALUES (?, ?)", [row.request_id, status]);
        }
        if (confirmed) {
          await conn.query(
            "INSERT INTO Audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)",
            [req.user.user_id, "document_fee.confirm", "Document_request", row.request_id, "No fee"]
          );
        }
        return { notified: !!row.user_id, fee_status: fee };
      });
      await audit(req.user.user_id, "document_request.update", "Document_request", Number(req.params.id), status);
      res.json(record);
    });
    module.exports = { feePolicies, updateFeePolicy, createRequest, myRequests, listRequests, updateRequest, DOC_TYPES };
  }
});

// src/utils/delivery.js
var require_delivery = __commonJS({
  "src/utils/delivery.js"(exports, module) {
    var { HttpError } = require_http();
    var external = ["lydc", "lgoo", "budget_review", "kk", "posting", "sk", "barangay_offline"];
    function clean(input, limit) {
      const value = input == null ? "" : input;
      if (typeof value !== "string" || value.trim().length > limit) throw new HttpError(400, "Check the length of your note or reference.");
      return value.trim() || null;
    }
    function delivery(body, now = Date.now()) {
      if (!Number.isSafeInteger(body.record_id) || body.record_id < 1 || body.authorized !== true) {
        throw new HttpError(400, "Select a record and confirm that this copy is authorized for distribution.");
      }
      const note = clean(body.note, 500);
      if (body.destination === "barangay") {
        if (!Number.isSafeInteger(body.recipient_id) || body.recipient_id < 1) throw new HttpError(400, "Choose a barangay recipient.");
        return { status: "sent", recipient: body.recipient_id, note, date: null, reference: null };
      }
      if (!external.includes(body.destination) || body.recipient_id != null) throw new HttpError(400, "Select a valid action.");
      const date = body.activity_date;
      const today = new Date(now + 8 * 36e5).toISOString().slice(0, 10);
      const reference = clean(body.reference_text, 180);
      if (!reference || !/^\d{4}-\d\d-\d\d$/.test(date) || date > today || date < "1900-01-01" || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new HttpError(400, "Enter the actual date in Philippine time and a reference or posting location.");
      }
      return { status: "logged", recipient: null, note, date, reference };
    }
    function response(body) {
      const reply = clean(body.reply, 500);
      if (!["received", "returned"].includes(body.status) || body.status === "returned" && !reply) {
        throw new HttpError(400, "Acknowledge receipt or explain what needs to be corrected.");
      }
      return reply;
    }
    module.exports = { delivery, response };
  }
});

// src/controllers/deliveriesController.js
var require_deliveriesController = __commonJS({
  "src/controllers/deliveriesController.js"(exports, module) {
    var path = require_node_path();
    var { pool, withTx, isPostgres } = require_db();
    var { downloadFile } = require_fileStore();
    var { HttpError, asyncHandler, getPage, pageResult } = require_http();
    var { notify } = require_notify();
    var { delivery, response } = require_delivery();
    var recipients = asyncHandler(async (req, res) => {
      const [rows] = await pool.query("SELECT user_id,full_name FROM Users WHERE role='barangay' AND is_active=TRUE ORDER BY full_name,user_id");
      res.json(rows);
    });
    var list = asyncHandler(async (req, res) => {
      const page = getPage(req);
      const inbox = req.user.role === "barangay";
      const scope = inbox ? "d.recipient_id=?" : "1=1";
      const params = inbox ? [req.user.user_id] : [];
      const [counts] = await pool.query(`SELECT d.status,COUNT(*) AS total FROM Record_delivery d WHERE ${scope} GROUP BY d.status`, params);
      const stats = Object.fromEntries(counts.map((row) => [row.status, Number(row.total)]));
      const status = req.query.status;
      if (status && !["sent", "received", "returned", "logged"].includes(status)) throw new HttpError(400, "Invalid delivery status.");
      const total = status ? stats[status] || 0 : Object.values(stats).reduce((a, b) => a + b, 0);
      if (status) params.push(status);
      const [rows] = await pool.query(`
    SELECT d.delivery_id,d.record_id,d.destination,d.status,d.note,d.sent_at,d.responded_at,d.reply,d.activity_date,d.reference_text,
      r.title,r.record_type,r.record_date,s.full_name AS sender,u.full_name AS recipient,
      ${isPostgres ? "split_part(r.file_path, '.', -1)" : "SUBSTRING_INDEX(r.file_path, '.', -1)"} AS file_extension
    FROM Record_delivery d JOIN Sk_record r ON r.record_id=d.record_id JOIN Users s ON s.user_id=d.sender_id
    LEFT JOIN Users u ON u.user_id=d.recipient_id
    WHERE ${scope}${status ? " AND d.status=?" : ""}
    ORDER BY COALESCE(d.responded_at,d.sent_at) DESC,d.delivery_id DESC LIMIT ? OFFSET ?`, [...params, page.limit, page.offset]);
      res.json({ ...pageResult(rows, total, page), stats });
    });
    async function log(conn, user, id, status) {
      await conn.query(
        "INSERT INTO Audit_log (user_id,action,entity,entity_id) VALUES (?,?,?,?)",
        [user, "delivery." + status, "Record_delivery", id]
      );
    }
    var create = asyncHandler(async (req, res) => {
      const { record_id, destination } = req.body;
      const { recipient, status, note, date, reference } = delivery(req.body);
      const id = await withTx(async (conn) => {
        const [[file]] = await conn.query("SELECT record_id,title FROM Sk_record WHERE record_id=? FOR UPDATE", [record_id]);
        if (!file) throw new HttpError(404, "The original record is unavailable.");
        if (recipient) {
          const [[active]] = await conn.query("SELECT user_id FROM Users WHERE user_id=? AND role='barangay' AND is_active=TRUE FOR UPDATE", [recipient]);
          if (!active) throw new HttpError(400, "Select an active barangay receiving officer.");
          const [[prior]] = await conn.query("SELECT status FROM Record_delivery WHERE record_id=? AND recipient_id=? ORDER BY delivery_id DESC LIMIT 1 FOR UPDATE", [record_id, recipient]);
          if (prior && prior.status !== "returned") throw new HttpError(409, "This file has already been sent to that recipient. Check the transmittal log.");
        }
        const [row] = await conn.query(
          `INSERT INTO Record_delivery
      (record_id,sender_id,recipient_id,destination,note,status,activity_date,reference_text) VALUES (?,?,?,?,?,?,?,?)`,
          [record_id, req.user.user_id, recipient, destination, note, status, date, reference]
        );
        const id2 = row.insertId;
        if (recipient) await notify(recipient, { title: "New SK transmittal #" + id2, message: file.title, type: "record", link: "/dashboard" }, conn);
        await log(conn, req.user.user_id, id2, status);
        return id2;
      });
      res.status(201).json({ delivery_id: id, status });
    });
    var respond = asyncHandler(async (req, res) => {
      const reply = response(req.body);
      const { status } = req.body;
      await withTx(async (conn) => {
        const [[row]] = await conn.query(
          "SELECT delivery_id,sender_id,status FROM Record_delivery WHERE delivery_id=? AND recipient_id=? FOR UPDATE",
          [req.params.id, req.user.user_id]
        );
        if (!row) throw new HttpError(404, "Delivery not found.");
        if (row.status !== "sent") throw new HttpError(409, "A response has already been recorded.");
        await conn.query("UPDATE Record_delivery SET status=?,reply=?,responded_at=CURRENT_TIMESTAMP WHERE delivery_id=?", [status, reply, row.delivery_id]);
        await notify(row.sender_id, { title: "Transmittal #" + row.delivery_id + " \xB7 " + status, message: reply || "Receipt acknowledged by the barangay.", type: "record", link: "/deliveries" }, conn);
        await log(conn, req.user.user_id, row.delivery_id, status);
      });
      res.json({ status });
    });
    var download = asyncHandler(async (req, res, next) => {
      const [[file]] = await pool.query(`SELECT r.file_path,d.delivery_id FROM Record_delivery d JOIN Sk_record r ON r.record_id=d.record_id
    WHERE d.delivery_id=? AND d.recipient_id=?`, [req.params.id, req.user.user_id]);
      if (!file) throw new HttpError(404, "Delivery not found.");
      res.set("Cache-Control", "private, no-store");
      await downloadFile(res, path.basename(file.file_path), "SK-" + file.delivery_id + path.extname(file.file_path), next);
    });
    module.exports = { recipients, list, create, respond, download };
  }
});

// src/controllers/recordsController.js
var require_recordsController = __commonJS({
  "src/controllers/recordsController.js"(exports, module) {
    var path = require_path();
    var { isPostgres, pool } = require_db();
    var { downloadFile, removeFile } = require_fileStore();
    var { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require_http();
    var { audit } = require_audit();
    var TYPES = ["Resolution", "Meeting Minutes", "CBYDP", "ABYIP", "Annual Budget", "Accomplishment Report", "Other", "Meeting Notice", "KK Assembly Minutes", "Quarterly Financial Statement", "Financial Report", "Supplemental Budget", "Disclosure Log"];
    var list = asyncHandler(async (req, res) => {
      const pg = getPage(req);
      const { search, type } = req.query;
      const where = [];
      const params = [];
      if (req.user.role === "youth") where.push("shared.record_id IS NOT NULL");
      if (type) {
        where.push("r.record_type=?");
        params.push(type);
      }
      if (search) {
        where.push("(r.title LIKE ? OR r.description LIKE ?)");
        params.push(`%${search}%`, `%${search}%`);
      }
      const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Sk_record r LEFT JOIN Youth_shared_record shared ON shared.record_id = r.record_id ${W}`, params);
      const [rows] = await pool.query(`SELECT r.record_id,r.title,r.description,r.record_type,r.record_date,t.term_name, ${isPostgres ? "split_part(r.file_path, '.', -1)" : "SUBSTRING_INDEX(r.file_path, '.', -1)"} AS file_extension,
    (shared.record_id IS NOT NULL) AS shared_with_youth,
    CASE WHEN ? = 'youth' THEN NULL ELSE u.full_name END AS uploaded_by_name
    FROM Sk_record r LEFT JOIN Sk_term t ON t.term_id=r.term_id LEFT JOIN Users u ON u.user_id=r.uploaded_by
    LEFT JOIN Youth_shared_record shared ON shared.record_id=r.record_id
    ${W} ORDER BY r.record_date DESC,r.record_id DESC LIMIT ? OFFSET ?`, [req.user.role, ...params, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var create = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title", "record_type"]);
      if (!TYPES.includes(req.body.record_type)) throw new HttpError(400, "Choose a valid record category.");
      if (!req.file) throw new HttpError(400, "Choose a file to upload.");
      const [r] = await pool.query(`INSERT INTO Sk_record (term_id,title,record_type,description,record_date,file_path,uploaded_by)
    VALUES (?,?,?,?,?,?,?)`, [req.body.term_id || null, req.body.title.trim(), req.body.record_type, blankToNull(req.body.description), blankToNull(req.body.record_date), uploadUrl(req.file), req.user.user_id]);
      await audit(req.user.user_id, "record.create", "Sk_record", r.insertId, req.body.title);
      res.status(201).json({ record_id: r.insertId });
    });
    var setSharing = asyncHandler(async (req, res) => {
      const [[record]] = await pool.query("SELECT record_id FROM Sk_record WHERE record_id = ?", [req.params.id]);
      if (!record) throw new HttpError(404, "Record not found.");
      if (typeof req.body.shared !== "boolean") throw new HttpError(400, "Set sharing to true or false.");
      const shared = req.body.shared;
      if (shared) {
        await pool.query("INSERT INTO Youth_shared_record (record_id) VALUES (?) " + (isPostgres ? "ON CONFLICT (record_id) DO NOTHING" : "ON DUPLICATE KEY UPDATE record_id = record_id"), [record.record_id]);
      } else {
        await pool.query("DELETE FROM Youth_shared_record WHERE record_id = ?", [record.record_id]);
      }
      await audit(req.user.user_id, shared ? "record.share" : "record.unshare", "Sk_record", record.record_id);
      res.json({ shared });
    });
    var download = asyncHandler(async (req, res, next) => {
      const [[record]] = await pool.query(
        `SELECT r.title, r.file_path FROM Sk_record r
     LEFT JOIN Youth_shared_record shared ON shared.record_id = r.record_id
     WHERE r.record_id = ? AND (? <> 'youth' OR shared.record_id IS NOT NULL)`,
        [req.params.id, req.user.role]
      );
      if (!record) throw new HttpError(404, "Record not found.");
      const filename = path.basename(record.file_path);
      const title = record.title.replace(/[\x00-\x1f\x7f/\\]/g, " ");
      res.set("Cache-Control", "private, no-store");
      await downloadFile(res, filename, title + path.extname(filename), next);
    });
    var remove = asyncHandler(async (req, res) => {
      const [[record]] = await pool.query("SELECT * FROM Sk_record WHERE record_id=?", [req.params.id]);
      if (!record) throw new HttpError(404, "Record not found.");
      const [[sent]] = await pool.query("SELECT 1 FROM Record_delivery WHERE record_id=? LIMIT 1", [record.record_id]);
      if (sent) throw new HttpError(409, "Keep this file with its transmittal history. Upload a revised version separately.");
      await pool.query("DELETE FROM Sk_record WHERE record_id=?", [record.record_id]);
      const filename = path.basename(record.file_path || "");
      if (filename) await removeFile(filename);
      await audit(req.user.user_id, "record.delete", "Sk_record", Number(req.params.id), record.title);
      res.json({ message: "Record removed." });
    });
    module.exports = { list, create, remove, setSharing, download, TYPES };
  }
});

// src/controllers/settingsController.js
var require_settingsController = __commonJS({
  "src/controllers/settingsController.js"(exports, module) {
    var { validateTerm } = require_schedule();
    var { pool, withTx } = require_db();
    var { HttpError, asyncHandler, blankToNull, requireFields } = require_http();
    var listTerms = asyncHandler(async (req, res) => {
      const [rows] = await pool.query(
        `SELECT t.*, (SELECT COUNT(*) FROM Sk_official o WHERE o.term_id = t.term_id) AS officials
     FROM Sk_term t ORDER BY t.term_id DESC`
      );
      res.json(rows);
    });
    var createTerm = asyncHandler(async (req, res) => {
      requireFields(req.body, ["term_name"]);
      validateTerm(req.body);
      const b = req.body;
      const id = await withTx(async (conn) => {
        if (b.is_active) await conn.query("UPDATE Sk_term SET is_active = FALSE");
        const [r] = await conn.query(
          "INSERT INTO Sk_term (term_name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)",
          [b.term_name.trim(), blankToNull(b.start_date), blankToNull(b.end_date), !!b.is_active]
        );
        return r.insertId;
      });
      res.status(201).json({ term_id: id });
    });
    var activateTerm = asyncHandler(async (req, res) => {
      await withTx(async (conn) => {
        await conn.query("UPDATE Sk_term SET is_active = FALSE");
        const [r] = await conn.query("UPDATE Sk_term SET is_active = TRUE WHERE term_id = ?", [req.params.id]);
        if (!r.affectedRows) throw new HttpError(404, "Term not found.");
      });
      res.json({ message: "Term is now active." });
    });
    var getSettings = asyncHandler(async (req, res) => {
      const [[s]] = await pool.query("SELECT * FROM Barangay_settings ORDER BY setting_id LIMIT 1");
      res.json(s || { barangay_name: "Barangay" });
    });
    var updateSettings = asyncHandler(async (req, res) => {
      const b = req.body;
      const [[existing]] = await pool.query("SELECT setting_id FROM Barangay_settings ORDER BY setting_id LIMIT 1");
      if (existing) {
        await pool.query(
          "UPDATE Barangay_settings SET updated_at=CURRENT_TIMESTAMP, barangay_name=?, city_municipality=?, province=?, contact_email=?, contact_phone=? WHERE setting_id=?",
          [b.barangay_name || "Barangay", blankToNull(b.city_municipality), blankToNull(b.province), blankToNull(b.contact_email), blankToNull(b.contact_phone), existing.setting_id]
        );
      } else {
        await pool.query(
          "INSERT INTO Barangay_settings (barangay_name, city_municipality, province, contact_email, contact_phone) VALUES (?, ?, ?, ?, ?)",
          [b.barangay_name || "Barangay", blankToNull(b.city_municipality), blankToNull(b.province), blankToNull(b.contact_email), blankToNull(b.contact_phone)]
        );
      }
      res.json({ message: "Settings updated." });
    });
    module.exports = { listTerms, createTerm, activateTerm, getSettings, updateSettings };
  }
});

// src/controllers/dashboardController.js
var require_dashboardController = __commonJS({
  "src/controllers/dashboardController.js"(exports, module) {
    var { pool } = require_db();
    var { asyncHandler, HttpError } = require_http();
    var n = (v) => Number(v) || 0;
    var adminDashboard = asyncHandler(async (req, res) => {
      const [[youth]] = await pool.query(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN youth_classification='Out-of-School Youth' THEN 1 ELSE 0 END) AS osy,
            SUM(CASE WHEN is_registered_sk_voter THEN 1 ELSE 0 END) AS sk_voters FROM Youth_profile`
      );
      const [[pending]] = await pool.query(
        `SELECT (SELECT COUNT(*) FROM Document_request WHERE status='pending') AS documents,
            (SELECT COUNT(*) FROM Scholarship_application WHERE status='pending') AS scholarships,
            (SELECT COUNT(*) FROM Event WHERE event_date >= CURRENT_DATE AND status IN ('planned','ongoing')) AS upcoming_events`
      );
      const [[officials]] = await pool.query("SELECT COUNT(*) AS total FROM Sk_official WHERE status='active'");
      const [[budget]] = await pool.query(
        `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS expense FROM Budget_transaction`
      );
      const [byClassification] = await pool.query("SELECT youth_classification AS label, COUNT(*) AS value FROM Youth_profile GROUP BY youth_classification");
      const [upcomingEvents] = await pool.query(
        "SELECT event_id, title, event_date, start_time, venue FROM Event WHERE event_date >= CURRENT_DATE AND status IN ('planned','ongoing') ORDER BY event_date, start_time, event_id LIMIT 5"
      );
      const [activity] = await pool.query("SELECT a.log_id, a.action, a.details, a.created_at, u.full_name FROM Audit_log a LEFT JOIN Users u ON u.user_id = a.user_id ORDER BY a.log_id DESC LIMIT 8");
      const [term] = await pool.query("SELECT * FROM Sk_term WHERE is_active = TRUE LIMIT 1");
      res.json({
        assignment: req.user.role === "sk_official" ? { position: req.user.position, committee: req.user.committee } : null,
        youth: Object.fromEntries(Object.entries(youth).map(([k, v]) => [k, n(v)])),
        pending: Object.fromEntries(Object.entries(pending).map(([k, v]) => [k, n(v)])),
        officials: n(officials.total),
        budget: { income: n(budget.income), expense: n(budget.expense), balance: n(budget.income) - n(budget.expense) },
        byClassification,
        upcomingEvents,
        activity,
        term: term[0] || null
      });
    });
    var reports = asyncHandler(async (req, res) => {
      const q = (sql) => pool.query(sql).then(([r]) => r);
      res.json({
        youthByClassification: await q("SELECT youth_classification AS label, COUNT(*) AS value FROM Youth_profile GROUP BY youth_classification"),
        youthByPurok: await q("SELECT purok_sitio AS label, COUNT(*) AS value FROM Youth_profile WHERE purok_sitio IS NOT NULL AND purok_sitio <> '' GROUP BY purok_sitio ORDER BY value DESC LIMIT 10"),
        youthBySex: await q("SELECT sex AS label, COUNT(*) AS value FROM Youth_profile WHERE sex IS NOT NULL GROUP BY sex"),
        eventsByCategory: await q("SELECT category AS label, COUNT(*) AS value FROM Event GROUP BY category"),
        eventsByStatus: await q("SELECT status AS label, COUNT(*) AS value FROM Event GROUP BY status"),
        documentsByStatus: await q("SELECT status AS label, COUNT(*) AS value FROM Document_request GROUP BY status"),
        scholarshipsByStatus: await q("SELECT status AS label, COUNT(*) AS value FROM Scholarship_application GROUP BY status"),
        projectsByStatus: await q("SELECT status AS label, COUNT(*) AS value FROM Program_project GROUP BY status"),
        budgetByCategory: await q(
          `SELECT c.category_name AS label, COALESCE(SUM(tx.amount),0) AS value FROM Budget_category c
       LEFT JOIN Budget_transaction tx ON tx.category_id = c.category_id AND tx.type='expense' GROUP BY c.category_id, c.category_name
       UNION ALL
       SELECT 'Unallocated' AS label, SUM(amount) AS value FROM Budget_transaction
       WHERE type='expense' AND category_id IS NULL HAVING COUNT(*) > 0
       ORDER BY value DESC`
        )
      });
    });
    var youthDashboard = asyncHandler(async (req, res) => {
      if (!req.user.youth_id) throw new HttpError(404, "No youth profile is linked to this account.");
      const yid = req.user.youth_id;
      const [[y]] = await pool.query("SELECT * FROM Youth_profile WHERE youth_id = ?", [yid]);
      const [[reqs]] = await pool.query("SELECT SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='processing' THEN 1 ELSE 0 END) AS processing, SUM(CASE WHEN status='ready' THEN 1 ELSE 0 END) AS ready, SUM(CASE WHEN status='released' THEN 1 ELSE 0 END) AS released FROM Document_request WHERE youth_id = ?", [yid]);
      const [[apps]] = await pool.query("SELECT SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS approved FROM Scholarship_application WHERE youth_id = ?", [yid]);
      const [[att]] = await pool.query("SELECT COUNT(*) AS total FROM Event_attendance WHERE youth_id = ?", [yid]);
      const [upcomingEvents] = await pool.query(
        `SELECT e.event_id, e.title, e.event_date, e.start_time, e.venue, r.event_id IS NOT NULL AS registered, w.event_id IS NOT NULL AS waitlisted
     FROM Event e LEFT JOIN Event_registration r ON r.event_id = e.event_id AND r.youth_id = ?
     LEFT JOIN Event_waitlist w ON w.event_id = e.event_id AND w.youth_id = ?
     WHERE e.event_date >= CURRENT_DATE AND e.status IN ('planned', 'ongoing')
     ORDER BY e.event_date, e.start_time, e.event_id LIMIT 5`,
        [yid, yid]
      );
      const [recentRequests] = await pool.query(
        "SELECT request_id, document_type, fee_status, barangay_received_at, requested_at, status, pickup_at, pickup_location, remarks, released_at FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC LIMIT 4",
        [yid]
      );
      const [recentApplications] = await pool.query(
        `SELECT a.application_id, s.name, a.applied_at, a.status FROM Scholarship_application a
     JOIN Scholarship s ON s.scholarship_id = a.scholarship_id
     WHERE a.youth_id = ? ORDER BY a.application_id DESC LIMIT 4`,
        [yid]
      );
      res.json({
        profile: y,
        document_requests: { pending: n(reqs.pending), processing: n(reqs.processing), ready: n(reqs.ready), released: n(reqs.released) },
        scholarship_applications: { pending: n(apps.pending), approved: n(apps.approved) },
        events_attended: n(att.total),
        upcoming_events: upcomingEvents,
        recent_requests: recentRequests,
        recent_applications: recentApplications
      });
    });
    module.exports = { adminDashboard, reports, youthDashboard };
  }
});

// src/controllers/notificationsController.js
var require_notificationsController = __commonJS({
  "src/controllers/notificationsController.js"(exports, module) {
    var { pool } = require_db();
    var { asyncHandler, getPage, pageResult } = require_http();
    var list = asyncHandler(async (req, res) => {
      const pg = getPage(req, 30);
      const W = "WHERE user_id = ?" + (req.query.unread === "1" ? " AND is_read = FALSE" : "");
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Notifications ${W}`, [req.user.user_id]);
      const [rows] = await pool.query(`SELECT * FROM Notifications ${W} ORDER BY notification_id DESC LIMIT ? OFFSET ?`, [req.user.user_id, pg.limit, pg.offset]);
      res.json(pageResult(rows, total, pg));
    });
    var unreadCount = asyncHandler(async (req, res) => {
      const [[{ unread }]] = await pool.query("SELECT COUNT(*) AS unread FROM Notifications WHERE user_id = ? AND is_read = FALSE", [req.user.user_id]);
      res.json({ unread });
    });
    var markRead = asyncHandler(async (req, res) => {
      await pool.query("UPDATE Notifications SET is_read = TRUE WHERE notification_id = ? AND user_id = ?", [req.params.id, req.user.user_id]);
      res.json({ message: "ok" });
    });
    var markAllRead = asyncHandler(async (req, res) => {
      await pool.query("UPDATE Notifications SET is_read = TRUE WHERE user_id = ?", [req.user.user_id]);
      res.json({ message: "ok" });
    });
    module.exports = { list, unreadCount, markRead, markAllRead };
  }
});

// src/controllers/announcementsController.js
var require_announcementsController = __commonJS({
  "src/controllers/announcementsController.js"(exports, module) {
    var { pool } = require_db();
    var { asyncHandler, HttpError, getPage, pageResult, blankToNull, requireFields } = require_http();
    var { audit } = require_audit();
    var { notify } = require_notify();
    var list = asyncHandler(async (req, res) => {
      const pg = getPage(req, 30);
      const search = String(req.query.search || "").trim();
      const where = ["a.is_published = TRUE"];
      const params = [];
      if (search) {
        where.push("(a.title LIKE ? OR a.message LIKE ? OR a.category LIKE ?)");
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      const W = `WHERE ${where.join(" AND ")}`;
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
    var create = asyncHandler(async (req, res) => {
      requireFields(req.body, ["title", "message"]);
      const title = String(req.body.title).trim();
      const message = String(req.body.message).trim();
      if (!title || !message) throw new HttpError(400, "Title and message are required.");
      if (title.length > 150 || message.length > 1e3) throw new HttpError(400, "Title must be 150 characters or fewer and message 1,000 characters or fewer.");
      const [[activeTerm]] = await pool.query("SELECT term_id FROM Sk_term WHERE is_active = TRUE LIMIT 1");
      const termId = blankToNull(req.body.term_id) || activeTerm?.term_id || null;
      const category = String(req.body.category || "Community").trim().slice(0, 60) || "Community";
      const [result] = await pool.query(
        "INSERT INTO Announcements (term_id, title, message, category, created_by, is_published) VALUES (?, ?, ?, ?, ?, TRUE)",
        [termId, title, message, category, req.user.user_id]
      );
      await audit(req.user.user_id, "announcement.create", "Announcement", result.insertId, title);
      const [youthAccounts] = await pool.query("SELECT user_id FROM Users WHERE role='youth' AND is_active=TRUE");
      await Promise.all(youthAccounts.map(({ user_id }) => notify(user_id, {
        title: "New SK Lucero announcement",
        message: title,
        type: "announcement",
        link: "/announcements"
      })));
      res.status(201).json({ announcement_id: result.insertId });
    });
    var remove = asyncHandler(async (req, res) => {
      const [result] = await pool.query("UPDATE Announcements SET is_published = FALSE WHERE announcement_id = ?", [req.params.id]);
      if (!result.affectedRows) throw new HttpError(404, "Announcement not found.");
      await audit(req.user.user_id, "announcement.archive", "Announcement", Number(req.params.id), "Archived announcement");
      res.json({ message: "Announcement archived." });
    });
    module.exports = { list, create, remove };
  }
});

// src/routes/index.js
var require_routes = __commonJS({
  "src/routes/index.js"(exports, module) {
    var express = require_express();
    var rateLimit = require_express_rate_limit();
    var { authenticate, authenticateLoose } = require_auth();
    var authorize = require_rbac();
    var { upload } = require_upload();
    var auth = require_authController();
    var users = require_usersController();
    var youth = require_youthController();
    var events = require_eventsController();
    var budget = require_budgetController();
    var programs = require_programsController();
    var scholarships = require_scholarshipsController();
    var documents = require_documentsController();
    var deliveries = require_deliveriesController();
    var records = require_recordsController();
    var settings = require_settingsController();
    var dash = require_dashboardController();
    var notifs = require_notificationsController();
    var announcements = require_announcementsController();
    var router = express.Router();
    var admin = [authenticate, authorize("super_admin")];
    var staff = [authenticate, authorize("super_admin", "sk_official")];
    var council = [authenticate, authorize("sk_official")];
    var coordinator = [authenticate, authorize("coordinator")];
    var youthOnly = [authenticate, authorize("youth")];
    var signedIn = [authenticate];
    var anyone = [authenticate, authorize("youth", "sk_official", "super_admin")];
    var loginLimiter = rateLimit({
      windowMs: 15 * 60 * 1e3,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: "Too many sign-in attempts. Please try again in a few minutes." }
    });
    router.post("/auth/login", loginLimiter, auth.login);
    router.get("/auth/me", authenticateLoose, auth.me);
    router.patch("/auth/me", authenticateLoose, auth.updateMe);
    router.post("/auth/change-password", authenticateLoose, auth.changePassword);
    router.get("/users", ...admin, users.listUsers);
    router.post("/users/role-accounts", ...admin, users.createRoleAccounts);
    router.post("/users/member-pair", ...admin, users.createMemberPair);
    router.post("/users/officials", ...admin, users.createOfficial);
    router.post("/users/admins", ...admin, users.createAdmin);
    router.post("/users/barangay", ...admin, users.createBarangay);
    router.post("/users/coordinators", ...admin, users.createCoordinator);
    router.get("/team", ...coordinator, users.team);
    router.patch("/team/:id", ...coordinator, users.assignCommittee);
    router.patch("/users/:id", ...admin, users.updateUser);
    router.post("/users/:id/reset-password", ...admin, users.resetPassword);
    router.get("/youth/me", ...youthOnly, youth.getMe);
    router.get("/youth/puroks", ...anyone, youth.listPuroks);
    router.post("/youth/import", ...staff, youth.importYouth);
    router.get("/youth", ...staff, youth.listYouth);
    router.post("/youth", ...staff, youth.createYouth);
    router.get("/youth/:id", ...staff, youth.getYouth);
    router.patch("/youth/:id", ...staff, youth.updateYouth);
    router.patch("/youth/:id/status", ...staff, youth.setYouthStatus);
    router.post("/youth/:id/create-account", ...staff, youth.createAccountForYouth);
    router.get("/events", ...anyone, events.listEvents);
    router.post("/events", ...staff, events.createEvent);
    router.get("/events/:id", ...anyone, events.getEvent);
    router.patch("/events/:id", ...staff, events.updateEvent);
    router.post("/events/:id/registration", ...youthOnly, events.setRegistration);
    router.delete("/events/:id/registration", ...youthOnly, events.setRegistration);
    router.post("/events/:id/attendance", ...staff, events.markAttendance);
    router.delete("/events/:id/attendance/:youthId", ...staff, events.removeAttendance);
    router.get("/budget/categories", ...council, budget.listCategories);
    router.post("/budget/categories", ...council, budget.createCategory);
    router.patch("/budget/categories/:id", ...council, budget.updateCategory);
    router.get("/budget/transactions", ...council, budget.listTransactions);
    router.post("/budget/transactions", ...council, upload.single("receipt"), budget.createTransaction);
    router.delete("/budget/transactions/:id", ...council, budget.deleteTransaction);
    router.get("/projects", ...anyone, programs.listProjects);
    router.post("/projects", ...staff, programs.createProject);
    router.get("/projects/leads", ...staff, programs.listLeads);
    router.get("/projects/:id", ...anyone, programs.getProject);
    router.patch("/projects/:id", ...staff, programs.updateProject);
    router.get("/scholarships", ...anyone, scholarships.listScholarships);
    router.post("/scholarships", ...admin, scholarships.createScholarship);
    router.patch("/scholarships/:id", ...admin, scholarships.updateScholarship);
    router.post("/scholarships/:id/apply", ...youthOnly, upload.single("document"), scholarships.apply);
    router.get("/scholarships/mine", ...youthOnly, scholarships.myApplications);
    router.get("/scholarships/:id/applications", ...staff, scholarships.listApplications);
    router.get("/scholarships/applications/:id/download", ...anyone, scholarships.downloadApplicationDocument);
    router.patch("/scholarships/applications/:id", ...staff, scholarships.reviewApplication);
    router.get("/documents/fees", ...anyone, documents.feePolicies);
    router.patch("/documents/fees", ...admin, documents.updateFeePolicy);
    router.post("/documents", ...youthOnly, documents.createRequest);
    router.get("/documents/mine", ...youthOnly, documents.myRequests);
    router.get("/documents", ...staff, documents.listRequests);
    router.patch("/documents/:id", ...council, documents.updateRequest);
    router.get("/deliveries/recipients", ...council, deliveries.recipients);
    router.get("/deliveries", authenticate, authorize("sk_official", "barangay", "super_admin"), deliveries.list);
    router.post("/deliveries", ...council, deliveries.create);
    router.patch("/deliveries/:id", authenticate, authorize("barangay"), deliveries.respond);
    router.get("/deliveries/:id/download", authenticate, authorize("barangay"), deliveries.download);
    router.get("/records", ...anyone, records.list);
    router.get("/records/:id/download", ...anyone, records.download);
    router.patch("/records/:id/sharing", ...admin, records.setSharing);
    router.post("/records", ...staff, upload.single("file"), records.create);
    router.delete("/records/:id", ...admin, records.remove);
    router.get("/terms", ...anyone, settings.listTerms);
    router.post("/terms", ...admin, settings.createTerm);
    router.post("/terms/:id/activate", ...admin, settings.activateTerm);
    router.get("/settings", ...anyone, settings.getSettings);
    router.patch("/settings", ...admin, settings.updateSettings);
    router.get("/announcements", ...anyone, announcements.list);
    router.post("/announcements", ...staff, announcements.create);
    router.delete("/announcements/:id", ...staff, announcements.remove);
    router.get("/notifications", ...signedIn, notifs.list);
    router.get("/notifications/unread-count", ...signedIn, notifs.unreadCount);
    router.patch("/notifications/read-all", ...signedIn, notifs.markAllRead);
    router.patch("/notifications/:id/read", ...signedIn, notifs.markRead);
    router.get("/dashboard/admin", ...staff, dash.adminDashboard);
    router.get("/dashboard/reports", ...staff, dash.reports);
    router.get("/dashboard/youth", ...youthOnly, dash.youthDashboard);
    module.exports = router;
  }
});

// src/middleware/errorHandler.js
var require_errorHandler = __commonJS({
  "src/middleware/errorHandler.js"(exports, module) {
    var notFound = (req, res) => res.status(404).json({ message: "Route not found." });
    var errorHandler = (err, req, res, next) => {
      if (err.status) return res.status(err.status).json({ message: err.message, code: err.code });
      if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "That record already exists (duplicate value)." });
      if (err.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ message: "A linked record does not exist." });
      if (err.name === "MulterError") return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "File is too large." : err.message });
      if (err.message === "That file type is not allowed.") return res.status(400).json({ message: err.message });
      if (err.message === "Not allowed by CORS") return res.status(403).json({ message: err.message });
      console.error(err);
      res.status(500).json({ message: "Something went wrong on the server." });
    };
    module.exports = { notFound, errorHandler };
  }
});

// src/app.js
var require_app = __commonJS({
  "src/app.js"(exports, module) {
    require_dotenv().config();
    var express = require_express();
    var path = require_node_path();
    var { pool } = require_db();
    var { asyncHandler, HttpError } = require_http();
    var cors = require_cors();
    var helmet = require_helmet();
    var morgan = require_morgan();
    var { corsOptions } = require_cors2();
    var { uploadDir, databaseFiles, downloadFile } = require_fileStore();
    var routes = require_routes();
    var { notFound, errorHandler } = require_errorHandler();
    var app = express();
    app.set("trust proxy", 1);
    app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
    app.use(cors(corsOptions()));
    app.use(morgan(edgeEnv.NODE_ENV === "production" ? "tiny" : "dev"));
    app.use(express.json({ limit: "2mb" }));
    app.use(express.urlencoded({ extended: true }));
    app.use("/uploads", asyncHandler(async (req, res, next) => {
      let filename;
      try {
        filename = path.posix.basename(decodeURIComponent(req.path));
      } catch {
        throw new HttpError(400, "Invalid file path.");
      }
      const uploadPath = `/uploads/${filename}`;
      const [[record]] = await pool.query(
        "SELECT 1 FROM Sk_record WHERE file_path = ? UNION ALL SELECT 1 FROM Scholarship_application WHERE document_path = ? LIMIT 1",
        [uploadPath, uploadPath]
      );
      if (record) throw new HttpError(404, "File not found.");
      if (databaseFiles) {
        const [[receipt]] = await pool.query("SELECT 1 FROM Budget_transaction WHERE receipt_path=? LIMIT 1", [uploadPath]);
        if (!receipt) throw new HttpError(404, "File not found.");
        return downloadFile(res, filename, filename, next);
      }
      next();
    }), express.static(uploadDir, { maxAge: "7d" }));
    app.get("/api/health", (req, res) => res.json({ status: "ok", service: "SK Management System API", version: "1.0.0", time: /* @__PURE__ */ new Date() }));
    app.get("/api/ready", asyncHandler(async (req, res) => {
      await pool.query("SELECT user_id FROM Users LIMIT 0");
      await pool.query("SELECT r.fee_status, r.barangay_received_at, r.barangay_received_by, p.is_free, p.revision FROM Document_request r CROSS JOIN Document_fee_policy p LIMIT 0");
      await pool.query("SELECT delivery_id FROM Record_delivery LIMIT 0");
      res.set("Cache-Control", "no-store").json({ status: "ready" });
    }));
    app.use("/api", routes);
    app.use(notFound);
    app.use(errorHandler);
    module.exports = app;
  }
});
export default require_app();
