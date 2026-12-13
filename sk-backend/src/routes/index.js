const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticate, authenticateLoose } = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const { upload } = require('../middleware/upload');

const auth = require('../controllers/authController');
const users = require('../controllers/usersController');
const youth = require('../controllers/youthController');
const events = require('../controllers/eventsController');
const budget = require('../controllers/budgetController');
const programs = require('../controllers/programsController');
const scholarships = require('../controllers/scholarshipsController');
const documents = require('../controllers/documentsController');
const deliveries = require('../controllers/deliveriesController');
const records = require('../controllers/recordsController');
const settings = require('../controllers/settingsController');
const dash = require('../controllers/dashboardController');
const notifs = require('../controllers/notificationsController');
const announcements = require('../controllers/announcementsController');

const router = express.Router();
const admin = [authenticate, authorize('super_admin')];
const staff = [authenticate, authorize('super_admin', 'sk_official')];
const council = [authenticate, authorize('sk_official')];
const coordinator = [authenticate, authorize('coordinator')];
const youthOnly = [authenticate, authorize('youth')];
const signedIn = [authenticate];
const anyone = [authenticate, authorize('youth', 'sk_official', 'super_admin')];

// ----- Auth -----
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again in a few minutes.' } });
router.post('/auth/login', loginLimiter, auth.login);
router.get('/auth/me', authenticateLoose, auth.me);
router.patch('/auth/me', authenticateLoose, auth.updateMe);
router.post('/auth/change-password', authenticateLoose, auth.changePassword);

// ----- Users (admin) -----
router.get('/users', ...admin, users.listUsers);
router.post('/users/role-accounts', ...admin, users.createRoleAccounts);
router.post('/users/member-pair', ...admin, users.createMemberPair);
router.post('/users/officials', ...admin, users.createOfficial);
router.post('/users/admins', ...admin, users.createAdmin);
router.post('/users/barangay', ...admin, users.createBarangay);
router.post('/users/coordinators', ...admin, users.createCoordinator);
router.get('/team', ...coordinator, users.team);
router.patch('/team/:id', ...coordinator, users.assignCommittee);
router.patch('/users/:id', ...admin, users.updateUser);
router.post('/users/:id/reset-password', ...admin, users.resetPassword);

// ----- Youth profiling -----
router.get('/youth/me', ...youthOnly, youth.getMe);
router.get('/youth/puroks', ...anyone, youth.listPuroks);
router.post('/youth/import', ...staff, youth.importYouth);
router.get('/youth', ...staff, youth.listYouth);
router.post('/youth', ...staff, youth.createYouth);
router.get('/youth/:id', ...staff, youth.getYouth);
router.patch('/youth/:id', ...staff, youth.updateYouth);
router.patch('/youth/:id/status', ...staff, youth.setYouthStatus);
router.post('/youth/:id/create-account', ...staff, youth.createAccountForYouth);

// ----- Events & attendance -----
router.get('/events', ...anyone, events.listEvents);
router.post('/events', ...staff, events.createEvent);
router.get('/events/:id', ...anyone, events.getEvent);
router.patch('/events/:id', ...staff, events.updateEvent);
router.post('/events/:id/registration', ...youthOnly, events.setRegistration);
router.delete('/events/:id/registration', ...youthOnly, events.setRegistration);
router.post('/events/:id/attendance', ...staff, events.markAttendance);
router.delete('/events/:id/attendance/:youthId', ...staff, events.removeAttendance);

// ----- Budget -----
router.get('/budget/categories', ...council, budget.listCategories);
router.post('/budget/categories', ...council, budget.createCategory);
router.patch('/budget/categories/:id', ...council, budget.updateCategory);
router.get('/budget/transactions', ...council, budget.listTransactions);
router.post('/budget/transactions', ...council, upload.single('receipt'), budget.createTransaction);
router.delete('/budget/transactions/:id', ...council, budget.deleteTransaction);

// ----- Programs & projects -----
router.get('/projects', ...anyone, programs.listProjects);
router.post('/projects', ...staff, programs.createProject);
router.get('/projects/leads', ...staff, programs.listLeads);
router.get('/projects/:id', ...anyone, programs.getProject);
router.patch('/projects/:id', ...staff, programs.updateProject);

// ----- Scholarships -----
router.get('/scholarships', ...anyone, scholarships.listScholarships);
router.post('/scholarships', ...admin, scholarships.createScholarship);
router.patch('/scholarships/:id', ...admin, scholarships.updateScholarship);
router.post('/scholarships/:id/apply', ...youthOnly, upload.single('document'), scholarships.apply);
router.get('/scholarships/mine', ...youthOnly, scholarships.myApplications);
router.get('/scholarships/:id/applications', ...staff, scholarships.listApplications);
router.get('/scholarships/applications/:id/download', ...anyone, scholarships.downloadApplicationDocument);
router.patch('/scholarships/applications/:id', ...staff, scholarships.reviewApplication);

// ----- Document requests -----
router.get('/documents/fees', ...anyone, documents.feePolicies);
router.patch('/documents/fees', ...admin, documents.updateFeePolicy);
router.post('/documents', ...youthOnly, documents.createRequest);
router.get('/documents/mine', ...youthOnly, documents.myRequests);
router.get('/documents', ...staff, documents.listRequests);
router.patch('/documents/:id', ...council, documents.updateRequest);

// Only addressed barangay users can open a delivered copy or respond to it.
router.get('/deliveries/recipients', ...council, deliveries.recipients);
router.get('/deliveries', authenticate, authorize('sk_official','barangay','super_admin'), deliveries.list);
router.post('/deliveries', ...council, deliveries.create);
router.patch('/deliveries/:id', authenticate, authorize('barangay'), deliveries.respond);
router.get('/deliveries/:id/download', authenticate, authorize('barangay'), deliveries.download);

// ----- SK records and files -----
router.get('/records', ...anyone, records.list);
router.get('/records/:id/download', ...anyone, records.download);
router.patch('/records/:id/sharing', ...admin, records.setSharing);
router.post('/records', ...staff, upload.single('file'), records.create);
router.delete('/records/:id', ...admin, records.remove);

// ----- Settings -----
router.get('/terms', ...anyone, settings.listTerms);
router.post('/terms', ...admin, settings.createTerm);
router.post('/terms/:id/activate', ...admin, settings.activateTerm);
router.get('/settings', ...anyone, settings.getSettings);
router.patch('/settings', ...admin, settings.updateSettings);

// ----- Announcements -----
router.get('/announcements', ...anyone, announcements.list);
router.post('/announcements', ...staff, announcements.create);
router.delete('/announcements/:id', ...staff, announcements.remove);

// ----- Notifications -----
router.get('/notifications', ...signedIn, notifs.list);
router.get('/notifications/unread-count', ...signedIn, notifs.unreadCount);
router.patch('/notifications/read-all', ...signedIn, notifs.markAllRead);
router.patch('/notifications/:id/read', ...signedIn, notifs.markRead);

// ----- Dashboards -----
router.get('/dashboard/admin', ...staff, dash.adminDashboard);
router.get('/dashboard/reports', ...staff, dash.reports);
router.get('/dashboard/youth', ...youthOnly, dash.youthDashboard);

module.exports = router;
