const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const notificationService = require('../services/notificationService');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate, assertObjectId } = require('../utils/query');

function buildAudienceFilter(campaign) {
  const filter = { archived: false };
  if (campaign.targetIndustry) filter.industry = campaign.targetIndustry;
  if (campaign.targetLocation) filter.location = new RegExp(escapeRegex(campaign.targetLocation), 'i');
  if (campaign.minIntentScore) filter.intentScore = { $gte: campaign.minIntentScore };
  if (campaign.targetSize?.length) filter.size = { $in: campaign.targetSize };
  return filter;
}

const listCampaigns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['createdAt', 'startDate', 'name', 'status'], { field: 'createdAt' });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.name = new RegExp(escapeRegex(req.query.search), 'i');

  const result = await paginate(Campaign, filter, { page, limit, skip }, sort, [{ path: 'createdBy', select: 'firstName lastName' }]);
  const counts = await CampaignAccount.aggregate([
    { $match: { campaign: { $in: result.items.map((c) => c._id) } } },
    { $group: { _id: '$campaign', targeted: { $sum: 1 }, enquiries: { $sum: '$enquiries' }, converted: { $sum: '$convertedLeads' } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c]));
  const items = result.items.map((campaign) => {
    const stats = map.get(String(campaign._id)) || { targeted: 0, enquiries: 0, converted: 0 };
    return { ...campaign.toJSON(), stats };
  });
  res.json({ success: true, items, meta: result.meta });
});

const previewAudience = asyncHandler(async (req, res) => {
  const { targetIndustry, targetLocation, minIntentScore, targetSize } = req.body;
  const filter = buildAudienceFilter({
    targetIndustry,
    targetLocation,
    minIntentScore: Number(minIntentScore) || 0,
    targetSize: Array.isArray(targetSize) ? targetSize : targetSize ? [targetSize] : [],
  });
  const companies = await Company.find(filter).sort({ intentScore: -1 }).limit(100).select('name industry location size intentScore status employeeCount');
  const contactCount = await Contact.countDocuments({ company: { $in: companies.map((c) => c._id) } });
  res.json({ success: true, companies, contactCount, total: companies.length });
});

const getCampaign = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'campaign id');
  const campaign = await Campaign.findById(req.params.id).populate('createdBy', 'firstName lastName');
  if (!campaign) throw new ApiError(404, 'Campaign not found');

  const accounts = await CampaignAccount.find({ campaign: campaign._id })
    .populate('company', 'name industry location size intentScore status')
    .sort({ addedAt: -1 });
  res.json({ success: true, item: campaign, accounts });
});

const createCampaign = asyncHandler(async (req, res) => {
  const { name, description, targetIndustry, targetLocation, minIntentScore, targetSize, startDate, endDate, status } = req.body;
  if (!name) throw new ApiError(422, 'Campaign name is required');
  const campaign = await Campaign.create({
    name,
    description,
    targetIndustry,
    targetLocation,
    minIntentScore: Number(minIntentScore) || 0,
    targetSize: targetSize || [],
    startDate,
    endDate,
    status: status || 'Draft',
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, item: campaign });
});

const updateCampaign = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'campaign id');
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found');
  const fields = ['name', 'description', 'targetIndustry', 'targetLocation', 'minIntentScore', 'targetSize', 'startDate', 'endDate', 'status'];
  fields.forEach((key) => {
    if (req.body[key] !== undefined) campaign[key] = req.body[key];
  });
  await campaign.save();

  if (campaign.status === 'Completed') {
    const accountCount = await CampaignAccount.countDocuments({ campaign: campaign._id });
    await notificationService.notifyUsers([campaign.createdBy], {
      type: 'campaign_target',
      title: 'Campaign completed',
      message: `${campaign.name} completed with ${accountCount} targeted accounts.`,
      link: `/campaigns/${campaign._id}`,
    });
  }
  res.json({ success: true, item: campaign });
});

const deleteCampaign = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'campaign id');
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found');
  if (req.query.hard === 'true') {
    await CampaignAccount.deleteMany({ campaign: campaign._id });
    await Lead.updateMany({ campaign: campaign._id }, { campaign: null });
    await campaign.deleteOne();
    return res.json({ success: true, message: 'Campaign deleted' });
  }
  campaign.status = 'Completed';
  await campaign.save();
  res.json({ success: true, message: 'Campaign archived' });
});

const addTargets = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'campaign id');
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found');
  const ids = Array.isArray(req.body.companyIds) ? req.body.companyIds : [];
  if (!ids.length) throw new ApiError(422, 'Select at least one company');
  ids.forEach((id) => assertObjectId(id, 'company id'));

  const ops = ids.map((company) => ({
    updateOne: {
      filter: { campaign: campaign._id, company },
      update: { $setOnInsert: { campaign: campaign._id, company, status: 'Targeted' } },
      upsert: true,
    },
  }));
  await CampaignAccount.bulkWrite(ops);

  if (campaign.status === 'Active') {
    await notificationService.createNotification(campaign.createdBy, {
      type: 'campaign_target',
      title: 'Campaign targets updated',
      message: `${ids.length} companies added to ${campaign.name}.`,
      link: `/campaigns/${campaign._id}`,
    });
  }
  const accounts = await CampaignAccount.find({ campaign: campaign._id }).populate('company', 'name industry size intentScore');
  res.status(201).json({ success: true, accounts });
});

const removeTarget = asyncHandler(async (req, res) => {
  await CampaignAccount.findOneAndDelete({ campaign: req.params.id, company: req.params.companyId });
  res.json({ success: true, message: 'Company removed from campaign' });
});

const campaignAnalytics = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'campaign id');
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found');

  const accounts = await CampaignAccount.find({ campaign: campaign._id }).populate('company', 'name industry location size intentScore');
  const companyIds = accounts.map((a) => a.company?._id).filter(Boolean);
  const [contacts, leads] = await Promise.all([
    Contact.countDocuments({ company: { $in: companyIds } }),
    Lead.find({ company: { $in: companyIds } }).select('status dealValue company'),
  ]);

  const enquiries = accounts.reduce((sum, a) => sum + (a.enquiries || 0), 0);
  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;
  const totalTargeted = accounts.length;

  res.json({
    success: true,
    analytics: {
      totalTargetedCompanies: totalTargeted,
      totalContactsTargeted: contacts,
      enquiries,
      convertedLeads,
      conversionRate: totalTargeted ? Number(((convertedLeads / totalTargeted) * 100).toFixed(1)) : 0,
      pipelineValue: leads.filter((l) => l.status !== 'Lost').reduce((s, l) => s + l.dealValue, 0),
      byIndustry: Object.entries(
        accounts.reduce((acc, a) => {
          const key = a.company?.industry || 'Unknown';
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {})
      ).map(([industry, count]) => ({ industry, count })),
    },
    accounts,
  });
});

module.exports = {
  listCampaigns,
  previewAudience,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  addTargets,
  removeTarget,
  campaignAnalytics,
};
