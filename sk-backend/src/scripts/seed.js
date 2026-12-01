// Demo data for local review only. Safe to re-run; records are identified by
// unique demo emails, term names, and titles so existing work is not overwritten.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { hash } = require('../utils/password');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'DemoSK2026!';
const DEMO_YOUTH_PASSWORD = process.env.DEMO_YOUTH_PASSWORD || 'YouthDemo2026!';
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');

function samplePdf(title, description) {
  const escapePdf = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, '?');
  const lines = [title, 'SAMPLE DEMO FILE - NOT AN OFFICIAL DOCUMENT', '', description];
  const stream = `BT /F1 18 Tf 54 740 Td (${escapePdf(lines[0])}) Tj /F1 10 Tf 0 -28 Td (${escapePdf(lines[1])}) Tj 0 -34 Td (${escapePdf(lines[3])}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((o, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}

async function main() {
  await fs.promises.mkdir(uploadDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadDir, 'demo-budget-receipt.pdf'), samplePdf('Demo Budget Receipt', 'Sample expense receipt for the SK Sports Fest.'), { flag: 'w' });
  await fs.promises.writeFile(path.join(uploadDir, 'demo-scholarship-requirements.pdf'), samplePdf('Demo Scholarship Requirements', 'Sample attachment for the SK Educational Assistance demo application.'), { flag: 'w' });
  await fs.promises.writeFile(path.join(uploadDir, 'demo-sk-resolution.pdf'), samplePdf('Sample SK Resolution No. 01', 'Sample resolution for the Records and Files demo. Not an official document.'), { flag: 'w' });
  await fs.promises.writeFile(path.join(uploadDir, 'demo-kk-minutes.pdf'), samplePdf('Sample KK Youth Assembly Minutes', 'Sample assembly notes for the Records and Files demo. Not an official document.'), { flag: 'w' });
  await fs.promises.writeFile(path.join(uploadDir, 'demo-cbydp.pdf'), samplePdf('Sample CBYDP 2026-2029', 'Sample youth development plan for the Records and Files demo. Not an official document.'), { flag: 'w' });

  const adminEmail = 'admin@demo.sk'; const youthEmail = 'juan@demo.sk';
  const [[adminRow]] = await pool.query('SELECT user_id FROM Users WHERE email = ?', [adminEmail]);
  let adminId = adminRow?.user_id;
  if (!adminId) {
    const [u] = await pool.query("INSERT INTO Users (full_name,email,password,role,must_change_password) VALUES (?,?,?,'super_admin',FALSE)",
      ['Demo SK Administrator', adminEmail, await hash(DEMO_PASSWORD)]);
    adminId = u.insertId;
  }

  const termName = 'Demo Term 2026-2029';
  let [[term]] = await pool.query('SELECT term_id FROM Sk_term WHERE term_name = ?', [termName]);
  if (!term) {
    const [[{ activeTerms }]] = await pool.query('SELECT COUNT(*) AS activeTerms FROM Sk_term WHERE is_active=TRUE');
    const [r] = await pool.query('INSERT INTO Sk_term (term_name,start_date,end_date,is_active) VALUES (?,\'2026-11-30\',\'2029-11-30\',?)', [termName, activeTerms === 0]);
    term = { term_id: r.insertId };
  }
  await pool.query("INSERT INTO Barangay_settings (barangay_name,city_municipality,province) SELECT 'Barangay Lucero','Bolinao','Pangasinan' WHERE NOT EXISTS (SELECT 1 FROM Barangay_settings)");
  await pool.query("UPDATE Barangay_settings SET barangay_name='Barangay Lucero',city_municipality='Bolinao',province='Pangasinan' WHERE (barangay_name='Barangay San Isidro' AND city_municipality='Lingayen') OR (barangay_name='Barangay Demo' AND city_municipality='Lingayen')");
  const records = [
    ['SK Resolution No. 01 - Demo','Resolution','Sample resolution file. Not an official document.','/uploads/demo-sk-resolution.pdf','2026-12-01'],
    ['KK Youth Assembly Minutes - Demo','Meeting Minutes','Sample minutes file. Not an official record.','/uploads/demo-kk-minutes.pdf','2026-11-28'],
    ['CBYDP 2026-2029 - Demo','CBYDP','Sample youth development plan. Not an official plan.','/uploads/demo-cbydp.pdf','2026-11-30'],
  ];
  for (const [title,type,description,file,date] of records) {
    await pool.query(`INSERT INTO Sk_record (term_id,title,record_type,description,record_date,file_path,uploaded_by)
      SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM Sk_record WHERE term_id=? AND title=?)`, [term.term_id,title,type,description,date,file,adminId,term.term_id,title]);
  }

  const officials = [
    ['Maria Santos','maria@demo.sk','SK Chairperson','Youth Development'],
    ['Rafael Cruz','rafael@demo.sk','SK Secretary','Governance'],
    ['Angela Reyes','angela@demo.sk','SK Treasurer','Finance'],
    ['Jose Lim','jose@demo.sk','SK Kagawad','Sports and Recreation'],
    ['Denise Cruz','denise@demo.sk','SK Kagawad','Education'],
  ];
  const officialUserIds = [];
  for (const [name,email,position,committee] of officials) {
    let [[u]] = await pool.query('SELECT user_id FROM Users WHERE email=?', [email]);
    if (!u) {
      const [r] = await pool.query("INSERT INTO Users (full_name,email,password,role,must_change_password) VALUES (?,?,?,'sk_official',FALSE)", [name,email,await hash(DEMO_PASSWORD)]);
      u = { user_id:r.insertId };
    }
    officialUserIds.push(u.user_id);
    await pool.query('INSERT INTO Sk_official (user_id,term_id,position,committee,status) SELECT ?,?,?,?,\'active\' WHERE NOT EXISTS (SELECT 1 FROM Sk_official WHERE user_id=?)', [u.user_id,term.term_id,position,committee,u.user_id]);
  }

  const youthRows = [
    ['Juan Dela Cruz','2005-03-12','Male','Purok 1','In-School Youth','College'],
    ['Ana Reyes','2002-07-01','Female','Purok 2','Out-of-School Youth','High School'],
    ['Pedro Lopez','2000-01-20','Male','Purok 1','Working Youth','Vocational'],
    ['Liza Mendoza','2006-09-15','Female','Purok 3','In-School Youth','Senior High School'],
    ['Carlo Bautista','2003-11-30','Male','Purok 2','Youth with Specific Needs','College'],
    ['Mika Flores','2004-05-22','Female','Purok 4','In-School Youth','College'],
    ['Noel Garcia','2001-08-09','Male','Purok 3','Working Youth','High School'],
    ['Sofia Ramos','2007-02-17','Female','Purok 4','In-School Youth','Senior High School'],
  ];
  const youthIds = [];
  for (const [name,birth,sex,purok,classification,education] of youthRows) {
    let [[y]] = await pool.query('SELECT youth_id,user_id FROM Youth_profile WHERE full_name=? AND purok_sitio=?', [name,purok]);
    if (!y) {
      const age = new Date().getFullYear() - Number(birth.slice(0,4));
      const [r] = await pool.query(`INSERT INTO Youth_profile (full_name,birthdate,age,sex,purok_sitio,email,youth_classification,educational_attainment,is_registered_sk_voter,is_registered_national_voter,attended_kk_assembly,created_by)
        VALUES (?,?,?,?,?,?,?, ?,TRUE,TRUE,TRUE,?)`, [name,birth,age,sex,purok,`${name.toLowerCase().replace(/ /g,'.')}@demo.sk`,classification,education,adminId]);
      y = { youth_id:r.insertId,user_id:null };
    }
    youthIds.push(y.youth_id);
    if (name === 'Juan Dela Cruz' && !y.user_id) {
      let [[u]] = await pool.query('SELECT user_id FROM Users WHERE email=?', [youthEmail]);
      if (!u) {
        const [r] = await pool.query("INSERT INTO Users (full_name,email,password,role,must_change_password) VALUES (?,?,?,'youth',FALSE)", [name,youthEmail,await hash(DEMO_YOUTH_PASSWORD)]);
        u = { user_id:r.insertId };
      }
      await pool.query('UPDATE Youth_profile SET user_id=?,email=? WHERE youth_id=?', [u.user_id,youthEmail,y.youth_id]);
    }
  }
  const [[chair]] = await pool.query("SELECT official_id FROM Sk_official WHERE term_id=? AND position='SK Chairperson' LIMIT 1", [term.term_id]);

  const eventSpecs = [
    ['Barangay Sports Fest','Sports','Barangay Covered Court',30,15000,'Ongoing community sports program for youth.'],
    ['KK Youth Assembly','Leadership','Barangay Hall',10,5000,'Quarterly youth consultation and planning assembly.'],
    ['Linis Ilog, Luntiang Barangay','Environment','Riverside entrance',45,8000,'Community clean-up and tree planting activity.'],
  ];
  const eventIds = [];
  for (const [title,category,venue,days,budget,description] of eventSpecs) {
    let [[e]] = await pool.query('SELECT event_id FROM Event WHERE title=? AND term_id=?', [title,term.term_id]);
    if (!e) { const [r] = await pool.query(`INSERT INTO Event (term_id,title,description,category,venue,event_date,budget_allocated,status,created_by)
      VALUES (?,?,?,?,?,DATE_ADD(CURDATE(),INTERVAL ? DAY),?,'planned',?)`, [term.term_id,title,description,category,venue,days,budget,adminId]); e={event_id:r.insertId}; }
    eventIds.push(e.event_id);
  }
  const announcementSpecs = [
    ['KK Youth Assembly — Lucero','Inaanyayahan ang mga kabataan ng Barangay Lucero sa susunod na KK Youth Assembly sa Barangay Hall. Magdala ng school ID o anumang valid ID para sa registration.','Community'],
    ['Registration para sa Barangay Sports Fest','Bukas ang pagpapalista para sa youth sports activities. Makipag-ugnayan sa SK office o sa inyong purok representative para sa detalye ng schedule at requirements.','Sports'],
  ];
  for (const [title,message,category] of announcementSpecs) {
    const [[existing]] = await pool.query('SELECT announcement_id FROM Announcements WHERE title=? LIMIT 1', [title]);
    if (!existing) await pool.query('INSERT INTO Announcements (term_id,title,message,category,created_by,is_published) VALUES (?,?,?,?,?,TRUE)',
      [term.term_id,title,message,category,adminId]);
  }
  for (const yid of youthIds.slice(0,4)) await pool.query('INSERT IGNORE INTO Event_attendance (event_id,youth_id,remarks) VALUES (?,?,?)', [eventIds[1],yid,'Demo attendance record']);

  const categories = [['Sports Development',50000],['Education Support',80000],['Environment and Clean-up',20000]];
  const categoryIds=[];
  for (const [name,amount] of categories) {
    let [[c]] = await pool.query('SELECT category_id FROM Budget_category WHERE term_id=? AND category_name=?', [term.term_id,name]);
    if (!c) { const [r] = await pool.query('INSERT INTO Budget_category (term_id,category_name,allocated_amount) VALUES (?,?,?)', [term.term_id,name,amount]); c={category_id:r.insertId}; }
    categoryIds.push(c.category_id);
  }
  await pool.query(`INSERT INTO Budget_transaction (category_id,type,amount,description,transaction_date,recorded_by)
    SELECT ?, 'income',150000,'SK Annual Youth Development Fund - demo',CURDATE(),?
    WHERE NOT EXISTS (SELECT 1 FROM Budget_transaction WHERE description='SK Annual Youth Development Fund - demo')`, [categoryIds[0],adminId]);

  const projects = [
    ['SK Educational Assistance','Education','College and senior high school learners',80000,'ongoing'],
    ['Youth Sports Development','Sports','Youth ages 15 to 24',50000,'ongoing'],
    ['Green Barangay Initiative','Environment','Youth volunteers and households',20000,'proposed'],
  ];
  const projectIds=[];
  for (const [title,category,target,budget,status] of projects) {
    let [[p]] = await pool.query('SELECT project_id FROM Program_project WHERE term_id=? AND title=?', [term.term_id,title]);
    if (!p) { const [r] = await pool.query(`INSERT INTO Program_project (term_id,title,description,category,target_beneficiaries,budget_allocated,start_date,end_date,status,lead_official_id)
      VALUES (?,?,?, ?,?, ?,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 6 MONTH),?,?)`, [term.term_id,title,`Demo CBYDP project: ${title}.`,category,target,budget,status,chair?.official_id || null]); p={project_id:r.insertId}; }
    projectIds.push(p.project_id);
  }
  await pool.query(`INSERT INTO Budget_transaction (category_id,event_id,project_id,type,amount,description,transaction_date,receipt_path,recorded_by)
    SELECT ?,?,?, 'expense',4200,'Sports equipment purchase - sample receipt',CURDATE(),'/uploads/demo-budget-receipt.pdf',?
    WHERE NOT EXISTS (SELECT 1 FROM Budget_transaction WHERE description='Sports equipment purchase - sample receipt')`, [categoryIds[0],eventIds[0],projectIds[1],adminId]);
  await pool.query(`INSERT INTO Budget_transaction (category_id,project_id,type,amount,description,transaction_date,recorded_by)
    SELECT ?,?,'expense',6500,'Learning kits for student beneficiaries - demo',CURDATE(),?
    WHERE NOT EXISTS (SELECT 1 FROM Budget_transaction WHERE description='Learning kits for student beneficiaries - demo')`, [categoryIds[1],projectIds[0],adminId]);

  let [[sch]] = await pool.query('SELECT scholarship_id FROM Scholarship WHERE term_id=? AND name=?', [term.term_id,'SK Educational Assistance']);
  if (!sch) { const [r] = await pool.query(`INSERT INTO Scholarship (term_id,name,description,slots,amount_per_slot,requirements,application_deadline,status)
    VALUES (?,?,?,20,3000,'Certificate of enrollment, report card, barangay clearance',DATE_ADD(CURDATE(),INTERVAL 60 DAY),'open')`, [term.term_id,'SK Educational Assistance','Financial assistance for eligible students in the barangay.']); sch={scholarship_id:r.insertId}; }
  const [[juan]] = await pool.query("SELECT youth_id FROM Youth_profile WHERE full_name='Juan Dela Cruz' AND purok_sitio='Purok 1'");
  await pool.query(`INSERT INTO Scholarship_application (scholarship_id,youth_id,document_path,status,remarks)
    SELECT ?,?,'/uploads/demo-scholarship-requirements.pdf','pending','Sample application for review'
    WHERE NOT EXISTS (SELECT 1 FROM Scholarship_application WHERE scholarship_id=? AND youth_id=?)`, [sch.scholarship_id,juan.youth_id,sch.scholarship_id,juan.youth_id]);

  let [[req]] = await pool.query('SELECT request_id FROM Document_request WHERE youth_id=? AND purpose=?', [juan.youth_id,'Demo record for review']);
  if (!req) await pool.query("INSERT INTO Document_request (youth_id,document_type,purpose,status) VALUES (?,'Certificate of Residency','Demo record for review','pending')", [juan.youth_id]);
  const [[juanUser]] = await pool.query('SELECT user_id FROM Users WHERE email=?', [youthEmail]);
  const notificationSpecs = [
    [adminId,'Demo workspace is ready','Sample profiles, events, budget entries, and files are available for review.','system','dashboard'],
    [juanUser.user_id,'Welcome to the Lucero Youth Portal','You can explore upcoming SK events, scholarships, announcements, and document requests.','info','dashboard'],
    [juanUser.user_id,'Scholarship application received','Your sample SK Educational Assistance application is queued for review.','scholarship','scholarships'],
    [juanUser.user_id,'Document request received','Your sample Certificate of Residency request is pending review.','document','documents'],
    ...officialUserIds.map((userId) => [userId,'Welcome to the SK Lucero workspace','Demo governance data and pending youth requests are available for review.','system','dashboard']),
  ];
  for (const [userId,title,message,type,link] of notificationSpecs) {
    const [[existing]] = await pool.query('SELECT notification_id FROM Notifications WHERE user_id=? AND title=? LIMIT 1', [userId,title]);
    if (!existing) await pool.query('INSERT INTO Notifications (user_id,title,message,type,link,is_read) VALUES (?,?,?,?,?,FALSE)',
      [userId,title,message,type,link]);
  }
  const demoActivity = [
    ['demo.seed','Demo workspace data loaded'], ['event.create','Barangay Sports Fest'], ['scholarship.create','SK Educational Assistance'],
  ];
  for (const [action,details] of demoActivity) {
    await pool.query(`INSERT INTO Audit_log (user_id,action,entity,details)
      SELECT ?,?,'Demo',? WHERE NOT EXISTS (SELECT 1 FROM Audit_log WHERE action=? AND details=?)`, [adminId,action,details,action,details]);
  }
  console.log('[Seed] Demo workspace ready.');
  console.log(`[Seed] Admin: ${adminEmail} / ${DEMO_PASSWORD}`);
  console.log(`[Seed] Youth: ${youthEmail} / ${DEMO_YOUTH_PASSWORD}`);
  console.log(`[Seed] Official logins: ${officials.map(([,email]) => email).join(', ')} / ${DEMO_PASSWORD}`);
  console.log('[Seed] Includes 5 officials, 8 youth, events and attendance, announcements, notifications, budget, projects, scholarship, application, document request, and sample PDF files.');
}

main().then(() => pool.end()).catch(async (e) => { console.error('[Seed] Failed:', e.message); await pool.end(); process.exit(1); });
