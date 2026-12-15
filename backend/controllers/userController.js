const User = require('../models/User');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const Company = require('../models/Company');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate } = require('../utils/query');

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['createdAt', 'firstName', 'role'], { field: 'createdAt' });
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }];
  }
  if (req.query.all === 'true') {
    const users = await User.find(filter).sort(sort).select('firstName lastName email role isActive title');
    return res.json({ success: true, items: users, meta: { page: 1, limit: users.length, total: users.length, pages: 1 } });
  }
  const result = await paginate(User, filter, { page, limit, skip }, sort);
  res.json({ success: true, ...result });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, item: user });
});

const createUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role, phone, title, avatarColor } = req.body;
  if (!firstName || !lastName || !email || !password) throw new ApiError(422, 'First name, last name, email and password are required');
  if (!User.ROLES.includes(role)) throw new ApiError(422, 'Invalid role');
  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists) throw new ApiError(409, 'Email already in use');
  const user = await User.create({ firstName, lastName, email, password, role, phone, title, avatarColor });
  res.status(201).json({ success: true, item: user });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const { firstName, lastName, email, role, phone, title, isActive, password, avatarColor } = req.body;
  if (role && !User.ROLES.includes(role)) throw new ApiError(422, 'Invalid role');
  if (role && user.role === 'admin' && role !== 'admin') {
    const admins = await User.countDocuments({ role: 'admin', isActive: true });
    if (admins <= 1) throw new ApiError(400, 'Cannot demote the last active admin');
  }
  Object.assign(user, {
    firstName: firstName ?? user.firstName,
    lastName: lastName ?? user.lastName,
    email: email ?? user.email,
    role: role ?? user.role,
    phone: phone ?? user.phone,
    title: title ?? user.title,
    avatarColor: avatarColor ?? user.avatarColor,
    isActive: isActive === undefined ? user.isActive : isActive,
  });
  if (password) user.password = password;
  await user.save();
  res.json({ success: true, item: user });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') {
    const admins = await User.countDocuments({ role: 'admin' });
    if (admins <= 1) throw new ApiError(400, 'Cannot delete the last admin');
  }
  const assignedLeads = await Lead.countDocuments({ assignedTo: user._id });
  if (assignedLeads) throw new ApiError(400, `Reassign ${assignedLeads} lead(s) before deleting this user`);
  await Task.deleteMany({ assignedTo: user._id });
  await Company.updateMany({ assignedTo: user._id }, { assignedTo: null });
  await user.deleteOne();
  res.json({ success: true, message: 'User deleted' });
});

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
