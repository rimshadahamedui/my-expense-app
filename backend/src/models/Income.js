const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema(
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
    vault: {
      type: String,
      enum: ['cash', 'bank'],
      default: 'bank',
    },
  },
  { timestamps: true }
);

incomeSchema.index({ date: -1 });

module.exports = mongoose.model('Income', incomeSchema);
