const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

withdrawalSchema.index({ date: -1 });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
