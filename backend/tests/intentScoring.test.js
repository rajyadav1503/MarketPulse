const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Notification = require('../models/Notification');
const User = require('../models/User');
const intentScoring = require('../services/intentScoringService');

const { classify, recalculateCompanyIntent, getRules, setRules, DEFAULT_RULES } = intentScoring;

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { dbName: 'intent-test' } });
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await Activity.deleteMany({});
  await Company.deleteMany({});
  await Notification.deleteMany({});
  await User.deleteMany({});
  setRules(DEFAULT_RULES);
});

let seq = 0;
async function makeCompany(fields = {}) {
  return Company.create({ name: `Test Co ${++seq}`, industry: 'Retail', ...fields });
}

let userSeq = 0;
async function makeUser(fields = {}) {
  return User.create({
    firstName: 'Test',
    lastName: `User${++userSeq}`,
    email: `test${userSeq}@marketpulse.io`,
    password: 'Passw0rd!',
    ...fields,
  });
}

async function addEvent(company, eventType, { session = 's1', visitor = 'v1' } = {}) {
  return Activity.create({
    company: company._id,
    visitorId: visitor,
    sessionId: session,
    eventType,
    page: `/${eventType}`,
    dedupeKey: `${company._id}-${eventType}-${session}-${++seq}`,
  });
}

/* ---------------- classification boundaries ---------------- */

test('classify: low range boundaries', () => {
  assert.equal(classify(0), 'Low Intent');
  assert.equal(classify(1), 'Low Intent');
  assert.equal(classify(39), 'Low Intent');
});

test('classify: medium range boundaries', () => {
  assert.equal(classify(40), 'Medium Intent');
  assert.equal(classify(55), 'Medium Intent');
  assert.equal(classify(69), 'Medium Intent');
});

test('classify: high range boundaries', () => {
  assert.equal(classify(70), 'High Intent');
  assert.equal(classify(99), 'High Intent');
  assert.equal(classify(100), 'High Intent');
});

test('score boundaries: 39, 40, 69 and 70 map to the right class', async () => {
  setRules({ homepage_visit: 39 });
  let company = await makeCompany();
  await addEvent(company, 'homepage_visit');
  await recalculateCompanyIntent(company._id);
  assert.equal((await Company.findById(company._id)).intentScore, 39);
  assert.equal((await Company.findById(company._id)).intentClass, 'Low Intent');

  setRules({ homepage_visit: 40 });
  company = await makeCompany();
  await addEvent(company, 'homepage_visit');
  await recalculateCompanyIntent(company._id);
  assert.equal((await Company.findById(company._id)).intentClass, 'Medium Intent');

  setRules({ homepage_visit: 69 });
  company = await makeCompany();
  await addEvent(company, 'homepage_visit');
  await recalculateCompanyIntent(company._id);
  assert.equal((await Company.findById(company._id)).intentClass, 'Medium Intent');

  setRules({ homepage_visit: 70 });
  company = await makeCompany();
  await addEvent(company, 'homepage_visit');
  await recalculateCompanyIntent(company._id);
  assert.equal((await Company.findById(company._id)).intentClass, 'High Intent');
});

