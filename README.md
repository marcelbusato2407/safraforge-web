<img width="682" height="178" alt="SafraForge Banner" src="https://github.com/user-attachments/assets/e3aeccac-b0ea-43b7-9e85-6b7e3d0da651" />
<br></br>

![Last commit](https://img.shields.io/github/last-commit/marcelbusato2407/safraforge-web)

**SafraForge** is a web ERP built for farmers to manage sales, deliveries, payments and inventory. This repository contains the frontend; the API lives in [safraforge-api](LINK).

## Key features

- Dashboard with key metrics and quick actions
- Sales: drafts, confirmation, PDF contracts and statistics
- Deliveries: scheduling, dispatch and completion with returns
- Payments: installments and payment recording
- Customers, products and inventory with stock movements
- PDF reports with filters, custom columns and grouping
- User management with module-based access control

## Tech stack

- React 19 + Vite (with React Compiler)
- React Router
- CSS Modules
- React Icons

## Getting started

Create a `.env` file in the project root:

```env
VITE_API_URL=http://localhost:3000
```

Then run:

```bash
npm install
npm run dev
```
