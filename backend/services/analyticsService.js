const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

const oid = (id) => new mongoose.Types.ObjectId(String(id));

/** Returns a Mongo filter that limits company data for the given user. */
async function companyScope(user) {
  if (user.role === 'sales_rep') {
    const leadCompanyIds = await Lead.distinct('company', { assignedTo: user._id });
    return { archived: false, $or: [{ assignedTo: user._id }, { _id: { $in: leadCompanyIds } }] };
  }
  return { archived: false };
}

async function leadScope(user) {
  return user.role === 'sales_rep' ? { assignedTo: user._id } : {};
}

async function getDashboard(user) {
  const cScope = await companyScope(user);
  const lScope = await leadScope(user);

  const companyIds = user.role === 'sales_rep' ? await Company.distinct('_id', cScope) : null;
  const contactFilter = companyIds ? { company: { $in: companyIds } } : {};
  const activityFilter = companyIds ? { company: { $in: companyIds } } : {};

  const [totalCompanies, totalContacts, totalLeads, highIntentAccounts, activeCampaigns, convertedLeads, pipelineAgg] =
    await Promise.all([
      Company.countDocuments(cScope),
      Contact.countDocuments(contactFilter),
      Lead.countDocuments(lScope),
      Company.countDocuments({ ...cScope, intentScore: { $gte: 70 } }),
      Campaign.countDocuments({ status: 'Active' }),
      Lead.countDocuments({ ...lScope, status: 'Converted' }),
      Lead.aggregate([
        { $match: { status: { $nin: ['Lost'] }, ...(user.role === 'sales_rep' ? { assignedTo: oid(user._id) } : {}) } },
        { $group: { _id: null, total: { $sum: '$dealValue' } } },
      ]),
    ]);

  const conversionRate = totalLeads ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;

  const [leadsByStatus, companiesByIndustry, monthlyLeadsRaw, highIntentCompanies, recentActivities, recentLeads, upcomingTasks, recentNotifications, salesPerformance, campaignPerformance] =
    await Promise.all([
      Lead.aggregate([{ $match: lScope }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Company.aggregate([{ $match: cScope }, { $group: { _id: '$industry', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Lead.aggregate([
        { $match: lScope },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Company.find({ ...cScope, intentScore: { $gte: 40 } })
        .sort({ intentScore: -1 })
        .limit(6)
        .populate('assignedTo', 'firstName lastName')
        .select('name industry location intentScore size status assignedTo updatedAt'),
      Activity.find(activityFilter).sort({ occurredAt: -1 }).limit(8).populate('company', 'name'),
      Lead.find(lScope).sort({ createdAt: -1 }).limit(6).populate('company', 'name').populate('assignedTo', 'firstName lastName'),
      Task.find({
        ...(user.role === 'sales_rep' ? { assignedTo: user._id } : {}),
        status: { $ne: 'Completed' },
      })
        .sort({ dueDate: 1 })
        .limit(6)
        .populate('assignedTo', 'firstName lastName')
        .populate('company', 'name'),
      Notification.find({ user: user._id }).sort({ createdAt: -1 }).limit(6),
      Lead.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            totalLeads: { $sum: 1 },
            converted: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] } },
            pipeline: { $sum: { $cond: [{ $ne: ['$status', 'Lost'] }, '$dealValue', 0] } },
            revenue: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, '$dealValue', 0] } },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            userId: '$_id',
            name: { $concat: [{ $ifNull: ['$user.firstName', 'Unassigned'] }, ' ', { $ifNull: ['$user.lastName', ''] }] },
            totalLeads: 1,
            converted: 1,
            pipeline: 1,
            revenue: 1,
            conversionRate: {
              $cond: [{ $gt: ['$totalLeads', 0] }, { $round: [{ $multiply: [{ $divide: ['$converted', '$totalLeads'] }, 100] }, 1] }, 0],
            },
          },
        },
      ]),
      CampaignAccount.aggregate([
        { $group: { _id: '$campaign', targeted: { $sum: 1 }, enquiries: { $sum: '$enquiries' }, converted: { $sum: '$convertedLeads' } } },
        { $lookup: { from: 'campaigns', localField: '_id', foreignField: '_id', as: 'campaign' } },
        { $unwind: { path: '$campaign', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            campaignId: '$_id',
            name: { $ifNull: ['$campaign.name', 'Unknown campaign'] },
            status: { $ifNull: ['$campaign.status', 'Draft'] },
            targeted: 1,
            enquiries: 1,
            converted: 1,
            conversionRate: {
              $cond: [{ $gt: ['$targeted', 0] }, { $round: [{ $multiply: [{ $divide: ['$converted', '$targeted'] }, 100] }, 1] }, 0],
            },
          },
        },
        { $sort: { targeted: -1 } },
        { $limit: 8 },
      ]),
    ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyLeads = monthlyLeadsRaw.map((m) => ({
    month: `${monthNames[m._id.month - 1]} ${String(m._id.year).slice(2)}`,
    count: m.count,
  }));

  return {
    kpis: {
      totalCompanies,
      totalContacts,
      totalLeads,
      highIntentAccounts,
      activeCampaigns,
      convertedLeads,
      conversionRate,
      revenuePipeline: pipelineAgg[0]?.total || 0,
    },
    leadsByStatus: leadsByStatus.map((l) => ({ status: l._id, count: l.count })),
    companiesByIndustry: companiesByIndustry.map((c) => ({ industry: c._id || 'Unspecified', count: c.count })),
    monthlyLeads,
    highIntentCompanies,
    salesPerformance,
    campaignPerformance,
    recentActivities,
    recentLeads,
    upcomingTasks,
    recentNotifications,
  };
}

