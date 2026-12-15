const Notification = require('../models/Notification');
const User = require('../models/User');

let io = null;
const setIO = (instance) => {
  io = instance;
};

async function notifyUsers(userIds, payload) {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (!ids.length) return [];
  const docs = await Notification.insertMany(
    ids.map((userId) => ({
      user: userId,
      type: payload.type || 'system',
      title: payload.title,
      message: payload.message || '',
      link: payload.link || '',
      meta: payload.meta || {},
    }))
  );
  if (io) {
    docs.forEach((doc) => io.to(`user:${doc.user}`).emit('notification', doc.toJSON()));
  }
  return docs;
}

async function notifyAdminsAndManagers(payload) {
  const users = await User.find({ role: { $in: ['admin', 'sales_manager'] }, isActive: true }).select('_id');
  return notifyUsers(users.map((u) => u._id), payload);
}

async function createNotification(userId, payload) {
  const doc = await Notification.create({ user: userId, ...payload });
  if (io) io.to(`user:${userId}`).emit('notification', doc.toJSON());
  return doc;
}

module.exports = { setIO, notifyUsers, notifyAdminsAndManagers, createNotification, getIO: () => io };
