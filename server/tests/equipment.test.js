const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Equipment = require('../models/Equipment');
const {
  buildEquipmentFilter,
  createEquipment,
  getAllEquipment,
  getEquipmentById,
} = require('../controllers/equipmentController');
const {
  validateEquipmentCreate,
  validateEquipmentUpdate,
  validateEquipmentQuery,
  validateObjectIdParam,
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

test('Equipment schema validates required fields, category, and positive price', async () => {
  const validEquipment = new Equipment({
    name: 'John Deere 5050D Tractor',
    category: 'Tractor',
    description: '50 HP agricultural tractor ideal for ploughing and haulage.',
    pricePerDay: 1800,
    location: 'Pune, Maharashtra',
    owner: new mongoose.Types.ObjectId(),
  });
  await validEquipment.validate();

  const invalidEquipment = new Equipment({
    name: 'T',
    category: 'Spaceship',
    description: 'Short',
    pricePerDay: 0,
    location: 'P',
    owner: new mongoose.Types.ObjectId(),
  });

  await assert.rejects(
    () => invalidEquipment.validate(),
    (err) =>
      Boolean(
        err &&
          err.errors &&
          err.errors.name &&
          err.errors.category &&
          err.errors.description &&
          err.errors.pricePerDay &&
          err.errors.location
      )
  );
});

test('validateEquipmentCreate rejects invalid input and accepts valid payload', () => {
  let errCaptured = null;
  validateEquipmentCreate(
    {
      body: {
        name: 'Tractor',
        category: 'Tractor',
        description: 'Reliable tractor for field work',
        pricePerDay: -50,
        location: 'Nashik',
      },
    },
    {},
    (err) => {
      errCaptured = err;
    }
  );
  assert.ok(errCaptured);
  assert.equal(errCaptured.statusCode, 400);

  errCaptured = null;
  validateEquipmentCreate(
    {
      body: {
        name: 'Rotavator 6ft',
        category: 'Plough',
        pricePerDay: 900,
        location: 'Nagpur',
      },
    },
    {},
    (err) => {
      errCaptured = err;
    }
  );
  assert.equal(errCaptured.statusCode, 400);

  errCaptured = null;
  validateEquipmentCreate(
    {
      body: {
        name: 'Rotavator 6ft',
        category: 'Plough',
        description: 'Heavy-duty rotavator for soil preparation',
        pricePerDay: 900,
        location: 'Nagpur',
        imageUrl: 'ftp://invalid-scheme.example.com/img.png',
      },
    },
    {},
    (err) => {
      errCaptured = err;
    }
  );
  assert.ok(errCaptured);
  assert.equal(errCaptured.statusCode, 400);

  let passed = false;
  validateEquipmentCreate(
    {
      body: {
        name: 'Rotavator 6ft',
        category: 'Plough',
        description: 'Heavy-duty rotavator for soil preparation',
        pricePerDay: 900,
        location: 'Nagpur',
        imageUrl: 'https://example.com/rotavator.jpg',
      },
    },
    {},
    (err) => {
      assert.equal(err, undefined);
      passed = true;
    }
  );
  assert.equal(passed, true);
});

test('validateEquipmentUpdate rejects empty body and accepts partial update', () => {
  let errCaptured = null;
  validateEquipmentUpdate({ body: {} }, {}, (err) => {
    errCaptured = err;
  });
  assert.ok(errCaptured);
  assert.equal(errCaptured.statusCode, 400);

  let passed = false;
  validateEquipmentUpdate(
    { body: { pricePerDay: 1500, available: false } },
    {},
    (err) => {
      assert.equal(err, undefined);
      passed = true;
    }
  );
  assert.equal(passed, true);
});

test('createEquipment stores the owner and returns the created listing', async () => {
  const ownerId = new mongoose.Types.ObjectId();
  const createdEquipment = { _id: new mongoose.Types.ObjectId() };
  const originalCreate = Equipment.create;
  let savedPayload;
  Equipment.create = async (payload) => {
    savedPayload = payload;
    return createdEquipment;
  };

  const res = createMockRes();
  let capturedError = null;
  try {
    await createEquipment(
      {
        body: {
          name: 'Rotavator 6ft',
          category: 'Plough',
          description: 'Heavy-duty rotavator for soil preparation',
          pricePerDay: '900',
          location: 'Nagpur',
        },
        user: { _id: ownerId },
      },
      res,
      (err) => {
        capturedError = err;
      }
    );
  } finally {
    Equipment.create = originalCreate;
  }

  assert.equal(capturedError, null);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.equipment, createdEquipment);
  assert.equal(savedPayload.owner, ownerId);
  assert.equal(savedPayload.pricePerDay, 900);
});

