const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const notificationService = require('../services/notificationService');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const fail = (res, err, code = 500) => res.status(code).json({ success: false, message: err.message || err });
const paginate = (q, def = 20, max = 50) => ({
  page: Math.max(parseInt(q.page) || 1, 1),
  limit: Math.min(Math.max(parseInt(q.limit) || def, 1), max),
});

const visibleFilter = (role) => ({
  isActive: true,
  $and: [
    { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
    { $or: [{ targetRoles: { $size: 0 } }, { targetRoles: role }] },
  ],
});

const announcementController = {
  // POST /api/announcements (admin)
  async create(req, res) {
    try {
      const { title, content, category, targetRoles, isPinned, expiresAt } = req.body;
      if (!title || !content) return fail(res, 'title and content are required', 400);
      const a = await Announcement.create({ title, content, category, targetRoles, isPinned, expiresAt,
        createdBy: req.user._id });

      notificationService.notifyByRoles(a.targetRoles, {
        type: 'ANNOUNCEMENT', title: `New Announcement: ${a.title}`, message: a.content.slice(0, 150),
        priority: a.category === 'urgent' ? 'high' : 'low', relatedModel: 'Announcement', relatedId: a._id,
      }).catch((e) => console.error('Announcement notify failed:', e.message));

      res.status(201).json({ success: true, announcement: a });
    } catch (e) { fail(res, e, e.name === 'ValidationError' ? 400 : 500); }
  },

  // GET /api/announcements?category&page&limit
  async list(req, res) {
    try {
      const { page, limit } = paginate(req.query, 10);
      const filter = req.user.role === 'admin' ? {} : visibleFilter(req.user.role);
      if (req.query.category) filter.category = req.query.category;
      const [announcements, total] = await Promise.all([
        Announcement.find(filter).populate('createdBy', 'name role')
          .sort({ isPinned: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
        Announcement.countDocuments(filter),
      ]);
      res.json({ success: true, announcements,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (e) { fail(res, e); }
  },

  // GET /api/announcements/:id
  async getOne(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid announcement id', 400);
      const filter = req.user.role === 'admin' ? {} : visibleFilter(req.user.role);
      const a = await Announcement.findOne({ _id: req.params.id, ...filter }).populate('createdBy', 'name role');
      if (!a) return fail(res, 'Announcement not found', 404);
      res.json({ success: true, announcement: a });
    } catch (e) { fail(res, e); }
  },

  // PATCH /api/announcements/:id (admin)
  async update(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid announcement id', 400);
      const allowed = ['title', 'content', 'category', 'targetRoles', 'isPinned', 'isActive', 'expiresAt'];
      const updates = {};
      allowed.forEach((k) => req.body[k] !== undefined && (updates[k] = req.body[k]));
      const a = await Announcement.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
      if (!a) return fail(res, 'Announcement not found', 404);
      res.json({ success: true, announcement: a });
    } catch (e) { fail(res, e, e.name === 'ValidationError' ? 400 : 500); }
  },

  // PATCH /api/announcements/:id/pin (admin)
  async togglePin(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid announcement id', 400);
      const a = await Announcement.findById(req.params.id);
      if (!a) return fail(res, 'Announcement not found', 404);
      a.isPinned = !a.isPinned;
      await a.save();
      res.json({ success: true, announcement: a });
    } catch (e) { fail(res, e); }
  },

  // DELETE /api/announcements/:id (admin)
  async remove(req, res) {
    try {
      if (!isValidId(req.params.id)) return fail(res, 'Invalid announcement id', 400);
      const d = await Announcement.findByIdAndDelete(req.params.id);
      if (!d) return fail(res, 'Announcement not found', 404);
      res.json({ success: true, message: 'Announcement deleted' });
    } catch (e) { fail(res, e); }
  },
};


module.exports = announcementController;
