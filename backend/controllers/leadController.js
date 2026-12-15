const Lead = require('../models/Lead');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const User = require('../models/User');
const Task = require('../models/Task');
const notificationService = require('../services/notificationService');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate, assertObjectId } = require('../utils/query');
const { LEAD_SOURCES } = require('../models/Lead');

async function scopeFor(user, base = {}) {
  return user.role === 'sales_rep' ? { ...base, assignedTo: user._id } : base;
}

async function assertWriteAccess(user, lead) {
  if (user.role === 'sales_rep' && String(lead.assignedTo) !== String(user._id)) {
    throw new ApiError(403, 'You can only manage leads assigned to you');
  }
}

const listLeads = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['createdAt', 'dealValue', 'followUpDate', 'status', 'title'], { field: 'createdAt' });
  const base = {};
  if (req.query.search) base.title = new RegExp(escapeRegex(req.query.search), 'i');
  if (req.query.status) base.status = req.query.status;
  if (req.query.source) base.source = req.query.source;
  if (req.query.company) base.company = assertObjectId(req.query.company, 'company id');
  if (req.query.assignedTo) base.assignedTo = assertObjectId(req.query.assignedTo, 'user id');
  if (req.query.pipeline === 'true') base.status = { $nin: ['Converted', 'Lost'] };

  const filter = await scopeFor(req.user, base);
  const result = await paginate(Lead, filter, { page, limit, skip }, sort, [
    { path: 'company', select: 'name industry location intentScore size' },
    { path: 'contact', select: 'firstName lastName email designation' },
    { path: 'assignedTo', select: 'firstName lastName email' },
  ]);
  res.json({ success: true, ...result });
});

const getLead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'lead id');
  const lead = await Lead.findById(req.params.id)
    .populate('company')
    .populate('contact')
    .populate('assignedTo', 'firstName lastName email')
    .populate('notes.author', 'firstName lastName');
  if (!lead) throw new ApiError(404, 'Lead not found');
  await assertWriteAccess(req.user, lead);
  res.json({ success: true, item: lead });
});

const createLead = asyncHandler(async (req, res) => {
  const { title, company, contact, assignedTo, source, status, dealValue, followUpDate, notes } = req.body;
  assertObjectId(company, 'company id');
  const companyDoc = await Company.findById(company);
  if (!companyDoc) throw new ApiError(404, 'Company not found');
  if (contact) {
    assertObjectId(contact, 'contact id');
    const contactDoc = await Contact.findOne({ _id: contact, company });
    if (!contactDoc) throw new ApiError(422, 'Contact does not belong to the selected company');
  }

  let owner = assignedTo || companyDoc.assignedTo;
  if (!owner) {
    const rep = await User.findOne({ role: 'sales_rep', isActive: true }).sort({ createdAt: 1 });
    owner = rep?._id || null;
  }
  if (req.user.role === 'sales_rep') owner = req.user._id;

  const lead = await Lead.create({
    title,
    company,
    contact: contact || null,
    assignedTo: owner || null,
    source: LEAD_SOURCES.includes(source) ? source : 'Other',
    status: status || 'New',
    dealValue: Number(dealValue) || 0,
    followUpDate: followUpDate || null,
    notes: notes ? [{ text: notes, author: req.user._id }] : [],
    createdBy: req.user._id,
  });

  if (owner && String(owner) !== String(req.user._id)) {
    await notificationService.createNotification(owner, {
      type: 'lead_assigned',
      title: 'New lead assigned',
      message: `${lead.title} at ${companyDoc.name} was assigned to you.`,
      link: `/leads`,
      meta: { leadId: lead._id },
    });
  }

  await lead.populate([
    { path: 'company', select: 'name industry location intentScore size' },
    { path: 'contact', select: 'firstName lastName email designation' },
    { path: 'assignedTo', select: 'firstName lastName email' },
  ]);
  res.status(201).json({ success: true, item: lead });
});

const updateLead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'lead id');
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  await assertWriteAccess(req.user, lead);

  const previousStatus = lead.status;
  const previousOwner = lead.assignedTo ? String(lead.assignedTo) : null;
  const fields = ['title', 'contact', 'source', 'status', 'dealValue', 'followUpDate'];
  fields.forEach((key) => {
    if (req.body[key] !== undefined) lead[key] = req.body[key];
  });

  if (req.body.assignedTo !== undefined && ['admin', 'sales_manager'].includes(req.user.role)) {
    lead.assignedTo = req.body.assignedTo || null;
  }
  if (req.body.notes) lead.notes.push({ text: req.body.notes, author: req.user._id });

  await lead.save();

  if (req.body.status && req.body.status !== previousStatus) {
    const recipients = [lead.assignedTo, lead.createdBy];
    await notificationService.notifyUsers(recipients, {
      type: 'lead_status',
      title: `Lead moved to ${lead.status}`,
      message: `${lead.title} changed from ${previousStatus} to ${lead.status}.`,
      link: '/leads',
      meta: { leadId: lead._id },
    });

    if (lead.status === 'Converted') {
      await Company.findByIdAndUpdate(lead.company, { status: 'Customer' });
    }

    // Keep campaign attribution in sync
    const CampaignAccount = require('../models/CampaignAccount');
    await CampaignAccount.updateMany(
      { company: lead.company },
      { $set: { status: 'Converted' } }
    );
  }

  if (lead.assignedTo && String(lead.assignedTo) !== previousOwner && String(lead.assignedTo) !== String(req.user._id)) {
    await notificationService.createNotification(lead.assignedTo, {
      type: 'lead_assigned',
      title: 'Lead assigned to you',
      message: `${lead.title} was assigned to you.`,
      link: '/leads',
      meta: { leadId: lead._id },
    });
  }

  await lead.populate([
    { path: 'company', select: 'name industry location intentScore size' },
    { path: 'contact', select: 'firstName lastName email designation' },
    { path: 'assignedTo', select: 'firstName lastName email' },
  ]);
  res.json({ success: true, item: lead });
});

const deleteLead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'lead id');
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  await assertWriteAccess(req.user, lead);
  await Task.deleteMany({ lead: lead._id });
  await lead.deleteOne();
  res.json({ success: true, message: 'Lead deleted' });
});

const leadPipeline = asyncHandler(async (req, res) => {
  const filter = await scopeFor(req.user, {});
  if (req.query.assignedTo) filter.assignedTo = assertObjectId(req.query.assignedTo, 'user id');
  const leads = await Lead.find(filter)
    .sort({ createdAt: -1 })
    .populate('company', 'name intentScore industry')
    .populate('assignedTo', 'firstName lastName')
    .select('title status dealValue company assignedTo followUpDate createdAt');
  res.json({ success: true, items: leads });
});

module.exports = { listLeads, getLead, createLead, updateLead, deleteLead, leadPipeline };
