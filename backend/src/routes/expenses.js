const express = require('express');
const Expense = require('../models/Expense');

const router = express.Router();

function getMonthRange(year, month) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

router.get('/suggestions', async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    if (!q || q.length < 2) {
      return res.json([]);
    }

    const expenses = await Expense.find({
      title: { $regex: q, $options: 'i' },
    })
      .select('title amount category paymentMethod')
      .populate('category', 'name color icon')
      .sort({ date: -1 })
      .limit(50);

    const seen = new Map();
    expenses.forEach((e) => {
      const key = e.title.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, {
          title: e.title,
          lastAmount: e.amount,
          category: e.category,
          paymentMethod: e.paymentMethod,
          count: 1,
        });
      } else {
        seen.get(key).count += 1;
      }
    });

    const suggestions = Array.from(seen.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    res.json(suggestions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { year, month } = req.query;
    const filter = {};

    if (year && month) {
      const { start, end } = getMonthRange(Number(year), Number(month));
      filter.date = { $gte: start, $lte: end };
    }

    const expenses = await Expense.find(filter)
      .populate('category', 'name color icon')
      .sort({ date: -1 });

    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, amount, category, date, note, paymentMethod } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (amount == null || amount < 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }
    if (!category) {
      return res.status(400).json({ message: 'Category is required' });
    }

    const expense = await Expense.create({
      title: title.trim(),
      amount: Number(amount),
      category,
      date: date ? new Date(date) : new Date(),
      note: note?.trim() || '',
      paymentMethod: paymentMethod === 'card' ? 'card' : 'cash',
    });

    await expense.populate('category', 'name color icon');
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { title, amount, category, date, note, paymentMethod } = req.body;
    const update = {};

    if (title) update.title = title.trim();
    if (amount != null) update.amount = Number(amount);
    if (category) update.category = category;
    if (date) update.date = new Date(date);
    if (note !== undefined) update.note = note.trim();
    if (paymentMethod) update.paymentMethod = paymentMethod === 'card' ? 'card' : 'cash';

    const expense = await Expense.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).populate('category', 'name color icon');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    res.json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
