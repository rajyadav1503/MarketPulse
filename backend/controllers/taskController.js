const Task = require('../models/Task');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const notificationService = require('../services/notificationService');
const { ApiError, asyncHandler } = require('../utils/ApiError');
const { getPagination, getSort, escapeRegex, paginate, assertObjectId } = require('../utils/query');

const listTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const sort = getSort(req.query, ['dueDate', 'createdAt', 'priority', 'status'], { field: 'dueDate' });
  const filter = {};

  if (req.user.role === 'sales_rep') filter.assignedTo = req.user._id;
  else if (req.query.assignedTo) filter.assignedTo = assertObjectId(req.query.assignedTo, 'user id');

  if (req.query.status === 'Overdue') {
    filter.status = { $ne: 'Completed' };
    filter.dueDate = { $lt: new Date() };
  } else if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.company) filter.company = assertObjectId(req.query.company, 'company id');
  if (req.query.lead) filter.lead = assertObjectId(req.query.lead, 'lead id');
  if (req.query.dueBefore) filter.dueDate = { ...(filter.dueDate || {}), $lte: new Date(req.query.dueBefore) };
  if (req.query.search) filter.title = new RegExp(escapeRegex(req.query.search), 'i');

  const result = await paginate(Task, filter, { page, limit, skip }, sort, [
    { path: 'assignedTo', select: 'firstName lastName email' },
    { path: 'company', select: 'name' },
    { path: 'lead', select: 'title status' },
  ]);
  res.json({ success: true, ...result });
});

const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, company, lead, dueDate, priority } = req.body;
  if (!title) throw new ApiError(422, 'Task title is required');
  if (!dueDate) throw new ApiError(422, 'Due date is required');

  const owner = req.user.role === 'sales_rep' ? req.user._id : assignedTo || req.user._id;
  assertObjectId(owner, 'assignee');
  if (company) assertObjectId(company, 'company id');
  if (lead) assertObjectId(lead, 'lead id');

  const task = await Task.create({
    title,
    description,
    assignedTo: owner,
    company: company || null,
    lead: lead || null,
    dueDate,
    priority: priority || 'Medium',
    createdBy: req.user._id,
  });

  if (String(owner) !== String(req.user._id)) {
    await notificationService.createNotification(owner, {
      type: 'task_due',
      title: 'New task assigned',
      message: `${task.title} is due on ${new Date(task.dueDate).toDateString()}.`,
      link: '/tasks',
      meta: { taskId: task._id },
    });
  }

  await task.populate([
    { path: 'assignedTo', select: 'firstName lastName email' },
    { path: 'company', select: 'name' },
    { path: 'lead', select: 'title status' },
  ]);
  res.status(201).json({ success: true, item: task });
});

const updateTask = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'task id');
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  if (req.user.role === 'sales_rep' && String(task.assignedTo) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only update tasks assigned to you');
  }
  const fields = ['title', 'description', 'dueDate', 'priority', 'status'];
  fields.forEach((key) => {
    if (req.body[key] !== undefined) task[key] = req.body[key];
  });
  if (req.body.assignedTo && req.user.role !== 'sales_rep') task.assignedTo = req.body.assignedTo;
  if (req.body.company !== undefined) task.company = req.body.company || null;
  if (req.body.lead !== undefined) task.lead = req.body.lead || null;

  await task.save();
  await task.populate([
    { path: 'assignedTo', select: 'firstName lastName email' },
    { path: 'company', select: 'name' },
    { path: 'lead', select: 'title status' },
  ]);
  res.json({ success: true, item: task });
});

const deleteTask = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'task id');
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (req.user.role === 'sales_rep' && String(task.assignedTo) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only delete tasks assigned to you');
  }
  await task.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
});

// Flags tasks that are due soon and not yet notified (called on dashboard load and by a timer).
const dueSoonReminders = asyncHandler(async (req, res) => {
  const dueUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const tasks = await Task.find({
    ...(req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {}),
    status: { $ne: 'Completed' },
    dueDate: { $lte: dueUntil },
  })
    .populate('assignedTo', 'firstName lastName')
    .limit(20);
  res.json({ success: true, items: tasks });
});

module.exports = { listTasks, createTask, updateTask, deleteTask, dueSoonReminders };
