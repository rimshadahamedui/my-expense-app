const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

depositSchema.index({ date: -1 });

module.exports = mongoose.model('Deposit', depositSchema);
