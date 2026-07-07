const express = require('express');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Saving = require('../models/Saving');
const MonthlyBudget = require('../models/MonthlyBudget');
const { computeVaultBalances } = require('../utils/vaults');
const { getSpendingAllowance } = require('../utils/allowance');

const router = express.Router();

function getMonthRange(year, month) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

router.get('/monthly', async (req, res) => {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getFullYear();
    const month = Number(req.query.month) || now.getMonth() + 1;

    const { start, end } = getMonthRange(year, month);
    const totalDays = getDaysInMonth(year, month);

    const [expenses, incomes, savings, budget] = await Promise.all([
      Expense.find({ date: { $gte: start, $lte: end } }).populate(
        'category',
        'name color icon'
      ),
      Income.find({ date: { $gte: start, $lte: end } }).sort({ date: -1 }),
      Saving.find({ date: { $gte: start, $lte: end } }),
      MonthlyBudget.findOne({ year, month }),
    ]);

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
    const totalSaved = savings.reduce((sum, s) => sum + s.amount, 0);
    const cashSpent = expenses.filter((e) => e.paymentMethod === 'cash').reduce((s, e) => s + e.amount, 0);
    const cardSpent = expenses.filter((e) => e.paymentMethod === 'card').reduce((s, e) => s + e.amount, 0);
    const vaultBalances = await computeVaultBalances();

    const categoryBreakdown = {};
    expenses.forEach((expense) => {
      const catId = expense.category._id.toString();
      if (!categoryBreakdown[catId]) {
        categoryBreakdown[catId] = {
          category: expense.category,
          total: 0,
          count: 0,
        };
      }
      categoryBreakdown[catId].total += expense.amount;
      categoryBreakdown[catId].count += 1;
    });

    const today = new Date();
    const isCurrentMonth =
      today.getFullYear() === year && today.getMonth() + 1 === month;

    const currentDay = isCurrentMonth ? today.getDate() : totalDays;
    const daysRemaining = Math.max(totalDays - currentDay, 0);
    const daysElapsed = currentDay;

    const savingsGoal = budget?.savingsGoal ?? 0;

    const allowance = getSpendingAllowance({
      income: totalIncome,
      totalSpent,
      totalSaved,
      daysRemaining,
    });

    const remainingBudget = totalIncome - totalSpent;
    const projectedSpend =
      daysElapsed > 0 ? (totalSpent / daysElapsed) * totalDays : 0;
    const projectedSavings = totalIncome - projectedSpend;

    res.json({
      year,
      month,
      totalDays,
      daysElapsed,
      daysRemaining,
      isCurrentMonth,
      income: totalIncome,
      incomes,
      savingsGoal,
      totalSaved,
      savingsReserved: allowance.savingsDeducted,
      totalSpent,
      cashSpent,
      cardSpent,
      vaultBalances,
      remainingBudget,
      amountLeftToSpend: allowance.amountLeftToSpend,
      dailySpendAllowance: allowance.dailySpendAllowance,
      projectedSpend,
      projectedSavings,
      expenseCount: expenses.length,
      incomeCount: incomes.length,
      categoryBreakdown: Object.values(categoryBreakdown).sort(
        (a, b) => b.total - a.total
      ),
      recentExpenses: expenses
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/budget', async (req, res) => {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getFullYear();
    const month = Number(req.query.month) || now.getMonth() + 1;

    const budget = await MonthlyBudget.findOne({ year, month });
    res.json(budget || { year, month, savingsGoal: 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/budget', async (req, res) => {
  try {
    const { year, month, savingsGoal } = req.body;

    if (!year || !month) {
      return res.status(400).json({ message: 'Year and month are required' });
    }
    if (savingsGoal != null && savingsGoal < 0) {
      return res.status(400).json({ message: 'Savings goal cannot be negative' });
    }

    const budget = await MonthlyBudget.findOneAndUpdate(
      { year, month },
      { savingsGoal: Number(savingsGoal) || 0 },
      { new: true, upsert: true, runValidators: true }
    );

    res.json(budget);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
