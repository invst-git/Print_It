# Print_It

A two-part project consisting of a React frontend (`frontend/`) and a Node.js + Express backend (`print-service-app/`). This README documents how the backend works with a critical focus on database interactions and request flow, and concludes with concrete run instructions.

## Overview

- Backend: Express 5 application listening on port 5000 (`print-service-app/index.js`).
- Database: PostgreSQL via `pg` connection pool (`print-service-app/config/db.js`).
- Auth: JWT-based, bearer tokens in `Authorization` header.
- File uploads: `multer` to local `print-service-app/uploads/` (served at `/uploads`).
- Payments: Razorpay integration (optional, enabled only when keys are provided).
- Email + invoices: Generates a PDF invoice with `pdf-lib` and sends via Nodemailer using an Ethereal test account for previewing.

Directory highlights:
- `print-service-app/index.js` – Express app entry, routes, static serving for uploads.
- `print-service-app/config/db.js` – PostgreSQL connection pool using environment variables.
- `print-service-app/config/razorpay.js` – Razorpay client from environment variables.
- `print-service-app/middleware/` – JWT auth, vendor and admin guards, and multer upload config.
- `print-service-app/controllers/` – Request handlers for users, vendors, orders, payments, admin.
- `print-service-app/routes/` – Route registrations mapping to controllers.
- `print-service-app/services/` – Email sending and invoice PDF generation.


## Database

The backend uses PostgreSQL through a connection pool. Configuration is read from environment variables in `print-service-app/config/db.js`:
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_DATABASE`

Tables referenced by the codebase (column names shown are the ones actually used by queries):

- Users
  - `user_id`, `email`, `password_hash`, `is_vendor`, `is_admin`, `created_at`

- Vendors
  - `vendor_id`, `user_id`, `business_name`, `contact_name`, `contact_email`, `contact_phone`, `address`,
    `id_proof_path_1`, `id_proof_path_2`, `status`
  - `status` values used in code: `pending_approval`, `active`, `rejected`.

- Orders
  - `order_id`, `user_id`, `vendor_id`, `order_status`, `print_requirements`, `total_price`, `created_at`
  - `print_requirements` is stored as a JSON object by the controllers (must be accepted by the DB column type).

- Files
  - `order_id`, `file_name`, `file_path`, `mime_type`

- OrderCodes
  - `order_id`, `verification_code`, `expiry_time`

Note: This repository does not include migration files. These tables and columns must exist in the target database for the API to function.


## Backend Architecture

### Entry Point
`print-service-app/index.js`:
- Sets up `express.json()`.
- Mounts routers under `/api/users`, `/api/vendors`, `/api/orders`, `/api/payments`, `/api/admin`.
- Serves `uploads/` at `/uploads`.
- Starts on port 5000 unless `NODE_ENV === 'test'`.
- There is a duplicate `app.use('/api/orders', ...)` registration; it’s redundant but harmless.

### Authentication and Authorization
- `middleware/authMiddleware.js` – `protect` reads JWT from `Authorization: Bearer <token>`, verifies with `JWT_SECRET`, and loads `user_id`, `email`, `is_admin` from `Users` into `req.user`.
- `middleware/vendorMiddleware.js` – `protectVendor` ensures the current user has an `active` vendor record and attaches `vendor_id` to `req.user`.
- `middleware/adminMiddleware.js` – `protectAdmin` ensures `req.user.is_admin` is truthy.

### File Uploads
- `middleware/uploadMiddleware.js` – `multer.diskStorage` targeting `./uploads/` with 10 MB limit.
- Accepts `jpeg|jpg|png|gif|pdf|doc|docx` based on MIME and extension checks.
- Vendor registration expects exactly two files in `idProofs[]`.

### Email + Invoices
- `services/invoiceService.js` – Builds a simple invoice PDF using `pdf-lib` and `fontkit` with `NotoSans-Regular.ttf`. Amount text is written directly from `total_price`.
- `services/emailService.js` – Creates a Nodemailer Ethereal test account at runtime; logs a preview URL for each email. No real email is sent.

### Payments
- `config/razorpay.js` – Creates a Razorpay client from `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
- Payment functionality is implemented in two places:
  - `controllers/paymentController.js` with routes under `/api/payments`.
  - `controllers/orderController.js` also exposes payment endpoints under `/api/orders`.

These two paths are very similar but not identical in their expectations of `order_status` before payment creation. See “Critical Observations”.


## Request Flow and Controllers

### Users (`controllers/userController.js`)
- POST `/api/users/register`
  - Validates `email`, `password`.
  - Rejects duplicate emails.
  - Stores `password_hash` using `bcryptjs`.
- POST `/api/users/login`
  - Verifies credentials, returns JWT signed with payload `{ id: user.user_id }`.
- GET `/api/users/profile` (auth)
  - Returns `{ user_id, email, is_admin }` from `req.user`.
- GET `/api/users/is-vendor` (auth)
  - Checks `Vendors` by `user_id`; returns `{ isVendor: true, vendorDetails }` or `{ isVendor: false }`.

### Vendors (`controllers/vendorController.js`)
- GET `/api/vendors`
  - Lists vendors where `status = 'active'`.
- POST `/api/vendors/register`
  - Expects exactly 2 uploaded files in `idProofs`.
  - Creates a `Users` record with `is_vendor = TRUE` and a corresponding `Vendors` record with `status = 'pending_approval'` and proof paths.
- GET `/api/vendors/orders` (auth + vendor)
  - Lists orders for current `vendor_id`.
