const mongoose = require('mongoose');

const borrowLendSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['borrowed', 'lent'],
      required: true,
    },
    personName: {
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
    settled: {
      type: Boolean,
      default: false,
    },
    settledDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

borrowLendSchema.index({ date: -1 });
borrowLendSchema.index({ settled: 1 });

module.exports = mongoose.model('BorrowLend', borrowLendSchema);
