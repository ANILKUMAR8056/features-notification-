const express = require('express');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const notificationController = require('../controllers/notificationController');

const notificationRoutes = express.Router();
notificationRoutes.use(protect);
notificationRoutes.get('/', notificationController.getMine);
notificationRoutes.get('/unread-count', notificationController.unreadCount);
notificationRoutes.post('/send', authorizeRoles('admin'), notificationController.send);
notificationRoutes.patch('/read-all', notificationController.markAllRead);
notificationRoutes.delete('/clear-read', notificationController.clearRead);
notificationRoutes.patch('/:id/read', notificationController.markRead);
notificationRoutes.delete('/:id', notificationController.remove);


module.exports = notificationRoutes;
