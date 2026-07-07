export function getSpendingAllowance({
  income,
  totalSpent,
  totalSaved,
  daysRemaining,
}) {
  const savedThisMonth = Number(totalSaved) || 0;
  const amountLeftToSpend = income - totalSpent - savedThisMonth;
  const dailySpendAllowance =
    daysRemaining > 0 ? amountLeftToSpend / daysRemaining : amountLeftToSpend;

  return { savedThisMonth, amountLeftToSpend, dailySpendAllowance };
}
