# feature/notifications (Anil) - Announcements & Notifications

## Depends on teammates' code
- models/User.js                (fields: name, role = student|staff|admin)
- middleware/authMiddleware.js  exporting { protect, authorizeRoles }

## Mount in server.js
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));

## APIs
Announcements: GET /  | POST / (admin) | PATCH /:id (admin) | DELETE /:id (admin)
               extras: GET /:id, PATCH /:id/pin (admin)
Notifications: GET /  | PATCH /:id/read | PATCH /read-all
               extras: GET /unread-count, DELETE /:id, DELETE /clear-read, POST /send (admin)
Every notification query is filtered by recipient = req.user._id, so users only see/modify their own.

## Trigger map (call from other modules)
const ns = require('../services/notificationService');

| Event (owner module)                     | Call |
|------------------------------------------|------|
| Complaint submitted (complaints)         | ns.notifyComplaintCreated(studentId, complaint) |
| Auto-assigned to staff (assignment)      | ns.notifyComplaintAssigned(staffId, studentId, complaint) |
| Status changed (complaints)              | ns.notifyStatusUpdated(studentId, complaint, newStatus) |
| Deadline near (cron)                     | ns.notifyDeadlineReminder(staffId, complaint) |
| Deadline missed (cron)                   | ns.notifyEscalation(adminIds, studentId, complaint) |
| Staff marks resolved                     | ns.notifyComplaintResolved(studentId, complaint) |
| Student confirms/disputes resolution     | ns.notifyResolutionConfirmed(staffId, complaint, true/false) |
| Admin/staff rejects complaint            | ns.notifyComplaintRejected(studentId, complaint, reason) |
| Lost-item claim submitted (lost&found)   | ns.notifyClaimSubmitted(reviewerIds, claim) |
| Claim approved/rejected (lost&found)     | ns.notifyLostFoundDecision(claimantId, claim, true/false) |
| Announcement created                     | automatic (announcementController) |

`complaint` needs: _id, complaintId, priority.   `claim` needs: _id.
Notification failures should never break the main flow: wrap in try/catch or `.catch(console.error)`.
