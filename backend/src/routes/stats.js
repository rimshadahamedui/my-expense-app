const express = require('express');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Saving = require('../models/Saving');
const Category = require('../models/Category');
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

router.get('/categories', async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = req.query.month ? Number(req.query.month) : null;

    const allCategories = await Category.find().sort({ name: 1 });

    let start, end;
    if (month) {
      ({ start, end } = getMonthRange(year, month));
    } else {
      start = new Date(year, 0, 1);
      end = new Date(year, 11, 31, 23, 59, 59, 999);
    }

    const expenses = await Expense.find({
      date: { $gte: start, $lte: end },
    }).populate('category', 'name color icon');

    const totals = {};
    allCategories.forEach((cat) => {
      totals[cat._id.toString()] = { category: cat, total: 0, count: 0 };
    });

    expenses.forEach((e) => {
      const id = e.category._id.toString();
      if (!totals[id]) {
        totals[id] = { category: e.category, total: 0, count: 0 };
      }
      totals[id].total += e.amount;
      totals[id].count += 1;
    });

    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
    const categories = Object.values(totals)
      .map((item) => ({
        ...item,
        percentage: totalSpent > 0 ? Math.round((item.total / totalSpent) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const activeCategories = categories.filter((c) => c.total > 0);

    res.json({
      year,
      month,
      totalSpent,
      expenseCount: expenses.length,
      categories,
      activeCategories,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/monthly', async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const months = req.query.months
      ? req.query.months.split(',').map(Number)
      : null;

    const results = [];
    const monthList = months || Array.from({ length: 12 }, (_, i) => i + 1);

    for (const month of monthList) {
      const { start, end } = getMonthRange(year, month);
      const [expenses, incomes, budget] = await Promise.all([
        Expense.find({ date: { $gte: start, $lte: end } }).populate('category', 'name color icon'),
        Income.find({ date: { $gte: start, $lte: end } }),
        MonthlyBudget.findOne({ year, month }),
      ]);

      const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
      const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
      const cashSpent = expenses.filter((e) => e.paymentMethod === 'cash').reduce((s, e) => s + e.amount, 0);
      const cardSpent = expenses.filter((e) => e.paymentMethod === 'card').reduce((s, e) => s + e.amount, 0);

      const categoryMap = {};
      expenses.forEach((e) => {
        const id = e.category._id.toString();
        if (!categoryMap[id]) {
          categoryMap[id] = { category: e.category, total: 0, count: 0 };
        }
        categoryMap[id].total += e.amount;
        categoryMap[id].count += 1;
      });

      results.push({
        year,
        month,
        totalIncome,
        totalSpent,
        cashSpent,
        cardSpent,
        savingsGoal: budget?.savingsGoal ?? 0,
        expenseCount: expenses.length,
        categoryBreakdown: Object.values(categoryMap).sort((a, b) => b.total - a.total),
      });
    }

    res.json(months ? results : results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/daily-allowance', async (req, res) => {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getFullYear();
    const month = Number(req.query.month) || now.getMonth() + 1;

    const { start, end } = getMonthRange(year, month);
    const totalDays = getDaysInMonth(year, month);

    const [expenses, incomes, savings, budget] = await Promise.all([
      Expense.find({ date: { $gte: start, $lte: end } }),
      Income.find({ date: { $gte: start, $lte: end } }),
      Saving.find({ date: { $gte: start, $lte: end } }),
      MonthlyBudget.findOne({ year, month }),
    ]);

    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
    const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
    const totalSaved = savings.reduce((s, item) => s + item.amount, 0);
    const savingsGoal = budget?.savingsGoal ?? 0;

    const isCurrentMonth =
      now.getFullYear() === year && now.getMonth() + 1 === month;
    const currentDay = isCurrentMonth ? now.getDate() : totalDays;
    const daysRemaining = Math.max(totalDays - currentDay, 0);

    const allowance = getSpendingAllowance({
      income: totalIncome,
      totalSpent,
      totalSaved,
      daysRemaining,
    });

    const days = [];
    const dailyAllowance = allowance.dailySpendAllowance;
    for (let d = currentDay + 1; d <= totalDays; d++) {
      const date = new Date(year, month - 1, d);
      days.push({
        day: d,
        date: date.toISOString(),
        dayName: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        allowance: Math.round(dailyAllowance * 100) / 100,
        label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      });
    }

    const vaultBalances = await computeVaultBalances();

    res.json({
      year,
      month,
      totalIncome,
      totalSpent,
      savingsGoal,
      totalSaved,
      savingsReserved: allowance.savingsDeducted,
      amountLeftToSpend: allowance.amountLeftToSpend,
      dailyAllowance: Math.round(dailyAllowance * 100) / 100,
      daysRemaining: days.length,
      remainingDays: days,
      vaultBalances,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
