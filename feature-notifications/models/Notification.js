const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'COMPLAINT_CREATED', 'COMPLAINT_ASSIGNED', 'STATUS_UPDATED', 'DEADLINE_REMINDER',
  'ESCALATION', 'COMPLAINT_RESOLVED', 'RESOLUTION_CONFIRMED', 'COMPLAINT_REJECTED',
  'LOST_FOUND_CLAIM', 'LOST_FOUND_DECISION', 'ANNOUNCEMENT', 'GENERAL',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, default: 'GENERAL' },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    relatedModel: { type: String, enum: ['Complaint', 'LostFound', 'Announcement', null], default: null },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }); // 90-day TTL
module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
