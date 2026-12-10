# ProfitMate Nigeria

**Know Your Costs. Calculate Your Profit.**

A mobile-first profit calculator built for Nigerian businesses. Enter your costs and selling price to see revenue, total expenses, net profit or loss, profit margin and profit per item in Naira — then save calculations privately in your browser.

## Features

- Live profit and loss calculations with safe handling of zero and invalid inputs
- Nigerian Naira formatting using `en-NG`
- Save calculations to LocalStorage with duplicate-save protection
- Searchable saved-calculation history with detail view
- Delete individual calculations and clear all history after confirmation
- Responsive navigation with a mobile menu
- Accessible labels, error messages, modals and notifications
- No accounts, no payments, no server-side storage

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm run start
```

## Deployment

The site is deployed to GitHub Pages at [sabeer-dev.github.io/profitmate-nigeria](https://sabeer-dev.github.io/profitmate-nigeria/). Pushes to `main` trigger `.github/workflows/deploy.yml`, which builds a static export with `GITHUB_PAGES=true` (sets the repository `basePath` and `output: "export"`) and publishes the `out` folder.

To reproduce the Pages build locally:

```bash
# PowerShell
$env:GITHUB_PAGES="true"; npm run build
# macOS / Linux
GITHUB_PAGES=true npm run build
```

## Tech stack

- Next.js (App Router)
- React
- Plain CSS (`app/globals.css`)
- Browser LocalStorage

## Calculation formulas

- Total Revenue = Selling Price × Quantity
- Total Product Cost = Buying Price × Quantity
- Total Expenses = Total Product Cost + Additional Expenses
- Net Profit = Total Revenue − Total Expenses
- Profit Margin = (Net Profit ÷ Total Revenue) × 100
- Profit per Item = Net Profit ÷ Quantity

When total revenue or quantity is zero, the related ratio is safely displayed as zero / not applicable instead of producing `NaN` or `Infinity`.

## Data & privacy

Saved calculations are stored under the `profitmate:ng:calculations:v1` LocalStorage key in the user's browser. They are never sent to a server. Clearing browser site data will also clear saved calculations.
