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

## Screenshots

### Login
<img width="2940" height="1668" alt="image" src="https://github.com/user-attachments/assets/da0b9db6-7168-450c-bc2b-f38809af4ae1" />

### Dashboard
<img width="1470" height="834" alt="Screenshot 2026-12-21 at 18 47 24" src="https://github.com/user-attachments/assets/94b1c93c-98f8-4834-8ee4-30710c3cc189" />

### Sales statistics
<img width="1470" height="834" alt="Screenshot 2026-12-21 at 18 48 04" src="https://github.com/user-attachments/assets/a773e6c3-a8b3-44b4-a1e1-4314b12d8b19" />

### Customers
<img width="1470" height="834" alt="Screenshot 2026-12-21 at 18 48 28" src="https://github.com/user-attachments/assets/4e0828d7-49e1-4fde-a617-89555d63ca0f" />

### Sales report (PDF)
<img width="1470" height="834" alt="Screenshot 2026-12-21 at 18 50 47" src="https://github.com/user-attachments/assets/bbd09e32-181c-457e-af4e-6cf46cd93ce8" />

## Tech stack

- React 19 + Vite (with React Compiler)
- React Router
- CSS Modules
- React Icons

## Getting started

Create a `.env` file in the project root:

```env
## API url
VITE_API_URL=http://localhost:3000
```

Then run:

```bash
npm install
npm run dev
```
