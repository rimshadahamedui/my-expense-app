const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Withdrawal = require('../models/Withdrawal');
const Deposit = require('../models/Deposit');
const Saving = require('../models/Saving');

async function computeVaultBalances() {
  const [incomes, expenses, withdrawals, deposits, savings] = await Promise.all([
    Income.find(),
    Expense.find(),
    Withdrawal.find(),
    Deposit.find(),
    Saving.find(),
  ]);

  const bankSavings = savings
    .filter((s) => s.sourceVault === 'bank')
    .reduce((sum, s) => sum + s.amount, 0);
  const cashSavings = savings
    .filter((s) => s.sourceVault === 'cash')
    .reduce((sum, s) => sum + s.amount, 0);

  let bank =
    incomes.filter((i) => i.vault === 'bank').reduce((s, i) => s + i.amount, 0) -
    expenses.filter((e) => e.paymentMethod === 'card').reduce((s, e) => s + e.amount, 0) -
    withdrawals.reduce((s, w) => s + w.amount, 0) +
    deposits.reduce((s, d) => s + d.amount, 0) -
    bankSavings;

  let cash =
    incomes.filter((i) => i.vault === 'cash').reduce((s, i) => s + i.amount, 0) -
    expenses.filter((e) => e.paymentMethod === 'cash').reduce((s, e) => s + e.amount, 0) +
    withdrawals.reduce((s, w) => s + w.amount, 0) -
    deposits.reduce((s, d) => s + d.amount, 0) -
    cashSavings;

  const totalSaved = savings.reduce((s, item) => s + item.amount, 0);

  return {
    bank: Math.round(bank * 100) / 100,
    cash: Math.round(cash * 100) / 100,
    total: Math.round((bank + cash) * 100) / 100,
    savings: Math.round(totalSaved * 100) / 100,
  };
}

module.exports = { computeVaultBalances };
