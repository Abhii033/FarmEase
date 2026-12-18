const mongoose = require('mongoose');

const EQUIPMENT_CATEGORIES = [
  'Tractor',
  'Harvester',
  'Plough',
  'Sprayer',
  'Seeder',
  'Irrigation',
  'Other',
];

const equipmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Equipment name is required'],
      trim: true,
      minlength: [2, 'Equipment name must be at least 2 characters'],
      maxlength: [100, 'Equipment name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: EQUIPMENT_CATEGORIES,
        message: `Category must be one of: ${EQUIPMENT_CATEGORIES.join(', ')}`,
      },
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Daily rental price is required'],
      min: [1, 'Daily rental price must be at least 1'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    available: {
      type: Boolean,
      default: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Equipment owner is required'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Equipment', equipmentSchema);
module.exports.EQUIPMENT_CATEGORIES = EQUIPMENT_CATEGORIES;
