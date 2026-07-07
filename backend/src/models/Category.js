const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    color: {
      type: String,
      default: '#6366F1',
    },
    icon: {
      type: String,
      default: 'tag',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
