const express = require('express');
const BorrowLend = require('../models/BorrowLend');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { settled } = req.query;
    const filter = {};
    if (settled !== undefined) filter.settled = settled === 'true';

    const records = await BorrowLend.find(filter).sort({ date: -1 });
    const summary = {
      totalBorrowed: records
        .filter((r) => r.type === 'borrowed' && !r.settled)
        .reduce((s, r) => s + r.amount, 0),
      totalLent: records
        .filter((r) => r.type === 'lent' && !r.settled)
        .reduce((s, r) => s + r.amount, 0),
    };
    res.json({ records, summary });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { type, personName, amount, date, note } = req.body;

    if (!['borrowed', 'lent'].includes(type)) {
      return res.status(400).json({ message: 'Type must be borrowed or lent' });
    }
    if (!personName?.trim()) {
      return res.status(400).json({ message: 'Person name is required' });
    }
    if (amount == null || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const record = await BorrowLend.create({
      type,
      personName: personName.trim(),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
    });

    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/settle', async (req, res) => {
  try {
    const record = await BorrowLend.findByIdAndUpdate(
      req.params.id,
      { settled: true, settledDate: new Date() },
      { new: true }
    );
    if (!record) {
      return res.status(404).json({ message: 'Record not found' });
    }
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const record = await BorrowLend.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Record not found' });
    }
    res.json({ message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
