# SalesTrack Pro

**Smart Sales & Inventory Manager** — A modern React + Tailwind CSS retail management and storefront application with Indian Rupee (`₹`) formatting, role-based access control, inventory forecasting, GST invoice PDF downloads, and multi-language support.

## Features

- **Role-Based Access Control**:
  - **Owner**: Full access to Dashboard, Products (Add/Edit/Delete), Customers, Orders, Inventory, Sales Reports, Shop, Discounts & Coupons, and Phase C Roadmap.
  - **Manager**: Access to Dashboard, Products (Add/Edit), Customers, Orders, Inventory, Sales Reports, and Shop.
  - **Cashier**: Access to Shop & Checkout, Orders, and Notifications.
- **Indian Rupee (`₹`) & Number Grouping**: All prices, revenue, profits, and charts formatted using `en-IN` grouping (`₹15,999`, `₹1,05,993`).
- **Product Management & Image Upload**: Add/edit products with cost price, selling price, stock, and base64 image upload (`localStorage`-persisted) with instant preview.
- **Inventory & Stock Movement Log**: `+10` / `-5` Quick Adjust with validation, 7-day moving-average stock forecast (`Stock will last ~X days`), and an **Inventory History** audit tab.
- **Sales Reports & Profit Analytics**: Filter by `From` / `To` dates, view Total Revenue, Total Profit, and Profit Margin (%), and download real **CSV** and **PDF** reports.
- **Orders & GST Invoice PDF**: Colored status badges, 4-step order tracking timeline (`Placed`, `Packed`, `Shipped`, `Delivered`), and one-click **Download Invoice** PDF (`INV-ORD-...`).
- **Shop & Rule-Based Similar Products**: Click any product in the storefront to view similar products (same category or similar price range), plus a Cart drawer with coupon codes and 18% GST calculation.
- **Global Search (`Ctrl+K`)**: Instant search across products, orders, and customers.
- **Language Switcher & Dark Mode**: Dynamic switching between **English** and **தமிழ் (Tamil)**, plus Light/Dark mode toggle.

## Project Structure

```text
src/
├── components/   # AuthScreen, BarChart, CartDrawer, GlobalSearchModal, LanguageDropdown, Modals, Sidebar
├── data/         # seedData.js, translations.js
├── hooks/        # useLocalStorage.js
├── pages/        # DashboardPage, ProductsPage, CustomersPage, OrdersPage, InventoryPage, ReportsPage, ShopPage, SecondaryPages
├── utils/        # currency.js, forecast.js, invoicePdf.js, pdfExport.js
├── App.jsx
├── index.css
└── main.jsx
```

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Demo Accounts

- **Admin**: `admin@salestrack.pro` / `admin123`
- **Customer**: `customer@salestrack.pro` / `cust123`

## Deploying on Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Or deploy via CLI:
   ```bash
   npx vercel --prod
   ```
