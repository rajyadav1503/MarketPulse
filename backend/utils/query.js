const mongoose = require('mongoose');
const { ApiError } = require('./ApiError');

function getPagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
}

function getSort(query, allowed, fallback) {
  const sortBy = allowed.includes(query.sortBy) ? query.sortBy : fallback.field;
  const order = query.order === 'asc' ? 1 : -1;
  return { [sortBy]: order };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertObjectId(id, label = 'id') {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, `Invalid ${label}`);
  return id;
}

async function paginate(Model, filter, { page, limit, skip }, sort, populate) {
  const [items, total] = await Promise.all([
    populate ? Model.find(filter).sort(sort).skip(skip).limit(limit).populate(populate) : Model.find(filter).sort(sort).skip(skip).limit(limit),
    Model.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

module.exports = { getPagination, getSort, escapeRegex, assertObjectId, paginate };
