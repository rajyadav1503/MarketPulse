const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const auth = require('../controllers/authController');
const users = require('../controllers/userController');
const companies = require('../controllers/companyController');
const contacts = require('../controllers/contactController');
const leads = require('../controllers/leadController');
const activities = require('../controllers/activityController');
const campaigns = require('../controllers/campaignController');
const tasks = require('../controllers/taskController');
const notifications = require('../controllers/notificationController');
const analytics = require('../controllers/analyticsController');
const tracking = require('../controllers/trackingController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/error');

/* ---------------- Auth ---------------- */
router.post(
  '/auth/register',
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Enter a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  auth.register
);
router.post('/auth/login', [body('email').isEmail().withMessage('Enter a valid email'), body('password').notEmpty().withMessage('Password is required')], validate, auth.login);
router.post('/auth/logout', protect, auth.logout);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, auth.updateProfile);
router.put(
  '/auth/change-password',
  protect,
  [body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')],
  validate,
  auth.changePassword
);

/* ---------------- Users (admin) ---------------- */
router.get('/users', protect, authorize('admin', 'sales_manager'), users.listUsers);
router.get('/users/:id', protect, authorize('admin', 'sales_manager'), users.getUser);
router.post('/users', protect, authorize('admin'), users.createUser);
router.put('/users/:id', protect, authorize('admin'), users.updateUser);
router.delete('/users/:id', protect, authorize('admin'), users.deleteUser);

/* ---------------- Companies ---------------- */
router.get('/companies', protect, companies.listCompanies);
router.get('/companies/meta/filters', protect, companies.companyFilters);
router.get('/companies/:id', protect, companies.getCompany);
router.post('/companies', protect, authorize('admin', 'sales_manager'), companies.createCompany);
router.put('/companies/:id', protect, authorize('admin', 'sales_manager', 'sales_rep'), companies.updateCompany);
router.put('/companies/:id/assign', protect, authorize('admin', 'sales_manager'), companies.assignCompany);
router.delete('/companies/:id', protect, authorize('admin', 'sales_manager'), companies.deleteCompany);

/* ---------------- Contacts ---------------- */
router.get('/contacts', protect, contacts.listContacts);
router.get('/contacts/:id', protect, contacts.getContact);
router.post('/contacts', protect, authorize('admin', 'sales_manager', 'sales_rep'), contacts.createContact);
router.put('/contacts/:id', protect, authorize('admin', 'sales_manager', 'sales_rep'), contacts.updateContact);
router.delete('/contacts/:id', protect, authorize('admin', 'sales_manager'), contacts.deleteContact);

/* ---------------- Leads ---------------- */
router.get('/leads', protect, leads.listLeads);
router.get('/leads/meta/pipeline', protect, leads.leadPipeline);
router.get('/leads/:id', protect, leads.getLead);
router.post('/leads', protect, authorize('admin', 'sales_manager', 'sales_rep'), leads.createLead);
router.put('/leads/:id', protect, authorize('admin', 'sales_manager', 'sales_rep'), leads.updateLead);
router.delete('/leads/:id', protect, authorize('admin', 'sales_manager'), leads.deleteLead);

/* ---------------- Activities ---------------- */
router.get('/activities', protect, activities.listActivities);
router.get('/activities/meta/summary', protect, activities.activitySummary);
router.get('/activities/company/:companyId', protect, activities.companyActivities);
router.post('/activities', protect, activities.createActivity);

/* ---------------- Campaigns ---------------- */
router.get('/campaigns', protect, campaigns.listCampaigns);
router.post('/campaigns/preview-audience', protect, authorize('admin', 'marketing_manager'), campaigns.previewAudience);
router.get('/campaigns/:id', protect, campaigns.getCampaign);
router.post('/campaigns', protect, authorize('admin', 'marketing_manager'), campaigns.createCampaign);
router.put('/campaigns/:id', protect, authorize('admin', 'marketing_manager'), campaigns.updateCampaign);
router.delete('/campaigns/:id', protect, authorize('admin', 'marketing_manager'), campaigns.deleteCampaign);
router.post('/campaigns/:id/targets', protect, authorize('admin', 'marketing_manager'), campaigns.addTargets);
router.delete('/campaigns/:id/targets/:companyId', protect, authorize('admin', 'marketing_manager'), campaigns.removeTarget);
router.get('/campaigns/:id/analytics', protect, campaigns.campaignAnalytics);

/* ---------------- Tasks ---------------- */
router.get('/tasks', protect, tasks.listTasks);
router.get('/tasks/meta/due-soon', protect, tasks.dueSoonReminders);
router.post('/tasks', protect, tasks.createTask);
router.put('/tasks/:id', protect, tasks.updateTask);
router.delete('/tasks/:id', protect, tasks.deleteTask);

/* ---------------- Notifications ---------------- */
router.get('/notifications', protect, notifications.listNotifications);
router.put('/notifications/read-all', protect, notifications.markAllRead);
router.put('/notifications/:id/read', protect, [param('id').isMongoId().withMessage('Invalid notification id')], validate, notifications.markRead);
router.delete('/notifications/:id', protect, notifications.deleteNotification);

/* ---------------- Analytics ---------------- */
router.get('/analytics/dashboard', protect, analytics.dashboard);
router.get('/analytics/leads', protect, analytics.leads);
router.get('/analytics/companies', protect, analytics.companies);
router.get('/analytics/campaigns', protect, authorize('admin', 'marketing_manager', 'sales_manager'), analytics.campaigns);
router.get('/analytics/sales-performance', protect, authorize('admin', 'sales_manager'), analytics.salesPerformance);

/* ---------------- Visitor tracking (public demo site) ---------------- */
router.post('/tracking/events', tracking.trackEvent);
router.post('/tracking/contact-enquiry', tracking.contactEnquiry);
router.get('/tracking/companies', tracking.publicCompanies);
router.get('/tracking/visitor/:visitorId', tracking.visitorProfile);
router.get('/tracking/session', tracking.sessionToken);

module.exports = router;
