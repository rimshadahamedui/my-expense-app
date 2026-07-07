/** Only actual saving entries reduce spending allowance — goals are tracked separately. */
function getSpendingAllowance({ income, totalSpent, totalSaved, daysRemaining }) {
  const savedThisMonth = Number(totalSaved) || 0;
  const amountLeftToSpend = income - totalSpent - savedThisMonth;
  const dailySpendAllowance =
    daysRemaining > 0 ? amountLeftToSpend / daysRemaining : amountLeftToSpend;

  return {
    totalSaved: savedThisMonth,
    savingsDeducted: savedThisMonth,
    amountLeftToSpend,
    dailySpendAllowance,
  };
}

module.exports = { getSpendingAllowance };