test('default weights add up to the configured values', async () => {
  const company = await makeCompany();
  await addEvent(company, 'homepage_visit', { session: 'a' });
  await addEvent(company, 'product_page_visit', { session: 'b' });
  await addEvent(company, 'pricing_page_visit', { session: 'c' });
  await addEvent(company, 'brochure_download', { session: 'd' });
  await addEvent(company, 'contact_form_submission', { session: 'e' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 5 + 10 + 20 + 15 + 30);
  assert.deepEqual(result.intentBreakdown, {
    homepage_visit: 5,
    product_page_visit: 10,
    pricing_page_visit: 20,
    brochure_download: 15,
    contact_form_submission: 30,
  });
});

test('score is capped at 100', async () => {
  const company = await makeCompany();
  await addEvent(company, 'contact_form_submission', { session: 'a' });
  await addEvent(company, 'pricing_page_visit', { session: 'b' });
  await addEvent(company, 'brochure_download', { session: 'c' });
  await addEvent(company, 'product_page_visit', { session: 'd' });
  await addEvent(company, 'repeat_visit', { session: 'e' });
  await addEvent(company, 'homepage_visit', { session: 'f' });
  // 90 points so far, add one more contact form in a new session
  await addEvent(company, 'contact_form_submission', { session: 'g' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 100);
  assert.equal(result.intentClass, 'High Intent');
});

/* ---------------- duplicate events ---------------- */

test('duplicate events in the same session count once', async () => {
  const company = await makeCompany();
  await addEvent(company, 'homepage_visit', { session: 'same' });
  await addEvent(company, 'homepage_visit', { session: 'same' });
  await addEvent(company, 'homepage_visit', { session: 'same' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 5);
  assert.equal(result.intentBreakdown.homepage_visit, 5);
});

test('same event in different sessions counts for each session', async () => {
  const company = await makeCompany();
  await addEvent(company, 'homepage_visit', { session: 'one' });
  await addEvent(company, 'homepage_visit', { session: 'two' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 10);
  assert.equal(result.intentBreakdown.homepage_visit, 10);
});

test('duplicates do not change the score on recalculation', async () => {
  const company = await makeCompany();
  await addEvent(company, 'pricing_page_visit', { session: 'x' });
  const first = await recalculateCompanyIntent(company._id);

  await addEvent(company, 'pricing_page_visit', { session: 'x' });
  const second = await recalculateCompanyIntent(company._id);

  assert.equal(first.intentScore, 20);
  assert.equal(second.intentScore, 20);
});

test('every score weight is counted once per session', async () => {
  const company = await makeCompany();
  for (const type of Activity.EVENT_TYPES) {
    await addEvent(company, type, { session: 'dup' });
    await addEvent(company, type, { session: 'dup' });
  }

  const result = await recalculateCompanyIntent(company._id);
  const expected = Object.values(DEFAULT_RULES).reduce((a, b) => a + b, 0);
  assert.equal(result.intentScore, Math.min(100, expected));
});

/* ---------------- repeated visits ---------------- */

test('repeated visits in the same session add the weight once', async () => {
  const company = await makeCompany();
  await addEvent(company, 'repeat_visit', { session: 'session-1' });
  await addEvent(company, 'repeat_visit', { session: 'session-1' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 10);
  assert.equal(result.intentBreakdown.repeat_visit, 10);
});

test('repeated visits in a new session add again', async () => {
  const company = await makeCompany();
  await addEvent(company, 'repeat_visit', { session: 'session-1' });
  await addEvent(company, 'repeat_visit', { session: 'session-2' });
  await addEvent(company, 'repeat_visit', { session: 'session-3' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 30);
  assert.equal(result.intentBreakdown.repeat_visit, 30);
});

test('repeat visits combine with page views from the same session', async () => {
  const company = await makeCompany();
  await addEvent(company, 'homepage_visit', { session: 's' });
  await addEvent(company, 'repeat_visit', { session: 's' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 15);
});

test('activities from two visitors in one session are deduplicated by session', async () => {
  const company = await makeCompany();
  await addEvent(company, 'product_page_visit', { session: 'shared', visitor: 'v1' });
  await addEvent(company, 'product_page_visit', { session: 'shared', visitor: 'v2' });

  const result = await recalculateCompanyIntent(company._id);
  assert.equal(result.intentScore, 10);
});

/* ---------------- high-intent notification ---------------- */

test('notification is created only when the company crosses 70', async () => {
  await makeUser({ role: 'admin' });
  const company = await makeCompany();
  await addEvent(company, 'contact_form_submission', { session: 'a' });
  await addEvent(company, 'pricing_page_visit', { session: 'b' });
  await addEvent(company, 'brochure_download', { session: 'c' });
  await addEvent(company, 'homepage_visit', { session: 'd' });
  await recalculateCompanyIntent(company._id); // 70 -> high

  const afterCross = await Notification.countDocuments({ type: 'high_intent', 'meta.companyId': company._id });
  assert.ok(afterCross >= 1);

  await addEvent(company, 'repeat_visit', { session: 'e' });
  await recalculateCompanyIntent(company._id); // already high

  const afterStay = await Notification.countDocuments({ type: 'high_intent', 'meta.companyId': company._id });
  assert.equal(afterStay, afterCross);
});

test('no notification while the company stays below 70', async () => {
  const company = await makeCompany();
  await addEvent(company, 'homepage_visit', { session: 'a' });
  await addEvent(company, 'product_page_visit', { session: 'b' });
  await recalculateCompanyIntent(company._id);

  assert.equal(await Notification.countDocuments({ type: 'high_intent' }), 0);
});

test('recalculate on a missing company returns null', async () => {
  const result = await recalculateCompanyIntent(new mongoose.Types.ObjectId());
  assert.equal(result, null);
});

test('rules can be overridden and reset', () => {
  setRules({ homepage_visit: 7 });
  assert.equal(getRules().homepage_visit, 7);
  assert.equal(getRules().pricing_page_visit, DEFAULT_RULES.pricing_page_visit);
  setRules(DEFAULT_RULES);
  assert.deepEqual(getRules(), DEFAULT_RULES);
});
