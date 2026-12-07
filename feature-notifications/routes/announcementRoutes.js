const express = require('express');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const announcementController = require('../controllers/announcementController');

const announcementRoutes = express.Router();
announcementRoutes.use(protect);
announcementRoutes.get('/', announcementController.list);
announcementRoutes.get('/:id', announcementController.getOne);
announcementRoutes.post('/', authorizeRoles('admin'), announcementController.create);
announcementRoutes.patch('/:id', authorizeRoles('admin'), announcementController.update);
announcementRoutes.patch('/:id/pin', authorizeRoles('admin'), announcementController.togglePin);
announcementRoutes.delete('/:id', authorizeRoles('admin'), announcementController.remove);


module.exports = announcementRoutes;
