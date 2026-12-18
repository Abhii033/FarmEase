const Equipment = require('../models/Equipment');
const createHttpError = require('../utils/httpError');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build a MongoDB filter object from query parameters (search, category, location, price, availability).
 */
function buildEquipmentFilter(query = {}) {
  const filter = {};

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (
    query.category &&
    String(query.category).trim() &&
    String(query.category).trim().toLowerCase() !== 'all'
  ) {
    filter.category = String(query.category).trim();
  }

  if (query.location && String(query.location).trim()) {
    filter.location = new RegExp(
      escapeRegex(String(query.location).trim()),
      'i'
    );
  }

  const minPrice = Number(query.minPrice);
  const maxPrice = Number(query.maxPrice);
  const hasMinPrice =
    query.minPrice !== undefined &&
    query.minPrice !== '' &&
    !Number.isNaN(minPrice);
  const hasMaxPrice =
    query.maxPrice !== undefined &&
    query.maxPrice !== '' &&
    !Number.isNaN(maxPrice);

  if (hasMinPrice || hasMaxPrice) {
    filter.pricePerDay = {};
    if (hasMinPrice) {
      filter.pricePerDay.$gte = minPrice;
    }
    if (hasMaxPrice) {
      filter.pricePerDay.$lte = maxPrice;
    }
  }

  if (query.available === 'true') {
    filter.available = true;
  } else if (query.available === 'false') {
    filter.available = false;
  }

  return filter;
}

/**
 * GET /api/equipment
 * Public endpoint returning equipment listings with optional search and filters.
 */
async function getAllEquipment(req, res, next) {
  try {
    const filter = buildEquipmentFilter(req.query);
    const equipment = await Equipment.find(filter)
      .populate('owner', 'name location phone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: equipment.length,
      equipment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/equipment/my-listings
 * Protected endpoint for an equipment owner to view their own listings.
 */
async function getMyEquipment(req, res, next) {
  try {
    const equipment = await Equipment.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: equipment.length,
      equipment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/equipment/:id
 * Public endpoint returning a single equipment item by ID.
 */
async function getEquipmentById(req, res, next) {
  try {
    const equipment = await Equipment.findById(req.params.id).populate(
      'owner',
      'name email phone location'
    );

    if (!equipment) {
      return next(createHttpError('Equipment not found', 404));
    }

    return res.status(200).json({
      success: true,
      equipment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/equipment
 * Create a new equipment listing (equipment owners only).
 */
async function createEquipment(req, res, next) {
  try {
    const { name, category, description, pricePerDay, location, imageUrl, available } =
      req.body;

    const equipment = await Equipment.create({
      name: name.trim(),
      category,
      description: description.trim(),
      pricePerDay: Number(pricePerDay),
      location: location.trim(),
      imageUrl: imageUrl ? imageUrl.trim() : '',
      available: available !== undefined ? available : true,
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      equipment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/equipment/:id
 * Update an equipment listing (only the owner who created it).
 */
async function updateEquipment(req, res, next) {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return next(createHttpError('Equipment not found', 404));
    }

    if (equipment.owner.toString() !== req.user._id.toString()) {
      return next(
        createHttpError('You can only update your own equipment listings', 403)
      );
    }

    const { name, category, description, pricePerDay, location, imageUrl, available } =
      req.body;

    if (name !== undefined) equipment.name = name.trim();
    if (category !== undefined) equipment.category = category;
    if (description !== undefined) equipment.description = description.trim();
    if (pricePerDay !== undefined) equipment.pricePerDay = Number(pricePerDay);
    if (location !== undefined) equipment.location = location.trim();
    if (imageUrl !== undefined) equipment.imageUrl = imageUrl.trim();
    if (available !== undefined) equipment.available = available;

    const updatedEquipment = await equipment.save();

    return res.status(200).json({
      success: true,
      equipment: updatedEquipment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/equipment/:id
 * Delete an equipment listing (only the owner who created it).
 */
async function deleteEquipment(req, res, next) {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return next(createHttpError('Equipment not found', 404));
    }

    if (equipment.owner.toString() !== req.user._id.toString()) {
      return next(
        createHttpError('You can only delete your own equipment listings', 403)
      );
    }

    await equipment.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Equipment listing deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  buildEquipmentFilter,
  getAllEquipment,
  getMyEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};