async function getLeadAnalytics(user) {
  const scope = await leadScope(user);
  const [byStatus, bySource, byMonth, byOwner] = await Promise.all([
    Lead.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$dealValue' } } }]),
    Lead.aggregate([{ $match: scope }, { $group: { _id: '$source', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Lead.aggregate([
      { $match: scope },
      { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Lead.aggregate([
      { $match: scope },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, name: { $concat: [{ $ifNull: ['$user.firstName', 'Unassigned'] }, ' ', { $ifNull: ['$user.lastName', ''] }] }, count: 1 } },
    ]),
  ]);
  return {
    byStatus: byStatus.map((s) => ({ status: s._id, count: s.count, value: s.value })),
    bySource: bySource.map((s) => ({ source: s._id, count: s.count })),
    byMonth: byMonth.map((m) => ({ month: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`, count: m.count })),
    byOwner,
  };
}

async function getCompanyAnalytics(user) {
  const scope = await companyScope(user);
  const [byIndustry, bySize, byStatus, byLocation, intentBuckets] = await Promise.all([
    Company.aggregate([{ $match: scope }, { $group: { _id: '$industry', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Company.aggregate([{ $match: scope }, { $group: { _id: '$size', count: { $sum: 1 } } }]),
    Company.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Company.aggregate([{ $match: scope }, { $group: { _id: '$location', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    Company.aggregate([
      { $match: scope },
      {
        $bucket: {
          groupBy: '$intentScore',
          boundaries: [0, 40, 70, 101],
          default: 'Unknown',
          output: { count: { $sum: 1 } },
        },
      },
    ]),
  ]);
  return { byIndustry, bySize, byStatus, byLocation, intentBuckets };
}

async function getCampaignAnalytics() {
  const campaigns = await Campaign.find().sort({ createdAt: -1 }).limit(10);
  const rows = await CampaignAccount.aggregate([
    { $group: { _id: '$campaign', targeted: { $sum: 1 }, enquiries: { $sum: '$enquiries' }, converted: { $sum: '$convertedLeads' } } },
  ]);
  const map = new Map(rows.map((r) => [String(r._id), r]));
  return campaigns.map((c) => {
    const row = map.get(String(c._id)) || { targeted: 0, enquiries: 0, converted: 0 };
    return {
      campaignId: c._id,
      name: c.name,
      status: c.status,
      targeted: row.targeted,
      enquiries: row.enquiries,
      converted: row.converted,
      conversionRate: row.targeted ? Number(((row.converted / row.targeted) * 100).toFixed(1)) : 0,
    };
  });
}

async function getSalesPerformance() {
  return Lead.aggregate([
    { $match: { assignedTo: { $ne: null } } },
    {
      $group: {
        _id: '$assignedTo',
        totalLeads: { $sum: 1 },
        converted: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] } },
        lost: { $sum: { $cond: [{ $eq: ['$status', 'Lost'] }, 1, 0] } },
        pipeline: { $sum: { $cond: [{ $nin: ['$status', ['Converted', 'Lost']] }, '$dealValue', 0] } },
        revenue: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, '$dealValue', 0] } },
      },
    },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        name: { $concat: [{ $ifNull: ['$user.firstName', 'Unknown'] }, ' ', { $ifNull: ['$user.lastName', ''] }] },
        role: '$user.role',
        totalLeads: 1,
        converted: 1,
        lost: 1,
        pipeline: 1,
        revenue: 1,
        conversionRate: { $cond: [{ $gt: ['$totalLeads', 0] }, { $round: [{ $multiply: [{ $divide: ['$converted', '$totalLeads'] }, 100] }, 1] }, 0] },
      },
    },
    { $sort: { revenue: -1 } },
  ]);
}

module.exports = { getDashboard, getLeadAnalytics, getCompanyAnalytics, getCampaignAnalytics, getSalesPerformance, companyScope, leadScope };