- POST `/api/vendors/orders/verify-pickup` (auth + vendor)
  - Confirms the pickup code for a vendor’s order; updates `order_status` to `completed`.

### Admin (`controllers/adminController.js`)
- GET `/api/admin/pending-vendors` (auth + admin)
  - Lists `Vendors` where `status = 'pending_approval'`.
- PUT `/api/admin/vendors/:vendorId/approve` (auth + admin)
  - Sets vendor `status = 'active'` and sends an approval email.
- PUT `/api/admin/vendors/:vendorId/reject` (auth + admin)
  - Sets vendor `status = 'rejected'` and sends a rejection email.

### Orders (`controllers/orderController.js`)
- GET `/api/orders` (auth)
  - Lists orders by `user_id`.
- POST `/api/orders` (auth)
  - Validates `print_requirements` (expects keys: `copies`, `print_type`, `color_option`, `page_range`).
  - Server-calculates `total_price` and rejects mismatches with the client-sent `total_price`.
  - Inserts order with `order_status = 'pending_acceptance'`.
- GET `/api/orders/:id` (auth)
  - Returns order owned by the caller, includes `pickup_code` if status is `awaiting_pickup`.
- POST `/api/orders/:id/upload` (auth)
  - Accepts one uploaded file (`document`) and inserts record into `Files`.
- PUT `/api/orders/:id/status` (auth)
  - For vendors only; the handler ensures the caller is a vendor associated with the order before updating `order_status`.

Payment endpoints exposed from the Orders controller:
- POST `/api/orders/:orderId/create-payment-order` (auth)
  - Requires `order_status = 'awaiting_payment'` and returns a Razorpay order.
- POST `/api/orders/verify-payment` (auth)
  - Validates signature, sets `order_status = 'awaiting_pickup'`, inserts `OrderCodes` record with `expiry_time`, generates invoice, and emails the buyer and vendor.

### Payments (`controllers/paymentController.js`)
- POST `/api/payments/order` (auth)
  - Requires `order_status = 'in_progress'` and returns a Razorpay order.
- POST `/api/payments/verify` (auth)
  - Validates signature, sets `order_status = 'awaiting_pickup'`, inserts `OrderCodes` with `expiry_time`, generates invoice, and emails the buyer and vendor.


## Critical Observations

- Duplicate payment paths: Payments are implemented both under `/api/payments` and `/api/orders`. They are similar but not identical:
  - One expects `order_status = 'awaiting_payment'` while the other expects `order_status = 'in_progress'` before payment creation.
  - Consider consolidating to a single flow to avoid divergence.

- Order status conventions: The code references these values in different places: `pending_acceptance`, `in_progress`, `awaiting_payment`, `awaiting_pickup`, `completed`. Ensure your database and business logic consistently use a single lifecycle.

- Route registration duplication: `index.js` mounts `/api/orders` twice. Harmless, but should be cleaned up.

- Email transport: `emailService` always uses a Nodemailer Ethereal test account created at runtime. It logs a preview URL to the console; no real emails are sent.

- Invoices: The invoice uses a custom font and writes `total_price` as-is. Currency symbol/formatting is not enforced.

- Security: `PUT /api/orders/:id/status` is guarded by `protect` and then checks vendor association in the controller. Allowable status values are not validated; consider whitelisting.


## Environment Variables

Create `print-service-app/.env` with the following keys:

- Database
  - `DB_HOST=`
  - `DB_PORT=`
  - `DB_USER=`
  - `DB_PASSWORD=`
  - `DB_DATABASE=`

- Authentication
  - `JWT_SECRET=`

- Payments (optional; required to enable payment endpoints)
  - `RAZORPAY_KEY_ID=`
  - `RAZORPAY_KEY_SECRET=`


## Running Locally

Prerequisites:
- PostgreSQL accessible with the credentials in `.env`.
- Node.js with npm for installing dependencies.

1) Backend
- `cd print-service-app`
- Create `.env` as described above.
- Ensure the PostgreSQL database contains the required tables and columns listed in the Database section (migrations are not included in this repo).
- Create the `uploads` folder if it doesn’t exist: `mkdir uploads`.
- Install dependencies: `npm install`.
- Start the API: `npm start`.
- The server listens on `http://localhost:5000`.

2) Frontend (optional)
- `cd frontend`
- `npm install`
- `npm start`
- Opens `http://localhost:3000`.

3) Tests (backend)
- `cd print-service-app`
- `npm test`
- Tests require a reachable PostgreSQL database. The test suite truncates the `Users` table; use a throwaway database.


## API Summary

- Users
  - `POST /api/users/register`
  - `POST /api/users/login`
  - `GET /api/users/profile` (auth)
  - `GET /api/users/is-vendor` (auth)

- Vendors
  - `GET /api/vendors`
  - `POST /api/vendors/register` (multipart: `idProofs[]` x2)
  - `GET /api/vendors/orders` (auth + vendor)
  - `POST /api/vendors/orders/verify-pickup` (auth + vendor)

- Orders
  - `GET /api/orders` (auth)
  - `POST /api/orders` (auth)
  - `GET /api/orders/:id` (auth)
  - `POST /api/orders/:id/upload` (auth, file `document`)
  - `PUT /api/orders/:id/status` (auth; vendor-only by logic)
  - `POST /api/orders/:orderId/create-payment-order` (auth)
  - `POST /api/orders/verify-payment` (auth)

- Payments
  - `POST /api/payments/order` (auth)
  - `POST /api/payments/verify` (auth)
