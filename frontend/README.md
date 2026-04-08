# AI Stock Prediction Frontend

This is a new React + Vite frontend scaffold for your AI stock market prediction project.

## What it does

- Provides a dashboard to select a stock ticker
- Calls backend endpoints at `/api/summary?ticker=...` and `/api/prediction?ticker=...`
- Displays prediction direction, confidence, latest price, and price history

## Start development

1. Open a terminal in `frontend`
2. Run `npm install`
3. Run `npm run dev`

## Backend contract

The frontend is built to consume these endpoints:

- `GET /api/summary?ticker=SYMBOL`
  - returns `ticker`, `lastClose`, `changePercent`, `signal`, and `priceHistory`
- `GET /api/prediction?ticker=SYMBOL`
  - returns `direction`, `confidence`, `model`, `targetDate`, `precision`, `recall`, and `backtestRoi`

If your backend uses different routes, update `frontend/src/api.ts` accordingly.
