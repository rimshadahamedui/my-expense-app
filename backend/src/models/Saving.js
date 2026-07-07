const mongoose = require('mongoose');

const savingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    sourceVault: {
      type: String,
      enum: ['cash', 'bank'],
      default: 'bank',
    },
  },
  { timestamps: true }
);

savingSchema.index({ date: -1 });

module.exports = mongoose.model('Saving', savingSchema);
