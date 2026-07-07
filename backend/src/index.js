require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const categoryRoutes = require('./routes/categories');
const expenseRoutes = require('./routes/expenses');
const incomeRoutes = require('./routes/income');
const summaryRoutes = require('./routes/summary');
const statsRoutes = require('./routes/stats');
const vaultRoutes = require('./routes/vaults');
const borrowLendRoutes = require('./routes/borrowLend');
const savingsRoutes = require('./routes/savings');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/categories', categoryRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/income', incomeRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/vaults', vaultRoutes);
app.use('/api/borrow-lend', borrowLendRoutes);
app.use('/api/savings', savingsRoutes);

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
