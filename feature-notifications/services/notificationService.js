/**
 * Other modules import this: const ns = require('../services/notificationService');
 */
const Notification = require('../models/Notification');
const User = require('../models/User');

module.exports = (() => {
  let io = null;
  const setSocketServer = (s) => { io = s; };
  const emit = (uid, n) => io && io.to(String(uid)).emit('notification:new', n);

  const createNotification = async ({ recipient, type = 'GENERAL', title, message,
    priority = 'medium', relatedModel = null, relatedId = null }) => {
    const n = await Notification.create({ recipient, type, title, message, priority, relatedModel, relatedId });
    emit(recipient, n);
    return n;
  };

  const notifyMany = async (ids, payload) => {
    if (!ids || !ids.length) return [];
    const created = await Notification.insertMany(ids.map((id) => ({ ...payload, recipient: id })));
    created.forEach((n) => emit(n.recipient, n));
    return created;
  };

  const notifyByRoles = async (roles, payload) => {
    const users = await User.find(roles && roles.length ? { role: { $in: roles } } : {}).select('_id');
    return notifyMany(users.map((u) => u._id), payload);
  };

  const ref = (c) => ({ relatedModel: 'Complaint', relatedId: c._id });

  return {
    setSocketServer, createNotification, notifyMany, notifyByRoles,

    notifyComplaintCreated: (studentId, c) => createNotification({
      recipient: studentId, type: 'COMPLAINT_CREATED', title: 'Complaint Registered',
      message: `Your complaint ${c.complaintId} has been registered successfully.`, ...ref(c),
    }),

    notifyComplaintAssigned: async (staffId, studentId, c) => {
      await createNotification({
        recipient: staffId, type: 'COMPLAINT_ASSIGNED', title: 'New Complaint Assigned',
        message: `Complaint ${c.complaintId} (${c.priority} priority) is assigned to you.`,
        priority: c.priority === 'high' ? 'high' : 'medium', ...ref(c),
      });
      return createNotification({
        recipient: studentId, type: 'STATUS_UPDATED', title: 'Complaint Assigned',
        message: `Your complaint ${c.complaintId} has been assigned to a staff member.`, ...ref(c),
      });
    },

    notifyStatusUpdated: (studentId, c, status) => createNotification({
      recipient: studentId, type: 'STATUS_UPDATED', title: 'Complaint Status Updated',
      message: `Complaint ${c.complaintId} is now "${status}".`, ...ref(c),
    }),

    notifyDeadlineReminder: (staffId, c) => createNotification({
      recipient: staffId, type: 'DEADLINE_REMINDER', title: 'Deadline Approaching',
      message: `Complaint ${c.complaintId} is close to its deadline. Please resolve it soon.`,
      priority: 'high', ...ref(c),
    }),

    notifyEscalation: async (adminIds, studentId, c) => {
      await notifyMany(adminIds, {
        type: 'ESCALATION', title: 'Complaint Escalated',
        message: `Complaint ${c.complaintId} missed its deadline and needs attention.`,
        priority: 'critical', ...ref(c),
      });
      return createNotification({
        recipient: studentId, type: 'ESCALATION', title: 'Your Complaint Was Escalated',
        message: `Complaint ${c.complaintId} has been escalated to higher authority.`,
        priority: 'high', ...ref(c),
      });
    },

    notifyComplaintResolved: (studentId, c) => createNotification({
      recipient: studentId, type: 'COMPLAINT_RESOLVED', title: 'Complaint Resolved',
      message: `Complaint ${c.complaintId} is marked resolved. Please confirm if the issue is fixed.`, ...ref(c),
    }),

    notifyComplaintRejected: (studentId, c, reason = '') => createNotification({
      recipient: studentId, type: 'COMPLAINT_REJECTED', title: 'Complaint Rejected',
      message: `Complaint ${c.complaintId} was rejected by authorized staff.${reason ? ' Reason: ' + reason : ''}`,
      priority: 'high', ...ref(c),
    }),

    // Student confirms (or disputes) the resolution -> inform the assigned staff
    notifyResolutionConfirmed: (staffId, c, confirmed = true) => createNotification({
      recipient: staffId, type: 'RESOLUTION_CONFIRMED',
      title: confirmed ? 'Resolution Confirmed' : 'Resolution Disputed',
      message: confirmed
        ? `Student confirmed that complaint ${c.complaintId} is resolved.`
        : `Student says complaint ${c.complaintId} is NOT resolved. Please review.`,
      priority: confirmed ? 'low' : 'high', ...ref(c),
    }),

    // Lost & Found: new ownership claim -> notify reviewers (staff/admin ids)
    notifyClaimSubmitted: (reviewerIds, claim) => notifyMany(reviewerIds, {
      type: 'LOST_FOUND_CLAIM', title: 'New Ownership Claim',
      message: 'A new lost-item ownership claim is waiting for your review.',
      relatedModel: 'LostFound', relatedId: claim._id,
    }),

    notifyLostFoundDecision: (userId, claim, approved) => createNotification({
      recipient: userId, type: 'LOST_FOUND_DECISION',
      title: approved ? 'Claim Approved' : 'Claim Rejected',
      message: approved ? 'Your ownership claim has been approved. Please collect your item.'
                        : 'Your ownership claim was not approved.',
      relatedModel: 'LostFound', relatedId: claim._id,
    }),
  };
})();
