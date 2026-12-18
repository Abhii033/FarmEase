const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../app');
const User = require('../models/User');
const {
  validateRegister,
  validateLogin,
} = require('../middleware/validateMiddleware');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { notFound, errorHandler } = require('../middleware/errorMiddleware');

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

test('Express app initializes cleanly', () => {
  assert.equal(typeof app, 'function');
});

test('validateRegister rejects short name and invalid email', () => {
  let capturedError = null;
  validateRegister(
    { body: { name: 'A', email: 'not-an-email', password: 'password123' } },
    {},
    (err) => {
      capturedError = err;
    }
  );
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 400);

  capturedError = null;
  validateRegister(
    { body: { name: 'Asha', email: 'bad-email', password: 'password123' } },
    {},
    (err) => {
      capturedError = err;
    }
  );
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 400);
});

test('validateRegister rejects invalid role and accepts valid farmer/owner input', () => {
  let capturedError = null;
  validateRegister(
    {
      body: {
        name: 'Ramesh',
        email: 'ramesh@example.com',
        password: 'password123',
        role: 'admin',
      },
    },
    {},
    (err) => {
      capturedError = err;
    }
  );
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 400);

  let passed = false;
  validateRegister(
    {
      body: {
        name: 'Ramesh',
        email: 'ramesh@example.com',
        password: 'password123',
        role: 'owner',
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

test('validateLogin enforces email and password presence', () => {
  let capturedError = null;
  validateLogin({ body: { email: 'farmer@example.com' } }, {}, (err) => {
    capturedError = err;
  });
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 400);

  let passed = false;
  validateLogin(
    { body: { email: 'farmer@example.com', password: 'secret' } },
    {},
    (err) => {
      assert.equal(err, undefined);
      passed = true;
    }
  );
  assert.equal(passed, true);
});

test('authorizeRoles permits allowed role and blocks others with 403', () => {
  const ownerOnly = authorizeRoles('owner');

  let blockedErr = null;
  ownerOnly({ user: { role: 'farmer' } }, {}, (err) => {
    blockedErr = err;
  });
  assert.ok(blockedErr);
  assert.equal(blockedErr.statusCode, 403);

  let allowed = false;
  ownerOnly({ user: { role: 'owner' } }, {}, (err) => {
    assert.equal(err, undefined);
    allowed = true;
  });
  assert.equal(allowed, true);
});

test('errorHandler handles duplicate key, CastError, and notFound', () => {
  let notFoundErr = null;
  notFound({ originalUrl: '/api/unknown' }, {}, (err) => {
    notFoundErr = err;
  });
  assert.equal(notFoundErr.statusCode, 404);

  const dupRes = createMockRes();
  errorHandler(
    { code: 11000, keyValue: { email: 'test@example.com' } },
    {},
    dupRes,
    () => {}
  );
  assert.equal(dupRes.statusCode, 409);
  assert.equal(dupRes.body.success, false);

  const castRes = createMockRes();
  errorHandler(
    { name: 'CastError', path: '_id', value: 'bad-id' },
    {},
    castRes,
    () => {}
  );
  assert.equal(castRes.statusCode, 400);
  assert.match(castRes.body.message, /Invalid _id/);
});

test('errorHandler formats schema validation and non-email duplicate errors', () => {
  const validationRes = createMockRes();
  errorHandler(
    {
      name: 'ValidationError',
      errors: {
        name: { message: 'Equipment name is required' },
        pricePerDay: { message: 'Daily rental price must be at least 1' },
      },
    },
    {},
    validationRes,
    (err) => assert.fail(err)
  );
  assert.equal(validationRes.statusCode, 400);
  assert.equal(
    validationRes.body.message,
    'Equipment name is required, Daily rental price must be at least 1'
  );

  const duplicateRes = createMockRes();
  errorHandler(
    { code: 11000, keyValue: { serialNumber: 'EQ-42' } },
    {},
    duplicateRes,
    (err) => assert.fail(err)
  );
  assert.equal(duplicateRes.statusCode, 409);
  assert.equal(duplicateRes.body.message, 'A record with that serialNumber already exists');
});

test('errorHandler avoids exposing unexpected production server errors', () => {
  const errorRes = createMockRes();
  const previousNodeEnv = process.env.NODE_ENV;
  const previousConsoleError = console.error;

  process.env.NODE_ENV = 'production';
  console.error = () => {};
  try {
    errorHandler(
      new Error('Database connection details'),
      {},
      errorRes,
      () => {}
    );
  } finally {
    console.error = previousConsoleError;
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  }

  assert.equal(errorRes.statusCode, 500);
  assert.equal(errorRes.body.message, 'Internal server error');
});

test('protect rejects missing Bearer token with 401', async () => {
  let capturedError = null;
  await protect({ headers: {} }, {}, (err) => {
    capturedError = err;
  });
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 401);
});

test('User schema validates role enum', async () => {
  const invalidUser = new User({
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    role: 'invalid-role',
  });
  await assert.rejects(
    () => invalidUser.validate(),
    (err) => Boolean(err && err.errors && err.errors.role)
  );
});
