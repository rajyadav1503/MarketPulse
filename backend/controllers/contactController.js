const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Company = require('../models/Company');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate, assertObjectId } = require('../utils/query');

async function allowedCompanyIds(user) {
  if (user.role !== 'sales_rep') return null;
  const leadCompanies = await Lead.distinct('company', { assignedTo: user._id });
  const own = await Company.distinct('_id', { assignedTo: user._id });
  return [...new Set([...leadCompanies, ...own].map(String))];
}

const listContacts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['createdAt', 'firstName', 'email'], { field: 'createdAt' });
  const filter = {};
  if (req.query.company) filter.company = assertObjectId(req.query.company, 'company id');
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { designation: rx }];
  }
  const allowed = await allowedCompanyIds(req.user);
  if (allowed) filter.company = { $in: allowed };

  const result = await paginate(Contact, filter, { page, limit, skip }, sort, [{ path: 'company', select: 'name industry intentScore' }]);
  res.json({ success: true, ...result });
});

const getContact = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'contact id');
  const contact = await Contact.findById(req.params.id).populate('company', 'name industry intentScore');
  if (!contact) throw new ApiError(404, 'Contact not found');
  res.json({ success: true, item: contact });
});

const createContact = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, designation, company } = req.body;
  assertObjectId(company, 'company id');
  const exists = await Company.exists({ _id: company });
  if (!exists) throw new ApiError(404, 'Company not found');
  const contact = await Contact.create({ firstName, lastName, email, phone, designation, company });
  await contact.populate('company', 'name industry intentScore');
  res.status(201).json({ success: true, item: contact });
});

const updateContact = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'contact id');
  const contact = await Contact.findById(req.params.id);
  if (!contact) throw new ApiError(404, 'Contact not found');
  const fields = ['firstName', 'lastName', 'email', 'phone', 'designation', 'company'];
  fields.forEach((key) => {
    if (req.body[key] !== undefined) contact[key] = req.body[key];
  });
  await contact.save();
  await contact.populate('company', 'name industry intentScore');
  res.json({ success: true, item: contact });
});

const deleteContact = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'contact id');
  const contact = await Contact.findById(req.params.id);
  if (!contact) throw new ApiError(404, 'Contact not found');
  await Lead.updateMany({ contact: contact._id }, { contact: null });
  await contact.deleteOne();
  res.json({ success: true, message: 'Contact deleted' });
});

module.exports = { listContacts, getContact, createContact, updateContact, deleteContact };
