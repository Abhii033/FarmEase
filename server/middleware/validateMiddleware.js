const mongoose = require('mongoose');
const { EQUIPMENT_CATEGORIES } = require('../models/Equipment');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const ALLOWED_ROLES = ['farmer', 'owner'];
const UPDATABLE_BOOKING_STATUSES = [
  'approved',
  'rejected',
  'cancelled',
  'completed',
];
const EQUIPMENT_FIELDS = [
  'name',
  'category',
  'description',
  'pricePerDay',
  'location',
  'imageUrl',
  'available',
];

function validationError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate registration request payload before hitting the controller.
 */
function validateRegister(req, res, next) {
  const { name, email, password, role } = req.body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return next(validationError('Name must be at least 2 characters long'));
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(validationError('Please provide a valid email address'));
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return next(validationError('Password must be at least 6 characters long'));
  }

  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    return next(validationError('Role must be either farmer or owner'));
  }

  return next();
}

/**
 * Validate login request payload before hitting the controller.
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(validationError('Please provide a valid email address'));
  }

  if (!password || typeof password !== 'string') {
    return next(validationError('Password is required'));
  }

  return next();
}

/**
 * Shared validator for equipment creation (requireAll = true) and updates.
 */
function validateEquipmentBody(body, { requireAll }) {
  if (!requireAll) {
    const hasAnyField = EQUIPMENT_FIELDS.some(
      (field) => body[field] !== undefined
    );
    if (!hasAnyField) {
      return 'Provide at least one field to update';
    }
  }

  if (requireAll || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      return 'Equipment name must be at least 2 characters';
    }
  }

  if (requireAll || body.category !== undefined) {
    if (!EQUIPMENT_CATEGORIES.includes(body.category)) {
      return `Category must be one of: ${EQUIPMENT_CATEGORIES.join(', ')}`;
    }
  }

  if (requireAll || body.description !== undefined) {
    if (
      typeof body.description !== 'string' ||
      body.description.trim().length < 10
    ) {
      return 'Description must be at least 10 characters';
    }
  }

  if (requireAll || body.pricePerDay !== undefined) {
    const parsedPrice = Number(body.pricePerDay);
    if (
      body.pricePerDay === undefined ||
      body.pricePerDay === '' ||
      Number.isNaN(parsedPrice) ||
      parsedPrice < 1
    ) {
      return 'Daily rental price must be at least 1';
    }
  }

  if (requireAll || body.location !== undefined) {
    if (typeof body.location !== 'string' || body.location.trim().length < 2) {
      return 'Location must be at least 2 characters';
    }
  }

  if (body.imageUrl !== undefined && body.imageUrl !== '') {
    if (
      typeof body.imageUrl !== 'string' ||
      !isValidHttpUrl(body.imageUrl.trim())
    ) {
      return 'Image URL must be a valid http or https URL';
    }
  }

  if (body.available !== undefined && typeof body.available !== 'boolean') {
    return 'Available must be a boolean value';
  }

  return null;
}

function validateEquipmentCreate(req, res, next) {
  const message = validateEquipmentBody(req.body || {}, { requireAll: true });
  return message ? next(validationError(message)) : next();
}

function validateEquipmentUpdate(req, res, next) {
  const message = validateEquipmentBody(req.body || {}, { requireAll: false });
  return message ? next(validationError(message)) : next();
}

/**
 * Validate optional equipment listing filters before querying MongoDB.
 */
function validateEquipmentQuery(req, res, next) {
  const query = req.query || {};
  const stringFields = ['search', 'category', 'location', 'minPrice', 'maxPrice', 'available'];

  for (const field of stringFields) {
    if (query[field] !== undefined && typeof query[field] !== 'string') {
      return next(validationError(`${field} must be a single text value`));
    }
  }

  if (
    query.category &&
    query.category.trim().toLowerCase() !== 'all' &&
    !EQUIPMENT_CATEGORIES.includes(query.category.trim())
  ) {
    return next(
      validationError(
        `Category must be one of: ${EQUIPMENT_CATEGORIES.join(', ')}`
      )
    );
  }

  for (const field of ['minPrice', 'maxPrice']) {
    if (query[field] !== undefined && query[field] !== '') {
      const price = Number(query[field]);
      if (!Number.isFinite(price) || price < 0) {
        return next(validationError(`${field} must be a non-negative number`));
      }
    }
  }

  if (
    query.minPrice !== undefined &&
    query.minPrice !== '' &&
    query.maxPrice !== undefined &&
    query.maxPrice !== '' &&
    Number(query.minPrice) > Number(query.maxPrice)
  ) {
    return next(validationError('minPrice cannot be greater than maxPrice'));
  }

  if (
    query.available !== undefined &&
    !['', 'true', 'false'].includes(query.available)
  ) {
    return next(validationError('available must be true or false'));
  }

  return next();
}

function validateObjectIdParam(paramName, resourceName = paramName) {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[paramName])) {
      return next(validationError(`Invalid ${resourceName}`));
    }
    return next();
  };
}

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

/**
 * Validate fields when creating a rental booking.
 */
function validateBookingCreate(req, res, next) {
  const { equipmentId, startDate, endDate, notes } = req.body || {};

  if (!equipmentId || !mongoose.isValidObjectId(equipmentId)) {
    return next(validationError('Please provide a valid equipmentId'));
  }

  if (!isValidDateOnly(startDate)) {
    return next(validationError('Please provide a valid startDate'));
  }

  if (!isValidDateOnly(endDate)) {
    return next(validationError('Please provide a valid endDate'));
  }

  if (notes !== undefined && typeof notes !== 'string') {
    return next(validationError('Notes must be a text value'));
  }

  if (notes && notes.trim().length > 500) {
    return next(validationError('Notes cannot exceed 500 characters'));
  }

  return next();
}

/**
 * Validate status value when updating a booking.
 */
function validateBookingStatusUpdate(req, res, next) {
  const { status } = req.body || {};

  if (!status || !UPDATABLE_BOOKING_STATUSES.includes(status)) {
    return next(
      validationError(
        `Status must be one of: ${UPDATABLE_BOOKING_STATUSES.join(', ')}`
      )
    );
  }

  return next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateEquipmentCreate,
  validateEquipmentUpdate,
  validateEquipmentQuery,
  validateObjectIdParam,
  validateBookingCreate,
  validateBookingStatusUpdate,
};
