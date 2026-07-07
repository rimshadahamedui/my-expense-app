const express = require('express');
const Withdrawal = require('../models/Withdrawal');
const Deposit = require('../models/Deposit');
const { computeVaultBalances } = require('../utils/vaults');

const router = express.Router();

router.get('/balances', async (req, res) => {
  try {
    const balances = await computeVaultBalances();
    res.json(balances);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/withdrawals', async (req, res) => {
  try {
    const withdrawals = await Withdrawal.find().sort({ date: -1 });
    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/withdraw', async (req, res) => {
  try {
    const { amount, date, note } = req.body;
    const parsed = Number(amount);

    if (!parsed || parsed <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const balances = await computeVaultBalances();
    if (parsed > balances.bank) {
      return res.status(400).json({
        message: `Insufficient bank balance. Available: ${balances.bank}`,
      });
    }

    const withdrawal = await Withdrawal.create({
      amount: parsed,
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
    });

    const updated = await computeVaultBalances();
    res.status(201).json({ withdrawal, balances: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/deposits', async (req, res) => {
  try {
    const deposits = await Deposit.find().sort({ date: -1 });
    res.json(deposits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/deposit', async (req, res) => {
  try {
    const { amount, date, note } = req.body;
    const parsed = Number(amount);

    if (!parsed || parsed <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const balances = await computeVaultBalances();
    if (parsed > balances.cash) {
      return res.status(400).json({
        message: `Insufficient cash balance. Available: ${balances.cash}`,
      });
    }

    const deposit = await Deposit.create({
      amount: parsed,
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
    });

    const updated = await computeVaultBalances();
    res.status(201).json({ deposit, balances: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/deposits/:id', async (req, res) => {
  try {
    const deposit = await Deposit.findByIdAndDelete(req.params.id);
    if (!deposit) {
      return res.status(404).json({ message: 'Deposit not found' });
    }
    const balances = await computeVaultBalances();
    res.json({ message: 'Deposit deleted', balances });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/withdrawals/:id', async (req, res) => {
  try {
    const withdrawal = await Withdrawal.findByIdAndDelete(req.params.id);
    if (!withdrawal) {
      return res.status(404).json({ message: 'Withdrawal not found' });
    }
    const balances = await computeVaultBalances();
    res.json({ message: 'Withdrawal deleted', balances });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
