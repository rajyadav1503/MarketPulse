const analyticsService = require('../services/analyticsService');
const intentScoringService = require('../services/intentScoringService');
const { asyncHandler } = require('../utils/ApiError');

const dashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboard(req.user);
  res.json({ success: true, ...data, scoringRules: intentScoringService.getRules() });
});

const leads = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.getLeadAnalytics(req.user)) });
});

const companies = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.getCompanyAnalytics(req.user)) });
});

const campaigns = asyncHandler(async (_req, res) => {
  res.json({ success: true, items: await analyticsService.getCampaignAnalytics() });
});

const salesPerformance = asyncHandler(async (_req, res) => {
  res.json({ success: true, items: await analyticsService.getSalesPerformance() });
});

module.exports = { dashboard, leads, companies, campaigns, salesPerformance };
