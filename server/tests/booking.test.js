const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Booking = require('../models/Booking');
const Equipment = require('../models/Equipment');
const {
  calculateBookingSummary,
  createBooking,
  validateStatusTransition,
} = require('../controllers/bookingController');
const {
  validateBookingCreate,
  validateBookingStatusUpdate,
} = require('../middleware/validateMiddleware');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createPopulateQuery(value) {
  return {
    populate() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

async function runCreateBooking({ equipmentAvailable = true, conflict = null }) {
  const equipmentId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const farmerId = new mongoose.Types.ObjectId();
  const bookingId = new mongoose.Types.ObjectId();
  const savedBooking = { _id: bookingId, status: 'pending' };
  const originals = {
    equipmentFindById: Equipment.findById,
    bookingFindOne: Booking.findOne,
    bookingCreate: Booking.create,
    bookingFindById: Booking.findById,
  };
  let savedPayload;
  let conflictFilter;
  let error;
  const res = createMockRes();

  Equipment.findById = async () => ({
    _id: equipmentId,
    owner: ownerId,
    available: equipmentAvailable,
    pricePerDay: 1200,
  });
  Booking.findOne = async (filter) => {
    conflictFilter = filter;
    return conflict;
  };
  Booking.create = async (payload) => {
    savedPayload = payload;
    return savedBooking;
  };
  Booking.findById = () => createPopulateQuery(savedBooking);

  try {
    await createBooking(
      {
        body: {
          equipmentId: equipmentId.toString(),
          startDate: '2099-01-10',
          endDate: '2099-01-11',
          notes: '  Morning delivery  ',
        },
        user: { _id: farmerId },
      },
      res,
      (nextError) => {
        error = nextError;
      }
    );
  } finally {
    Equipment.findById = originals.equipmentFindById;
    Booking.findOne = originals.bookingFindOne;
    Booking.create = originals.bookingCreate;
    Booking.findById = originals.bookingFindById;
  }

  return { res, savedPayload, conflictFilter, error };
}

test('Booking schema validates required fields and status enum', async () => {
  const validBooking = new Booking({
    equipment: new mongoose.Types.ObjectId(),
    farmer: new mongoose.Types.ObjectId(),
    owner: new mongoose.Types.ObjectId(),
    startDate: new Date('2026-12-20'),
    endDate: new Date('2026-12-22'),
    totalDays: 3,
    totalPrice: 4500,
    status: 'pending',
  });
  await validBooking.validate();

  const invalidBooking = new Booking({
    equipment: new mongoose.Types.ObjectId(),
    farmer: new mongoose.Types.ObjectId(),
    owner: new mongoose.Types.ObjectId(),
    startDate: new Date('2026-12-20'),
    endDate: new Date('2026-12-22'),
    totalDays: 0,
    totalPrice: 0,
    status: 'unknown-status',
  });

  await assert.rejects(
    () => invalidBooking.validate(),
    (err) =>
      Boolean(
        err &&
          err.errors &&
          err.errors.totalDays &&
          err.errors.totalPrice &&
          err.errors.status
      )
  );
});

test('calculateBookingSummary computes inclusive days and total price', () => {
  const refDate = new Date('2026-12-18T10:00:00Z');

  const sameDay = calculateBookingSummary(
    '2026-12-20',
    '2026-12-20',
    1200,
    refDate
  );
  assert.equal(sameDay.totalDays, 1);
  assert.equal(sameDay.totalPrice, 1200);

  const multiDay = calculateBookingSummary(
    '2026-12-20',
    '2026-12-22',
    1200,
    refDate
  );
  assert.equal(multiDay.totalDays, 3);
  assert.equal(multiDay.totalPrice, 3600);
});

test('calculateBookingSummary rejects past start dates and reversed date ranges', () => {
  const refDate = new Date('2026-12-18T10:00:00Z');

  assert.throws(
    () => calculateBookingSummary('2026-12-17', '2026-12-19', 1000, refDate),
    (err) => err.statusCode === 400
  );

  assert.throws(
    () => calculateBookingSummary('2026-12-22', '2026-12-20', 1000, refDate),
    (err) => err.statusCode === 400
  );
});

test('validateBookingCreate and validateBookingStatusUpdate validate payloads', () => {
  let errCaptured = null;
  validateBookingCreate(
    {
      body: {
        equipmentId: 'not-an-object-id',
        startDate: '2026-12-20',
        endDate: '2026-12-21',
      },
    },
    {},
    (err) => {
      errCaptured = err;
    }
  );
  assert.ok(errCaptured);
  assert.equal(errCaptured.statusCode, 400);

  let createPassed = false;
  validateBookingCreate(
    {
      body: {
        equipmentId: new mongoose.Types.ObjectId().toString(),
        startDate: '2026-12-20',
        endDate: '2026-12-21',
        notes: 'Need for morning shift',
      },
    },
    {},
    (err) => {
      assert.equal(err, undefined);
      createPassed = true;
    }
  );
  assert.equal(createPassed, true);

  errCaptured = null;
  validateBookingStatusUpdate(
    { body: { status: 'pending' } },
    {},
    (err) => {
      errCaptured = err;
    }
  );
  assert.ok(errCaptured);
  assert.equal(errCaptured.statusCode, 400);

  let statusPassed = false;
  validateBookingStatusUpdate(
    { body: { status: 'approved' } },
    {},
    (err) => {
      assert.equal(err, undefined);
      statusPassed = true;
    }
  );
  assert.equal(statusPassed, true);
});

test('validateBookingCreate rejects non-date and impossible calendar dates', () => {
  const equipmentId = new mongoose.Types.ObjectId().toString();

  for (const startDate of ['next Tuesday', '2026-02-30']) {
    let capturedError = null;
    validateBookingCreate(
      {
        body: {
          equipmentId,
          startDate,
          endDate: '2026-03-01',
        },
      },
      {},
      (err) => {
        capturedError = err;
      }
    );
    assert.equal(capturedError.statusCode, 400);
  }

  for (const body of [
    { equipmentId, startDate: '2026-12-20', endDate: '2026-02-30' },
    { equipmentId, startDate: 20261220, endDate: '2026-12-21' },
    { equipmentId, startDate: '2026-12-20' },
  ]) {
    let capturedError = null;
    validateBookingCreate({ body }, {}, (err) => {
      capturedError = err;
    });
    assert.equal(capturedError.statusCode, 400);
  }
});

test('createBooking stores a valid pending booking with server-calculated totals', async () => {
  const { res, savedPayload, conflictFilter, error } = await runCreateBooking({});

  assert.equal(error, undefined);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.booking.status, 'pending');
  assert.equal(savedPayload.totalDays, 2);
  assert.equal(savedPayload.totalPrice, 2400);
  assert.equal(savedPayload.notes, 'Morning delivery');
  assert.deepEqual(conflictFilter.status, { $in: ['pending', 'approved'] });
  assert.equal(
    conflictFilter.startDate.$lte.toISOString(),
    '2099-01-11T00:00:00.000Z'
  );
  assert.equal(
    conflictFilter.endDate.$gte.toISOString(),
    '2099-01-10T00:00:00.000Z'
  );
});

test('createBooking returns 409 for unavailable equipment and overlapping bookings', async () => {
  const unavailable = await runCreateBooking({ equipmentAvailable: false });
  assert.equal(unavailable.error.statusCode, 409);
  assert.equal(unavailable.savedPayload, undefined);
  assert.equal(unavailable.conflictFilter, undefined);

  const overlap = await runCreateBooking({ conflict: { _id: 'existing-booking' } });
  assert.equal(overlap.error.statusCode, 409);
  assert.match(overlap.error.message, /already has a pending or approved booking/);
  assert.equal(overlap.savedPayload, undefined);
});

test('validateStatusTransition enforces owner and farmer transition rules', () => {
  assert.doesNotThrow(() =>
    validateStatusTransition('pending', 'approved', 'owner')
  );
  assert.doesNotThrow(() =>
    validateStatusTransition('pending', 'rejected', 'owner')
  );
  assert.doesNotThrow(() =>
    validateStatusTransition('approved', 'completed', 'owner')
  );
  assert.doesNotThrow(() =>
    validateStatusTransition('pending', 'cancelled', 'farmer')
  );
  assert.doesNotThrow(() =>
    validateStatusTransition('approved', 'cancelled', 'farmer')
  );

  // Farmer cannot approve a booking
  assert.throws(
    () => validateStatusTransition('pending', 'approved', 'farmer'),
    (err) => err.statusCode === 400
  );

  // Owner cannot cancel a booking directly (uses rejected)
  assert.throws(
    () => validateStatusTransition('pending', 'cancelled', 'owner'),
    (err) => err.statusCode === 400
  );

  // Completed booking cannot be cancelled
  assert.throws(
    () => validateStatusTransition('completed', 'cancelled', 'farmer'),
    (err) => err.statusCode === 400
  );
});
