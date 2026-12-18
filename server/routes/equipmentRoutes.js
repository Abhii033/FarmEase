const express = require('express');
const {
  getAllEquipment,
  getMyEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} = require('../controllers/equipmentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  validateEquipmentCreate,
  validateEquipmentUpdate,
  validateEquipmentQuery,
  validateObjectIdParam,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// Public routes
router.get('/', validateEquipmentQuery, getAllEquipment);

// Owner-only listing route must come before /:id
router.get('/my-listings', protect, authorizeRoles('owner'), getMyEquipment);

router.get('/:id', validateObjectIdParam('id', 'equipment ID'), getEquipmentById);

// Protected owner CRUD routes
router.post(
  '/',
  protect,
  authorizeRoles('owner'),
  validateEquipmentCreate,
  createEquipment
);
router.put(
  '/:id',
  protect,
  authorizeRoles('owner'),
  validateObjectIdParam('id', 'equipment ID'),
  validateEquipmentUpdate,
  updateEquipment
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('owner'),
  validateObjectIdParam('id', 'equipment ID'),
  deleteEquipment
);

module.exports = router;
