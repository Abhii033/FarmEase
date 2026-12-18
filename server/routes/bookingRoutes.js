const express = require('express');
const {
  createBooking,
  getFarmerBookings,
  getOwnerBookings,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  validateBookingCreate,
  validateBookingStatusUpdate,
  validateObjectIdParam,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorizeRoles('farmer'), validateBookingCreate, createBooking);
router.get('/my-bookings', authorizeRoles('farmer'), getFarmerBookings);
router.get('/owner-requests', authorizeRoles('owner'), getOwnerBookings);
router.patch(
  '/:id/status',
  authorizeRoles('farmer', 'owner'),
  validateObjectIdParam('id', 'booking ID'),
  validateBookingStatusUpdate,
  updateBookingStatus
);

module.exports = router;
