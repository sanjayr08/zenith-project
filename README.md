# Zenith Pharmacy Inventory System (Backend)

## Overview
A production-grade, AI-driven pharmacy inventory management system backend.
Features strictly FEFO (First-Expiry-First-Out) logic, real-time inventory tracking, and AI-powered analytics for expiry risk and reordering.

## Tech Stack
- Node.js & Express
- MongoDB & Mongoose
- JWT Authentication

## Key Features
- **Strict FEFO Engine**: Automatically deducts from the earliest expiring batch.
- **Transactional Integrity**: Uses MongoDB sessions to ensure audit logs and inventory updates are atomic.
- **AI Analytics**:
  - **Sales Velocity**: Tracks rolling 7/30 day averages.
  - **Expiry Risk**: Identifies stock that will expire before it can be sold.
  - **Reorder Recommendations**: Smart replenishment based on lead time and velocity.

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Setup Environment Variables in `.env` (optional, defaults provided for dev):
   ```
   MONGO_URI=mongodb://localhost:27017/zenith_inventory
   JWT_SECRET=your_secret_key
   ```
3. Seed Data:
   ```bash
   node src/seed.js
   ```
4. Start Server:
   ```bash
   npm start
   ```

## API Endpoints (Prefix: /api/v1)

### Auth
- `POST /users/register`
- `POST /users/login`

### Inventory
- `GET /inventory/status`
- `GET /inventory/movements`

### Purchasing
- `POST /purchase` (Ingest new batches)

### Sales
- `POST /sales` (Process sale with FEFO)

### Analytics
- `GET /analytics/expiry-risk`
- `GET /analytics/reorder`
- `GET /analytics/velocity`
