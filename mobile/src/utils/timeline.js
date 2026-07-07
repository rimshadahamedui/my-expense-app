import { getMonthName } from './format';

export function buildAllEntries(expenses = [], incomes = [], savings = []) {
  return [
    ...expenses.map((expense) => ({
      id: expense._id,
      type: 'expense',
      date: expense.date,
      data: expense,
    })),
    ...incomes.map((income) => ({
      id: income._id,
      type: 'income',
      date: income.date,
      data: income,
    })),
    ...savings.map((saving) => ({
      id: saving._id,
      type: 'saving',
      date: saving.date,
      data: saving,
    })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function filterEntriesByMonth(entries, year, month) {
  return entries.filter((entry) => {
    const date = new Date(entry.date);
    return date.getFullYear() === year && date.getMonth() + 1 === month;
  });
}

export function filterEntriesByPayment(entries, paymentFilter) {
  if (!paymentFilter || paymentFilter === 'all') return entries;
  return entries.filter((entry) => {
    if (entry.type === 'expense') {
      return entry.data.paymentMethod === paymentFilter;
    }
    if (entry.type === 'income') {
      const vault = paymentFilter === 'cash' ? 'cash' : 'bank';
      return entry.data.vault === vault;
    }
    if (entry.type === 'saving') {
      const vault = paymentFilter === 'cash' ? 'cash' : 'bank';
      return entry.data.sourceVault === vault;
    }
    return false;
  });
}

export function filterEntriesByCategory(entries, categoryId) {
  if (!categoryId) return entries;
  return entries.filter((entry) => {
    if (entry.type !== 'expense') return false;
    const catId = entry.data.category?._id || entry.data.category;
    return String(catId) === String(categoryId);
  });
}

export function buildTimelineSections(expenses = [], incomes = [], savings = []) {
  const entries = buildAllEntries(expenses, incomes, savings);

  const monthMap = new Map();

  entries.forEach((entry) => {
    const date = new Date(entry.date);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const key = `${year}-${month}`;

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        year,
        month,
        title: `${getMonthName(month)} ${year}`,
        data: [],
        incomeTotal: 0,
        expenseTotal: 0,
        savingsTotal: 0,
      });
    }

    const section = monthMap.get(key);
    section.data.push(entry);

    if (entry.type === 'income') {
      section.incomeTotal += entry.data.amount;
    } else if (entry.type === 'saving') {
      section.savingsTotal += entry.data.amount;
    } else {
      section.expenseTotal += entry.data.amount;
    }
  });

  return Array.from(monthMap.values()).sort(
    (a, b) => b.year - a.year || b.month - a.month
  );
}