test('getAllEquipment returns filtered database results and a matching count', async () => {
  const equipment = [{ _id: new mongoose.Types.ObjectId(), name: 'Field Tractor' }];
  const originalFind = Equipment.find;
  let appliedFilter;

  Equipment.find = (filter) => {
    appliedFilter = filter;
    return {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve(equipment).then(resolve, reject);
      },
    };
  };

  const res = createMockRes();
  let capturedError = null;
  try {
    await getAllEquipment(
      { query: { category: 'Tractor' } },
      res,
      (err) => {
        capturedError = err;
      }
    );
  } finally {
    Equipment.find = originalFind;
  }

  assert.equal(capturedError, null);
  assert.deepEqual(appliedFilter, { category: 'Tractor' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 1);
  assert.equal(res.body.equipment, equipment);
});

test('getEquipmentById returns the matching listing or a 404 error', async () => {
  const equipmentId = new mongoose.Types.ObjectId().toString();
  const equipment = { _id: equipmentId, name: 'Field Tractor' };
  const originalFindById = Equipment.findById;

  try {
    Equipment.findById = () => createPopulateQuery(equipment);
    const res = createMockRes();
    let capturedError = null;

    await getEquipmentById(
      { params: { id: equipmentId } },
      res,
      (err) => {
        capturedError = err;
      }
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.equipment, equipment);
    assert.equal(capturedError, null);

    Equipment.findById = () => createPopulateQuery(null);
    let notFoundError = null;
    await getEquipmentById(
      { params: { id: equipmentId } },
      createMockRes(),
      (err) => {
        notFoundError = err;
      }
    );
    assert.equal(notFoundError.statusCode, 404);
    assert.equal(notFoundError.message, 'Equipment not found');
  } finally {
    Equipment.findById = originalFindById;
  }
});

test('validateEquipmentQuery rejects invalid filters and accepts valid filters', () => {
  for (const query of [
    { category: 'Spaceship' },
    { available: 'yes' },
    { minPrice: '-1' },
    { minPrice: '200', maxPrice: '100' },
  ]) {
    let capturedError = null;
    validateEquipmentQuery({ query }, {}, (err) => {
      capturedError = err;
    });
    assert.equal(capturedError.statusCode, 400);
  }

  let passed = false;
  validateEquipmentQuery(
    {
      query: {
        category: 'Tractor',
        available: 'true',
        minPrice: '100',
        maxPrice: '500',
      },
    },
    {},
    (err) => {
      assert.equal(err, undefined);
      passed = true;
    }
  );
  assert.equal(passed, true);
});

test('validateObjectIdParam returns a clear 400 for malformed IDs', () => {
  let capturedError = null;
  validateObjectIdParam('id', 'equipment ID')(
    { params: { id: 'not-an-object-id' } },
    {},
    (err) => {
      capturedError = err;
    }
  );

  assert.equal(capturedError.statusCode, 400);
  assert.equal(capturedError.message, 'Invalid equipment ID');
});

test('buildEquipmentFilter builds search, category, location, price, and availability filters', () => {
  const filter = buildEquipmentFilter({
    search: 'tractor (50hp)',
    category: 'Tractor',
    location: 'Pune',
    minPrice: '500',
    maxPrice: '2000',
    available: 'true',
  });

  assert.equal(filter.category, 'Tractor');
  assert.equal(filter.available, true);
  assert.deepEqual(filter.pricePerDay, { $gte: 500, $lte: 2000 });
  assert.equal(filter.location instanceof RegExp, true);
  assert.equal(filter.location.test('pune, maharashtra'), true);
  assert.equal(Array.isArray(filter.$or), true);
  assert.equal(filter.$or.length, 3);
  assert.equal(filter.$or[0].name.test('John Deere Tractor (50HP)'), true);

  const allCategoryFilter = buildEquipmentFilter({ category: 'All' });
  assert.equal(allCategoryFilter.category, undefined);
});
