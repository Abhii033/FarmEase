const Booking = require('../models/Booking');
const Equipment = require('../models/Equipment');
const createHttpError = require('../utils/httpError');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const TRANSITION_RULES = {
  owner: {
    pending: ['approved', 'rejected'],
    approved: ['completed'],
  },
  farmer: {
    pending: ['cancelled'],
    approved: ['cancelled'],
  },
};

function toUtcDayStart(dateValue) {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
}

/**
 * Validate rental dates and compute inclusive total days and total price.
 */
function calculateBookingSummary(
  startDateInput,
  endDateInput,
  pricePerDay,
  referenceDate = new Date()
) {
  const startUtc = toUtcDayStart(startDateInput);
  const endUtc = toUtcDayStart(endDateInput);
  const todayUtc = toUtcDayStart(referenceDate);

  if (startUtc === null || endUtc === null) {
    throw createHttpError('Invalid start or end date', 400);
  }

  if (startUtc < todayUtc) {
    throw createHttpError('Start date cannot be in the past', 400);
  }

  if (endUtc < startUtc) {
    throw createHttpError('End date must be on or after the start date', 400);
  }

  const totalDays = Math.round((endUtc - startUtc) / MS_PER_DAY) + 1;
  const totalPrice = totalDays * Number(pricePerDay);

  return {
    startDate: new Date(startUtc),
    endDate: new Date(endUtc),
    totalDays,
    totalPrice,
  };
}

/**
 * Check whether an actor ('farmer' or 'owner') may change a booking from currentStatus to nextStatus.
 */
function validateStatusTransition(currentStatus, nextStatus, actorRole) {
  const roleRules = TRANSITION_RULES[actorRole];
  if (!roleRules) {
    throw createHttpError('Invalid role for booking status update', 403);
  }

  const allowedNext = roleRules[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw createHttpError(
      `Cannot change booking status from "${currentStatus}" to "${nextStatus}" as ${actorRole}`,
      400
    );
  }
}

/**
 * POST /api/bookings
 * Create a rental booking request (farmers only).
 */
async function createBooking(req, res, next) {
  try {
    const { equipmentId, startDate, endDate, notes } = req.body;

    const equipment = await Equipment.findById(equipmentId);
    if (!equipment) {
      return next(createHttpError('Equipment not found', 404));
    }

    if (!equipment.available) {
      return next(
        createHttpError('This equipment is currently unavailable for rent', 409)
      );
    }

    if (equipment.owner.toString() === req.user._id.toString()) {
      return next(
        createHttpError('You cannot book your own equipment listing', 400)
      );
    }

    const summary = calculateBookingSummary(
      startDate,
      endDate,
      equipment.pricePerDay
    );

    const conflictingBooking = await Booking.findOne({
      equipment: equipment._id,
      status: { $in: ['pending', 'approved'] },
      startDate: { $lte: summary.endDate },
      endDate: { $gte: summary.startDate },
    });

    if (conflictingBooking) {
      return next(
        createHttpError(
          'Equipment already has a pending or approved booking for these dates',
          409
        )
      );
    }

    const booking = await Booking.create({
      equipment: equipment._id,
      farmer: req.user._id,
      owner: equipment.owner,
      startDate: summary.startDate,
      endDate: summary.endDate,
      totalDays: summary.totalDays,
      totalPrice: summary.totalPrice,
      notes: notes ? notes.trim() : '',
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('equipment', 'name category pricePerDay location imageUrl')
      .populate('owner', 'name email phone location');

    return res.status(201).json({
      success: true,
      booking: populatedBooking,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/bookings/my-bookings
 * Return all bookings created by the logged-in farmer.
 */
async function getFarmerBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ farmer: req.user._id })
      .populate('equipment', 'name category pricePerDay location imageUrl')
      .populate('owner', 'name email phone location')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/bookings/owner-requests
 * Return all booking requests for equipment owned by the logged-in owner.
 */
async function getOwnerBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ owner: req.user._id })
      .populate('equipment', 'name category pricePerDay location imageUrl')
      .populate('farmer', 'name email phone location')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/bookings/:id/status
 * Update booking status according to role and ownership rules.
 */
async function updateBookingStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return next(createHttpError('Booking not found', 404));
    }

    const userId = req.user._id.toString();
    const isOwner = booking.owner.toString() === userId;
    const isFarmer = booking.farmer.toString() === userId;

    if (!isOwner && !isFarmer) {
      return next(
        createHttpError('You are not authorized to manage this booking', 403)
      );
    }

    const actorRole = isOwner ? 'owner' : 'farmer';
    validateStatusTransition(booking.status, nextStatus, actorRole);

    if (nextStatus === 'approved') {
      const approvedOverlap = await Booking.findOne({
        _id: { $ne: booking._id },
        equipment: booking.equipment,
        status: 'approved',
        startDate: { $lte: booking.endDate },
        endDate: { $gte: booking.startDate },
      });

      if (approvedOverlap) {
        return next(
          createHttpError(
            'Another booking is already approved for overlapping dates',
            409
          )
        );
      }
    }

    booking.status = nextStatus;
    const updatedBooking = await booking.save();

    return res.status(200).json({
      success: true,
      booking: updatedBooking,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  calculateBookingSummary,
  validateStatusTransition,
  createBooking,
  getFarmerBookings,
  getOwnerBookings,
  updateBookingStatus,
};
