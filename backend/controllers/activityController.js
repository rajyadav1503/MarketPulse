const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const intentScoringService = require('../services/intentScoringService');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, assertObjectId } = require('../utils/query');

const listActivities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.company) filter.company = assertObjectId(req.query.company, 'company id');
  if (req.query.eventType) filter.eventType = req.query.eventType;

  if (req.user.role === 'sales_rep') {
    const companyIds = await Company.distinct('_id', { assignedTo: req.user._id });
    filter.company = filter.company ? filter.company : { $in: companyIds };
  }

  const [items, total] = await Promise.all([
    Activity.find(filter).sort({ occurredAt: -1 }).skip(skip).limit(limit).populate('company', 'name industry'),
    Activity.countDocuments(filter),
  ]);
  res.json({ success: true, items, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

const createActivity = asyncHandler(async (req, res) => {
  const { company, visitorId, sessionId, eventType, page: visitedPage, metadata } = req.body;
  assertObjectId(company, 'company id');
  const exists = await Company.exists({ _id: company });
  if (!exists) throw new ApiError(404, 'Company not found');

  const activity = await Activity.create({
    company,
    visitorId: visitorId || `manual_${req.user._id}`,
    sessionId: sessionId || `manual_${Date.now()}`,
    eventType,
    page: visitedPage || '/manual-entry',
    metadata: metadata || { source: 'manual' },
    dedupeKey: `manual:${company}:${eventType}:${Date.now()}`,
    occurredAt: new Date(),
  });
  const updated = await intentScoringService.recalculateCompanyIntent(company);
  res.status(201).json({ success: true, item: activity, company: updated });
});

const companyActivities = asyncHandler(async (req, res) => {
  const companyId = assertObjectId(req.params.companyId, 'company id');
  const items = await Activity.find({ company: companyId }).sort({ occurredAt: -1 }).limit(200);
  res.json({ success: true, items });
});

const activitySummary = asyncHandler(async (_req, res) => {
  const rows = await Activity.aggregate([
    { $group: { _id: '$eventType', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.json({ success: true, items: rows.map((r) => ({ eventType: r._id, count: r.count })), rules: intentScoringService.getRules() });
});

module.exports = { listActivities, createActivity, companyActivities, activitySummary };
