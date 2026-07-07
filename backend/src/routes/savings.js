const express = require('express');
const Saving = require('../models/Saving');
const MonthlyBudget = require('../models/MonthlyBudget');
const { computeVaultBalances } = require('../utils/vaults');

const router = express.Router();

function getMonthRange(year, month) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

router.get('/', async (req, res) => {
  try {
    const { year, month } = req.query;
    const filter = {};

    if (year && month) {
      const { start, end } = getMonthRange(Number(year), Number(month));
      filter.date = { $gte: start, $lte: end };
    }

    const savings = await Saving.find(filter).sort({ date: -1 });
    const totalSaved = savings.reduce((s, item) => s + item.amount, 0);

    let goal = 0;
    if (year && month) {
      const budget = await MonthlyBudget.findOne({
        year: Number(year),
        month: Number(month),
      });
      goal = budget?.savingsGoal ?? 0;
    }

    const allTime = await Saving.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const vaultBalances = await computeVaultBalances();

    res.json({
      savings,
      totalSaved,
      savingsGoal: goal,
      allTimeSaved: allTime[0]?.total ?? 0,
      vaultBalances,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, amount, date, note, sourceVault } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (amount == null || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const vault = sourceVault === 'cash' ? 'cash' : 'bank';
    const balances = await computeVaultBalances();
    const available = vault === 'cash' ? balances.cash : balances.bank;

    if (Number(amount) > available) {
      return res.status(400).json({
        message: `Insufficient ${vault} balance. Available: Rs. ${available}`,
      });
    }

    const saving = await Saving.create({
      title: title.trim(),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
      sourceVault: vault,
    });

    const updatedBalances = await computeVaultBalances();
    res.status(201).json({ saving, vaultBalances: updatedBalances });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const saving = await Saving.findById(req.params.id);
    if (!saving) {
      return res.status(404).json({ message: 'Saving not found' });
    }

    const title = req.body.title != null ? String(req.body.title).trim() : saving.title;
    const amount = req.body.amount != null ? Number(req.body.amount) : saving.amount;
    const sourceVault =
      req.body.sourceVault === 'cash' || req.body.sourceVault === 'bank'
        ? req.body.sourceVault
        : saving.sourceVault;
    const date = req.body.date ? new Date(req.body.date) : saving.date;
    const note = req.body.note != null ? String(req.body.note).trim() : saving.note;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const balances = await computeVaultBalances();
    let available = sourceVault === 'cash' ? balances.cash : balances.bank;
    if (sourceVault === saving.sourceVault) {
      available += saving.amount;
    }

    if (amount > available) {
      return res.status(400).json({
        message: `Insufficient ${sourceVault} balance. Available: Rs. ${available}`,
      });
    }

    saving.title = title;
    saving.amount = amount;
    saving.sourceVault = sourceVault;
    saving.date = date;
    saving.note = note;
    await saving.save();

    const vaultBalances = await computeVaultBalances();
    res.json({ saving, vaultBalances });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const saving = await Saving.findByIdAndDelete(req.params.id);
    if (!saving) {
      return res.status(404).json({ message: 'Saving not found' });
    }
    const vaultBalances = await computeVaultBalances();
    res.json({ message: 'Saving deleted', vaultBalances });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
