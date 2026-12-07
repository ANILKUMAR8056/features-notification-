const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const notificationService = require('../services/notificationService');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const fail = (res, err, code = 500) => res.status(code).json({ success: false, message: err.message || err });
const paginate = (q, def = 20, max = 50) => ({
  page: Math.max(parseInt(q.page) || 1, 1),
  limit: Math.min(Math.max(parseInt(q.limit) || def, 1), max),
});

const notificationController = {
  // GET /api/notifications?page&limit&unreadOnly&type
  async getMine(req, res) {
    try {
      const { page, limit } = paginate(req.query);
      const filter = { recipient: req.user._id };
      if (req.query.unreadOnly === 'true') filter.isRead = false;
      if (req.query.type) filter.type = req.query.type;

      const [notifications, total, unreadCount] = await Promise.all([
        Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
        Notification.countDocuments(filter),
        Notification.countDocuments({ recipient: req.user._id, isRead: false }),
      ]);
      res.json({ success: true, notifications, unreadCount,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (e) { fail(res, e); }
  },

  // GET /api/notifications/unread-count
  async unreadCount(req, res) {
    try {
      res.json({ success: true, count: await Notification.countDocuments({ recipient: req.user._id, isRead: false }) });
    } catch (e) { fail(res, e); }
  },

  // PATCH /api/notifications/read-all
  async markAllRead(req, res) {
    try {
      const r = await Notification.updateMany({ recipient: req.user._id, isRead: false },
        { isRead: true, readAt: new Date() });
      res.json({ success: true, modified: r.modifiedCount });
    } catch (e) { fail(res, e); }
  },

  // PATCH /api/notifications/:id/read
  async markRead(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid notification id', 400);
      const n = await Notification.findOneAndUpdate(
        { _id: req.params.id, recipient: req.user._id }, { isRead: true, readAt: new Date() }, { new: true });
      if (!n) return fail(res, 'Notification not found', 404);
      res.json({ success: true, notification: n });
    } catch (e) { fail(res, e); }
  },

  // DELETE /api/notifications/clear-read
  async clearRead(req, res) {
    try {
      const r = await Notification.deleteMany({ recipient: req.user._id, isRead: true });
      res.json({ success: true, deleted: r.deletedCount });
    } catch (e) { fail(res, e); }
  },

  // DELETE /api/notifications/:id
  async remove(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid notification id', 400);
      const d = await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
      if (!d) return fail(res, 'Notification not found', 404);
      res.json({ success: true, message: 'Notification deleted' });
    } catch (e) { fail(res, e); }
  },

  // POST /api/notifications/send  (admin) – manual notification to users/roles
  async send(req, res) {
    try {
      const { userIds, roles, title, message, priority } = req.body;
      if (!title || !message) return fail(res, 'title and message are required', 400);
      const payload = { type: 'GENERAL', title, message, priority };
      const created = userIds && userIds.length
        ? await notificationService.notifyMany(userIds, payload)
        : await notificationService.notifyByRoles(roles || [], payload);
      res.status(201).json({ success: true, sent: created.length });
    } catch (e) { fail(res, e); }
  },
};


module.exports = notificationController;
