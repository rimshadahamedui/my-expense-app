const express = require('express');
const Category = require('../models/Category');
const Expense = require('../models/Expense');

const router = express.Router();

const DEFAULT_CATEGORIES = [
  { name: 'Food', color: '#F97316', icon: 'restaurant' },
  { name: 'Transport', color: '#3B82F6', icon: 'car' },
  { name: 'Shopping', color: '#EC4899', icon: 'cart' },
  { name: 'Bills', color: '#8B5CF6', icon: 'receipt' },
  { name: 'Entertainment', color: '#10B981', icon: 'game-controller' },
  { name: 'Health', color: '#EF4444', icon: 'medkit' },
  { name: 'Other', color: '#6B7280', icon: 'ellipsis-horizontal' },
];

router.get('/', async (req, res) => {
  try {
    let categories = await Category.find().sort({ name: 1 });
    if (categories.length === 0) {
      categories = await Category.insertMany(DEFAULT_CATEGORIES);
    }
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    const category = await Category.create({
      name: name.trim(),
      color: color || '#6366F1',
      icon: icon || 'tag',
    });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      {
        ...(name && { name: name.trim() }),
        ...(color && { color }),
        ...(icon && { icon }),
      },
      { new: true, runValidators: true }
    );
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const expenseCount = await Expense.countDocuments({ category: category._id });
    if (expenseCount > 0) {
      let fallback = await Category.findOne({ name: 'Other' });
      if (!fallback) {
        fallback = await Category.create({
          name: 'Other',
          color: '#6B7280',
          icon: 'ellipsis-horizontal',
        });
      }
      if (fallback._id.equals(category._id)) {
        return res.status(400).json({
          message: 'Cannot delete the Other category while expenses use it',
        });
      }
      await Expense.updateMany({ category: category._id }, { category: fallback._id });
    }

    await category.deleteOne();
    res.json({ message: 'Category deleted', reassignedExpenses: expenseCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
