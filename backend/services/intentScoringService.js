const Activity = require('../models/Activity');
const Company = require('../models/Company');
const notificationService = require('./notificationService');

// Configurable scoring rules (Module 5)
const DEFAULT_RULES = {
  homepage_visit: 5,
  product_page_visit: 10,
  pricing_page_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
  repeat_visit: 10,
};

let rules = { ...DEFAULT_RULES };

function getRules() {
  return { ...rules };
}

function setRules(next) {
  rules = { ...rules, ...next };
  return getRules();
}

function classify(score) {
  if (score >= 70) return 'High Intent';
  if (score >= 40) return 'Medium Intent';
  return 'Low Intent';
}

/**
 * Recalculates a company's intent score from its recorded activities.
 * One contribution per (event type, session) prevents duplicate inflation.
 */
async function recalculateCompanyIntent(companyId) {
  const company = await Company.findById(companyId);
  if (!company) return null;

  const activities = await Activity.find({ company: companyId }).select('eventType sessionId visitorId');
  const seen = new Set();
  const breakdown = {};
  let total = 0;

  for (const activity of activities) {
    const weight = rules[activity.eventType] || 0;
    if (!weight) continue;
    const key = `${activity.eventType}:${activity.sessionId || activity.visitorId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    total += weight;
    breakdown[activity.eventType] = (breakdown[activity.eventType] || 0) + weight;
  }

  const previousScore = company.intentScore;
  company.intentScore = Math.min(100, total);
  company.intentBreakdown = breakdown;
  company.intentUpdatedAt = new Date();
  await company.save();

  const becameHigh = previousScore < 70 && company.intentScore >= 70;
  if (becameHigh) {
    const recipients = [company.assignedTo];
    const admins = await require('../models/User').find({ role: { $in: ['admin', 'sales_manager'] } }).select('_id');
    admins.forEach((a) => recipients.push(a._id));
    await notificationService.notifyUsers(recipients, {
      type: 'high_intent',
      title: 'High-intent company detected',
      message: `${company.name} reached an intent score of ${company.intentScore}. Prioritize follow-up.`,
      link: `/companies/${company._id}`,
      meta: { companyId: company._id },
    });
  }

  return company;
}

module.exports = { getRules, setRules, classify, recalculateCompanyIntent, DEFAULT_RULES };
