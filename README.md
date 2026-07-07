# Expense Tracker

A personal monthly expense manager with **Node.js + MongoDB Atlas** backend and **React Native (Expo)** mobile app. No login required — single-user, local-first usage.

## Features

- **Monthly expense tracking** — add, view, and delete expenses
- **Categories** — create, edit, and delete custom spend categories (defaults seeded on first run)
- **Monthly budget** — set income and savings goal per month
- **Daily spending allowance** — tells you how much you can average spend per day for the rest of the month if you want to save a certain amount

### Savings calculator logic

```
Amount left to spend = Income − Total spent − Savings goal
Daily allowance = Amount left to spend ÷ Days remaining in month
```

## Project structure

```
Expense-APP/
├── backend/          # Node.js + Express + MongoDB
└── mobile/           # React Native (Expo) app
```

## Setup

### 1. MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a database user and get your connection string
3. Allow network access (add your IP or `0.0.0.0/0` for development)

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and set your MongoDB URI:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/expense-app?retryWrites=true&w=majority
PORT=5000
```

Start the server:

```bash
npm run dev
```

API runs at `http://localhost:5000`

### 3. Mobile app

```bash
cd mobile
npm install
npx expo install
```

Update `mobile/src/config.js` with your API URL:

- **Android emulator:** `http://10.0.2.2:5000/api`
- **iOS simulator:** `http://localhost:5000/api`
- **Physical device:** `http://<your-computer-ip>:5000/api`

Start Expo:

```bash
npm start
```

Scan the QR code with Expo Go (Android) or Camera (iOS).

## API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List categories (seeds defaults if empty) |
| POST | `/api/categories` | Create category |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Delete category |
| GET | `/api/expenses?year=&month=` | List expenses for a month |
| POST | `/api/expenses` | Add expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/summary/monthly?year=&month=` | Monthly summary + daily allowance |
| GET | `/api/summary/budget?year=&month=` | Get monthly budget |
| PUT | `/api/summary/budget` | Set income & savings goal |

## Tech stack

- **Backend:** Node.js, Express, Mongoose, MongoDB Atlas
- **Mobile:** React Native, Expo, React Navigation
