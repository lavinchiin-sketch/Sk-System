-- =====================================================================
-- Sangguniang Kabataan (SK) Management System — MySQL 8 schema
-- Safe to run more than once (every statement is idempotent).
-- =====================================================================

-- 1. SK_TERM — elected term, distinct from the three-year rolling CBYDP
CREATE TABLE IF NOT EXISTS Sk_term (
  term_id     INT AUTO_INCREMENT PRIMARY KEY,
  term_name   VARCHAR(50)  NOT NULL,
  start_date  DATE,
  end_date    DATE,
  is_active   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_term_name (term_name)
) ENGINE=InnoDB;

-- 2. BARANGAY_SETTINGS — single-row config for branding/reports
CREATE TABLE IF NOT EXISTS Barangay_settings (
  setting_id      INT AUTO_INCREMENT PRIMARY KEY,
  barangay_name   VARCHAR(150) NOT NULL DEFAULT 'Barangay',
  city_municipality VARCHAR(150),
  province        VARCHAR(150),
  logo_path       VARCHAR(255),
  contact_email   VARCHAR(150),
  contact_phone   VARCHAR(30),
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. USERS — every account: super_admin, sk_official, youth
CREATE TABLE IF NOT EXISTS Users (
  user_id              INT AUTO_INCREMENT PRIMARY KEY,
  full_name            VARCHAR(150) NOT NULL,
  email                VARCHAR(150) NOT NULL UNIQUE,
  phone_number         VARCHAR(30),
  password             VARCHAR(255) NOT NULL,
  role                 ENUM('super_admin','sk_official','youth','coordinator','barangay') NOT NULL,
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at        DATETIME,
  created_by           INT NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 4. SK_OFFICIAL — officials profile (SK Chairperson, Kagawad, Secretary, Treasurer...)
CREATE TABLE IF NOT EXISTS Sk_official (
  official_id   INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL UNIQUE,
  term_id       INT NULL,
  position      ENUM('SK Chairperson','SK Kagawad','SK Secretary','SK Treasurer','SK Member') NOT NULL DEFAULT 'SK Kagawad',
  committee     VARCHAR(100),
  purok_sitio   VARCHAR(100),
  date_assumed  DATE,
  status        ENUM('active','inactive') NOT NULL DEFAULT 'active',
  photo_path    VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. YOUTH_PROFILE — Katipunan ng Kabataan (KK) registry
CREATE TABLE IF NOT EXISTS Youth_profile (
  youth_id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id             INT NULL UNIQUE,
  full_name           VARCHAR(150) NOT NULL,
  birthdate           DATE,
  age                 INT,
  sex                 ENUM('Male','Female'),
  civil_status        ENUM('Single','Married','Widowed','Separated','Live-in') DEFAULT 'Single',
  purok_sitio         VARCHAR(100),
  contact_number      VARCHAR(30),
  email               VARCHAR(150),
  youth_classification ENUM('In-School Youth','Out-of-School Youth','Working Youth','Youth with Specific Needs','PWD','Indigenous People','Children in Conflict with Law') DEFAULT 'In-School Youth',
  educational_attainment ENUM('Elementary','High School','Senior High School','College','Vocational','Post Graduate','None') DEFAULT 'High School',
  is_registered_sk_voter BOOLEAN NOT NULL DEFAULT FALSE,
  is_registered_national_voter BOOLEAN NOT NULL DEFAULT FALSE,
  has_voted_last_election BOOLEAN NOT NULL DEFAULT FALSE,
  attended_kk_assembly BOOLEAN NOT NULL DEFAULT FALSE,
  status              ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_by          INT NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_youth_classification (youth_classification),
  INDEX idx_youth_purok (purok_sitio),
  FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. EVENT — SK events & activities
CREATE TABLE IF NOT EXISTS Event (
  event_id      INT AUTO_INCREMENT PRIMARY KEY,
  term_id       INT NULL,
  title         VARCHAR(150) NOT NULL,
  description   VARCHAR(2000),
  category      ENUM('Sports','Education','Health','Environment','Livelihood','Leadership','Social','Other') DEFAULT 'Other',
  venue         VARCHAR(150),
  event_date    DATE NOT NULL,
  start_time    TIME,
  end_time      TIME,
  budget_allocated DECIMAL(12,2) DEFAULT 0,
  status        ENUM('planned','ongoing','completed','cancelled') NOT NULL DEFAULT 'planned',
  created_by    INT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event_date (event_date),
  INDEX idx_event_status (status),
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. EVENT_ATTENDANCE — youth attendance per event
CREATE TABLE IF NOT EXISTS Event_attendance (
  attendance_id INT AUTO_INCREMENT PRIMARY KEY,
  event_id      INT NOT NULL,
  youth_id      INT NOT NULL,
  attended_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remarks       VARCHAR(255),
  UNIQUE KEY uq_event_youth (event_id, youth_id),
  FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
  FOREIGN KEY (youth_id) REFERENCES Youth_profile(youth_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Event_registration (
  event_id INT NOT NULL,
  youth_id INT NOT NULL,
  registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id, youth_id),
  FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
  FOREIGN KEY (youth_id) REFERENCES Youth_profile(youth_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Event_capacity (
  event_id INT PRIMARY KEY,
  capacity INT UNSIGNED NOT NULL,
  FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Event_waitlist (
  waitlist_id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  youth_id INT NOT NULL,
  UNIQUE KEY uq_event_waitlist (event_id, youth_id),
  FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
  FOREIGN KEY (youth_id) REFERENCES Youth_profile(youth_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. BUDGET_CATEGORY — budget line items per term
CREATE TABLE IF NOT EXISTS Budget_category (
  category_id     INT AUTO_INCREMENT PRIMARY KEY,
  term_id         INT NULL,
  category_name   VARCHAR(150) NOT NULL,
  allocated_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 9. PROGRAM_PROJECT — CBYDP programs/projects (defined before Budget_transaction, which references it)
CREATE TABLE IF NOT EXISTS Program_project (
  project_id      INT AUTO_INCREMENT PRIMARY KEY,
  term_id         INT NULL,
  title           VARCHAR(150) NOT NULL,
  description     VARCHAR(2000),
  category        ENUM('Health','Education','Sports','Environment','Livelihood','Governance','Social Inclusion','Active Citizenship') DEFAULT 'Social Inclusion',
  target_beneficiaries VARCHAR(255),
  budget_allocated DECIMAL(12,2) DEFAULT 0,
  start_date      DATE,
  end_date        DATE,
  status          ENUM('proposed','ongoing','completed','cancelled') NOT NULL DEFAULT 'proposed',
  lead_official_id INT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_project_status (status),
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL,
  FOREIGN KEY (lead_official_id) REFERENCES Sk_official(official_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 10. BUDGET_TRANSACTION — income/expense entries
CREATE TABLE IF NOT EXISTS Budget_transaction (
  transaction_id  INT AUTO_INCREMENT PRIMARY KEY,
  category_id     INT NULL,
  event_id        INT NULL,
  project_id      INT NULL,
  type            ENUM('income','expense') NOT NULL,
  amount          DECIMAL(12,2) NOT NULL,
  description     VARCHAR(255) NOT NULL,
  transaction_date DATE NOT NULL,
  receipt_path    VARCHAR(255),
  recorded_by     INT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tx_date (transaction_date),
  INDEX idx_tx_type (type),
  FOREIGN KEY (category_id) REFERENCES Budget_category(category_id) ON DELETE SET NULL,
  FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE SET NULL,
  FOREIGN KEY (project_id) REFERENCES Program_project(project_id) ON DELETE SET NULL,
  FOREIGN KEY (recorded_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. SCHOLARSHIP — scholarship programs offered
CREATE TABLE IF NOT EXISTS Scholarship (
  scholarship_id  INT AUTO_INCREMENT PRIMARY KEY,
  term_id         INT NULL,
  name            VARCHAR(150) NOT NULL,
  description     VARCHAR(2000),
  slots           INT DEFAULT 0,
  amount_per_slot DECIMAL(12,2) DEFAULT 0,
  requirements    VARCHAR(1000),
  application_deadline DATE,
  status          ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. SCHOLARSHIP_APPLICATION — youth applications
CREATE TABLE IF NOT EXISTS Scholarship_application (
  application_id   INT AUTO_INCREMENT PRIMARY KEY,
  scholarship_id   INT NOT NULL,
  youth_id         INT NOT NULL,
  document_path    VARCHAR(255),
  status           ENUM('pending','approved','rejected','disbursed') NOT NULL DEFAULT 'pending',
  remarks          VARCHAR(500),
  reviewed_by      INT NULL,
  reviewed_at      DATETIME,
  applied_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_scholarship_youth (scholarship_id, youth_id),
  INDEX idx_application_status (status),
  FOREIGN KEY (scholarship_id) REFERENCES Scholarship(scholarship_id) ON DELETE CASCADE,
  FOREIGN KEY (youth_id) REFERENCES Youth_profile(youth_id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Document_fee_policy (
  document_type VARCHAR(60) PRIMARY KEY,
  is_free BOOLEAN NOT NULL DEFAULT FALSE,
  revision INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
INSERT IGNORE INTO Document_fee_policy (document_type) VALUES
  ('Certificate of Indigency'), ('Certificate of Residency'), ('Good Moral Certificate'),
  ('SK Clearance'), ('Barangay ID Endorsement');
UPDATE Document_fee_policy SET is_free = TRUE WHERE document_type = 'Certificate of Indigency';

-- 13. DOCUMENT_REQUEST — certificates/documents requested by youth
CREATE TABLE IF NOT EXISTS Document_request (
  request_id    INT AUTO_INCREMENT PRIMARY KEY,
  youth_id      INT NOT NULL,
  document_type ENUM('Certificate of Indigency','Certificate of Residency','Good Moral Certificate','SK Clearance','Barangay ID Endorsement','Other') NOT NULL,
  purpose       VARCHAR(255),
  status        ENUM('pending','processing','ready','released','rejected') NOT NULL DEFAULT 'pending',
  remarks       VARCHAR(500),
  pickup_at VARCHAR(16),
  pickup_location VARCHAR(160),
  barangay_received_at DATETIME,
  barangay_received_by INT,
  fee_status VARCHAR(16) CHECK (fee_status IN ('free','unconfirmed')),
  released_by   INT NULL,
  released_at   DATETIME,
  requested_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_request_status (status),
  FOREIGN KEY (youth_id) REFERENCES Youth_profile(youth_id) ON DELETE CASCADE,
  FOREIGN KEY (released_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Document_request_history (
  history_id   INT AUTO_INCREMENT PRIMARY KEY,
  request_id   INT NOT NULL,
  status       ENUM('pending','processing','ready','released','rejected') NOT NULL,
  recorded_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_document_history_request (request_id, history_id),
  FOREIGN KEY (request_id) REFERENCES Document_request(request_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. SK_RECORD — official SK resolutions, plans, minutes, and reports
CREATE TABLE IF NOT EXISTS Sk_record (
  record_id    INT AUTO_INCREMENT PRIMARY KEY,
  term_id      INT NULL,
  title        VARCHAR(180) NOT NULL,
  record_type  ENUM('Resolution','Meeting Minutes','CBYDP','ABYIP','Annual Budget','Accomplishment Report','Other','Meeting Notice','KK Assembly Minutes','Quarterly Financial Statement','Financial Report','Supplemental Budget','Disclosure Log') NOT NULL DEFAULT 'Other',
  description  VARCHAR(1000),
  record_date  DATE,
  file_path    VARCHAR(255) NOT NULL,
  uploaded_by  INT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sk_record_type (record_type),
  INDEX idx_sk_record_date (record_date),
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL,
  FOREIGN KEY (uploaded_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Youth_shared_record (
  record_id INT NOT NULL PRIMARY KEY,
  FOREIGN KEY (record_id) REFERENCES Sk_record(record_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 15. NOTIFICATIONS — in-app alerts
CREATE TABLE IF NOT EXISTS Notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  title           VARCHAR(150),
  message         VARCHAR(500),
  type            VARCHAR(50),
  link            VARCHAR(120),
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_user (user_id, is_read),
  FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 16. ANNOUNCEMENTS — published SK updates for youth and staff
CREATE TABLE IF NOT EXISTS Announcements (
  announcement_id INT AUTO_INCREMENT PRIMARY KEY,
  term_id         INT NULL,
  title           VARCHAR(150) NOT NULL,
  message         VARCHAR(1000) NOT NULL,
  category        VARCHAR(60) NOT NULL DEFAULT 'Community',
  publish_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by      INT NULL,
  is_published    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_announcement_publish (is_published, publish_at),
  FOREIGN KEY (term_id) REFERENCES Sk_term(term_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 17. AUDIT_LOG
CREATE TABLE IF NOT EXISTS Audit_log (
  log_id     INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NULL,
  action     VARCHAR(80) NOT NULL,
  entity     VARCHAR(50),
  entity_id  INT,
  details    VARCHAR(500),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_created (created_at),
  FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Record_delivery (
  delivery_id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL,
  sender_id INT NOT NULL,
  recipient_id INT,
  destination VARCHAR(30) NOT NULL,
  note VARCHAR(500),
  sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(16) NOT NULL CHECK (status IN ('sent','received','returned','logged')),
  reply VARCHAR(500),
  responded_at DATETIME,
  activity_date DATE,
  reference_text VARCHAR(180),
  FOREIGN KEY (record_id) REFERENCES Sk_record(record_id) ON DELETE RESTRICT,
  FOREIGN KEY (sender_id) REFERENCES Users(user_id),
  FOREIGN KEY (recipient_id) REFERENCES Users(user_id),
  INDEX delivery_inbox (recipient_id, status, delivery_id),
  CHECK ((destination='barangay' AND recipient_id IS NOT NULL AND status<>'logged')
    OR (destination<>'barangay' AND recipient_id IS NULL AND status='logged' AND activity_date IS NOT NULL AND reference_text IS NOT NULL))
) ENGINE=InnoDB;
