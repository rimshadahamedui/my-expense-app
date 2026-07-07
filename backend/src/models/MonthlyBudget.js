const mongoose = require('mongoose');

const monthlyBudgetSchema = new mongoose.Schema(
  {
    year: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    savingsGoal: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

monthlyBudgetSchema.index({ year: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('MonthlyBudget', monthlyBudgetSchema);
