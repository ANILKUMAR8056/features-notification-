const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    category: {
      type: String,
      enum: ['general', 'academic', 'exam', 'event', 'maintenance', 'urgent'],
      default: 'general',
    },
    targetRoles: { type: [String], enum: ['student', 'staff', 'admin'], default: [] }, // [] = everyone
    isPinned: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
announcementSchema.index({ isActive: 1, isPinned: -1, createdAt: -1 });
module.exports = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
