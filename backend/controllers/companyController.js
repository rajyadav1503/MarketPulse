const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Task = require('../models/Task');
const CampaignAccount = require('../models/CampaignAccount');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate, assertObjectId } = require('../utils/query');

async function scopeFor(user, base = {}) {
  if (user.role !== 'sales_rep') return base;
  const leadCompanyIds = await Lead.distinct('company', { assignedTo: user._id });
  return { ...base, $or: [{ assignedTo: user._id }, { _id: { $in: leadCompanyIds } }] };
}

const listCompanies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['name', 'intentScore', 'annualRevenue', 'employeeCount', 'createdAt', 'status'], {
    field: 'intentScore',
  });
  const base = { archived: req.query.includeArchived === 'true' ? { $in: [true, false] } : false };
  if (req.query.search) base.name = new RegExp(escapeRegex(req.query.search), 'i');
  if (req.query.industry) base.industry = req.query.industry;
  if (req.query.location) base.location = new RegExp(escapeRegex(req.query.location), 'i');
  if (req.query.size) base.size = req.query.size;
  if (req.query.status) base.status = req.query.status;
  if (req.query.assignedTo) base.assignedTo = req.query.assignedTo;
  if (req.query.minIntent) base.intentScore = { $gte: Number(req.query.minIntent) };
  if (req.query.intentClass === 'High') base.intentScore = { $gte: 70 };
  if (req.query.intentClass === 'Medium') base.intentScore = { $gte: 40, $lt: 70 };
  if (req.query.intentClass === 'Low') base.intentScore = { $lt: 40 };

  const filter = await scopeFor(req.user, base);
  const result = await paginate(Company, filter, { page, limit, skip }, sort, [
    { path: 'assignedTo', select: 'firstName lastName email' },
  ]);
  res.json({ success: true, ...result });
});

const companyFilters = asyncHandler(async (_req, res) => {
  const [industries, locations] = await Promise.all([
    Company.distinct('industry', { archived: false }),
    Company.distinct('location', { archived: false }),
  ]);
  res.json({ success: true, industries: industries.sort(), locations: locations.sort() });
});

const getCompany = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'company id');
  const company = await Company.findById(req.params.id).populate('assignedTo', 'firstName lastName email role');
  if (!company) throw new ApiError(404, 'Company not found');

  if (req.user.role === 'sales_rep') {
    const allowed = await Lead.exists({ company: company._id, assignedTo: req.user._id });
    if (String(company.assignedTo?._id || company.assignedTo) !== String(req.user._id) && !allowed) {
      throw new ApiError(403, 'This company is not assigned to you');
    }
  }

  const [contacts, leads, activities, tasks, campaignCount] = await Promise.all([
    Contact.find({ company: company._id }).sort({ createdAt: -1 }),
    Lead.find({ company: company._id })
      .populate('contact', 'firstName lastName email')
      .populate('assignedTo', 'firstName lastName')
      .sort({ createdAt: -1 }),
    Activity.find({ company: company._id }).sort({ occurredAt: -1 }).limit(60),
    Task.find({ company: company._id }).populate('assignedTo', 'firstName lastName').sort({ dueDate: 1 }).limit(10),
    CampaignAccount.countDocuments({ company: company._id }),
  ]);

  res.json({ success: true, item: company, contacts, leads, activities, tasks, campaignCount });
});

const createCompany = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  Object.keys(payload).forEach((k) => payload[k] === '' && k !== 'description' && (payload[k] = undefined));
  const company = await Company.create({ ...payload, intentScore: payload.intentScore || 0 });
  res.status(201).json({ success: true, item: company });
});

const updateCompany = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'company id');
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found');

  if (req.user.role === 'sales_rep') {
    if (String(company.assignedTo) !== String(req.user._id)) throw new ApiError(403, 'You can only update companies assigned to you');
    const allowed = ['status', 'description', 'employeeCount', 'location'];
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) company[key] = req.body[key];
    });
  } else {
    const fields = ['name', 'website', 'industry', 'location', 'employeeCount', 'annualRevenue', 'size', 'status', 'assignedTo', 'description'];
    fields.forEach((key) => {
      if (req.body[key] !== undefined) company[key] = req.body[key] || (key === 'assignedTo' ? null : req.body[key]);
    });
    if (req.body.assignedTo === '') company.assignedTo = null;
  }

  await company.save();
  const populated = await company.populate('assignedTo', 'firstName lastName email');
  res.json({ success: true, item: populated });
});

const deleteCompany = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'company id');
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found');

  const archive = req.query.hard !== 'true';
  if (archive) {
    company.archived = true;
    company.status = 'Inactive';
    await company.save();
    return res.json({ success: true, message: 'Company archived', archived: true });
  }

  await Promise.all([
    Contact.deleteMany({ company: company._id }),
    Lead.deleteMany({ company: company._id }),
    Activity.deleteMany({ company: company._id }),
    Task.deleteMany({ company: company._id }),
    CampaignAccount.deleteMany({ company: company._id }),
  ]);
  await company.deleteOne();
  res.json({ success: true, message: 'Company and related records deleted', archived: false });
});

const assignCompany = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'company id');
  const company = await Company.findByIdAndUpdate(req.params.id, { assignedTo: req.body.assignedTo || null }, { new: true });
  if (!company) throw new ApiError(404, 'Company not found');
  res.json({ success: true, item: company });
});

module.exports = { listCompanies, companyFilters, getCompany, createCompany, updateCompany, deleteCompany, assignCompany };
