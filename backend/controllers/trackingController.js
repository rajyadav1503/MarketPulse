const crypto = require('crypto');
const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const CampaignAccount = require('../models/CampaignAccount');
const User = require('../models/User');
const intentScoringService = require('../services/intentScoringService');
const notificationService = require('../services/notificationService');
const { ApiError, asyncHandler } = require('../utils/ApiError');

const EVENT_PAGES = {
  homepage_visit: '/',
  product_page_visit: '/product',
  pricing_page_visit: '/pricing',
  brochure_download: '/brochure/jewellery-erp.pdf',
  contact_form_submission: '/contact',
  repeat_visit: '/',
};

async function resolveNotificationRecipients(company) {
  const recipients = [company.assignedTo];
  const managers = await User.find({ role: { $in: ['admin', 'sales_manager'] }, isActive: true }).select('_id');
  managers.forEach((m) => recipients.push(m._id));
  return recipients.filter(Boolean);
}

// Public tracking endpoint used by the demonstration website.
const trackEvent = asyncHandler(async (req, res) => {
  const { visitorId, sessionId, companyId, eventType, page, metadata } = req.body;
  if (!visitorId || !sessionId) throw new ApiError(422, 'visitorId and sessionId are required');
  if (!intentScoringService.getRules()[eventType]) throw new ApiError(422, 'Unknown event type');

  // Resolve a typed company name to a known account so manual identification still scores.
  let resolvedCompanyId = companyId || null;
  if (!resolvedCompanyId && metadata?.companyName) {
    const escaped = String(metadata.companyName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = await Company.findOne({ name: new RegExp(`^${escaped}$`, 'i'), archived: false }).select('_id');
    if (match) resolvedCompanyId = match._id;
  }

  const dedupeKey = `${visitorId}:${eventType}:${page || '/'}:${sessionId}`;
  let activity;
  try {
    activity = await Activity.create({
      company: resolvedCompanyId,
      visitorId,
      sessionId,
      eventType,
      page: page || EVENT_PAGES[eventType] || '/',
      metadata: metadata || {},
      dedupeKey,
      score: intentScoringService.getRules()[eventType] || 0,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(200).json({ success: true, duplicate: true, message: 'Event already recorded' });
    }
    throw err;
  }

  let company = null;
  if (activity.company) {
    company = await intentScoringService.recalculateCompanyIntent(activity.company);
    const campaignAccounts = await CampaignAccount.find({ company: activity.company });
    if (campaignAccounts.length) {
      const statusPatch = eventType === 'contact_form_submission' ? 'Enquiry' : 'Engaged';
      await CampaignAccount.updateMany(
        { company: activity.company, status: 'Targeted' },
        { $set: { status: statusPatch }, $inc: eventType === 'contact_form_submission' ? { enquiries: 1 } : {} }
      );
    }
  }

  res.status(201).json({
    success: true,
    item: activity,
    company: company ? { intentScore: company.intentScore, intentClass: company.intentClass } : null,
  });
});

const contactEnquiry = asyncHandler(async (req, res) => {
  const { visitorId, sessionId, companyId, companyName, firstName, lastName, email, phone, message, jobTitle } = req.body;
  if (!email || !firstName) throw new ApiError(422, 'Name and email are required');

  let company = null;
  if (companyId) company = await Company.findById(companyId);
  if (!company && companyName) {
    company = await Company.findOne({ name: new RegExp(`^${companyName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (!company) {
      const rep = await User.findOne({ role: 'sales_rep', isActive: true }).sort({ createdAt: 1 });
      company = await Company.create({
        name: companyName.trim(),
        industry: 'Jewellery',
        location: 'India',
        size: 'Small',
        status: 'Prospect',
        assignedTo: rep?._id || null,
        description: 'Created automatically from a website enquiry.',
      });
    }
  }
  if (!company) throw new ApiError(422, 'Select your company or enter a company name');

  let contact = await Contact.findOne({ email: String(email).toLowerCase(), company: company._id });
  if (!contact) {
    contact = await Contact.create({
      firstName,
      lastName: (lastName || '').trim() || '-',
      email,
      phone: phone || '',
      designation: jobTitle || 'Website enquiry',
      company: company._id,
      source: 'website',
    });
  }

  const lead = await Lead.create({
    title: `Website enquiry - ${company.name}`,
    company: company._id,
    contact: contact._id,
    assignedTo: company.assignedTo || null,
    source: 'Website',
    status: 'New',
    dealValue: 0,
    followUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    notes: message ? [{ text: message }] : [],
  });

  try {
    await Activity.create({
      company: company._id,
      visitorId: visitorId || `enquiry_${contact._id}`,
      sessionId: sessionId || `enquiry_${Date.now()}`,
      eventType: 'contact_form_submission',
      page: '/contact',
      score: 30,
      metadata: { message, email },
      dedupeKey: `enquiry:${contact._id}:${Date.now()}`,
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  const updated = await intentScoringService.recalculateCompanyIntent(company._id);

  await notificationService.notifyUsers(await resolveNotificationRecipients(company), {
    type: 'lead_assigned',
    title: 'New website enquiry',
    message: `${firstName} ${lastName || ''} from ${company.name} submitted an enquiry.`,
    link: '/leads',
    meta: { companyId: company._id, leadId: lead._id },
  });

  res.status(201).json({
    success: true,
    message: 'Thanks! Our team will contact you shortly.',
    company: { id: company._id, name: company.name, intentScore: updated.intentScore, intentClass: updated.intentClass },
    leadId: lead._id,
  });
});

// Public helper so the demo website can list companies for the identification form.
const publicCompanies = asyncHandler(async (_req, res) => {
  const companies = await Company.find({ archived: false })
    .sort({ name: 1 })
    .select('name industry location intentScore size');
  res.json({ success: true, items: companies });
});

const visitorProfile = asyncHandler(async (req, res) => {
  const { visitorId } = req.params;
  const activities = await Activity.find({ visitorId }).sort({ occurredAt: -1 }).limit(50).populate('company', 'name');
  const seenCompanies = [...new Set(activities.map((a) => a.company?._id).filter(Boolean).map(String))];
  res.json({ success: true, items: activities, seenCompanies, returning: activities.length > 0 });
});

const sessionToken = asyncHandler(async (_req, res) => {
  res.json({ success: true, sessionId: crypto.randomUUID() });
});

module.exports = { trackEvent, contactEnquiry, publicCompanies, visitorProfile, sessionToken, EVENT_PAGES };
