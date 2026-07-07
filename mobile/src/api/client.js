import { API_BASE_URL } from '../config';

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

export const api = {
  getCategories: () => request('/categories'),
  createCategory: (body) =>
    request('/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id, body) =>
    request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  getExpenseSuggestions: (q) =>
    request(`/expenses/suggestions?q=${encodeURIComponent(q)}`),
  getExpenses: (year, month) =>
    request(
      year && month ? `/expenses?year=${year}&month=${month}` : '/expenses'
    ),
  createExpense: (body) =>
    request('/expenses', { method: 'POST', body: JSON.stringify(body) }),
  updateExpense: (id, body) =>
    request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  getIncomes: (year, month) =>
    request(year && month ? `/income?year=${year}&month=${month}` : '/income'),
  createIncome: (body) =>
    request('/income', { method: 'POST', body: JSON.stringify(body) }),
  deleteIncome: (id) => request(`/income/${id}`, { method: 'DELETE' }),

  getVaultBalances: () => request('/vaults/balances'),
  getWithdrawals: () => request('/vaults/withdrawals'),
  createWithdrawal: (body) =>
    request('/vaults/withdraw', { method: 'POST', body: JSON.stringify(body) }),
  deleteWithdrawal: (id) => request(`/vaults/withdrawals/${id}`, { method: 'DELETE' }),
  createDeposit: (body) =>
    request('/vaults/deposit', { method: 'POST', body: JSON.stringify(body) }),
  deleteDeposit: (id) => request(`/vaults/deposits/${id}`, { method: 'DELETE' }),

  getBorrowLend: (settled) =>
    request(`/borrow-lend${settled !== undefined ? `?settled=${settled}` : ''}`),
  createBorrowLend: (body) =>
    request('/borrow-lend', { method: 'POST', body: JSON.stringify(body) }),
  settleBorrowLend: (id) =>
    request(`/borrow-lend/${id}/settle`, { method: 'PUT' }),
  deleteBorrowLend: (id) => request(`/borrow-lend/${id}`, { method: 'DELETE' }),

  getSavings: (year, month) =>
    request(`/savings?year=${year}&month=${month}`),
  getAllSavings: async () => {
    const data = await request('/savings');
    return data.savings ?? [];
  },
  createSaving: (body) =>
    request('/savings', { method: 'POST', body: JSON.stringify(body) }),
  updateSaving: (id, body) =>
    request(`/savings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteSaving: (id) => request(`/savings/${id}`, { method: 'DELETE' }),

  getMonthlySummary: (year, month) =>
    request(`/summary/monthly?year=${year}&month=${month}`),
  getBudget: (year, month) =>
    request(`/summary/budget?year=${year}&month=${month}`),
  updateBudget: (body) =>
    request('/summary/budget', { method: 'PUT', body: JSON.stringify(body) }),

  getYearlyStats: (year) => request(`/stats/monthly?year=${year}`),
  getCategoryStats: (year, month) =>
    request(`/stats/categories?year=${year}${month ? `&month=${month}` : ''}`),
  getDailyAllowance: (year, month) =>
    request(`/stats/daily-allowance?year=${year}&month=${month}`),
};
