const express = require('express');
const Income = require('../models/Income');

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

    const incomes = await Income.find(filter).sort({ date: -1 });
    res.json(incomes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, amount, date, note, vault } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (amount == null || amount < 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const income = await Income.create({
      title: title.trim(),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
      vault: vault === 'cash' ? 'cash' : 'bank',
    });

    res.status(201).json(income);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { title, amount, date, note } = req.body;
    const update = {};

    if (title) update.title = title.trim();
    if (amount != null) update.amount = Number(amount);
    if (date) update.date = new Date(date);
    if (note !== undefined) update.note = note.trim();

    const income = await Income.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }
    res.json(income);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const income = await Income.findByIdAndDelete(req.params.id);
    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }
    res.json({ message: 'Income deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
