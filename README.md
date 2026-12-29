See [combined website and portal deployment](DEPLOY.md) for the current build, setup and deployment steps.

# SastaDarzi website

React/Vite storefront with an Express API and MySQL database. The shop supports product/category management, customer accounts and order history, cash-on-delivery orders, WhatsApp order confirmation, and an admin-managed blog.

## Database setup

Requirements: Node.js 20.19+ (or 22.12+) and access to the MySQL/MariaDB database used by the CRM portal.

The shop shares the CRM's existing `users` table for customer accounts. Shop data uses separate `shop_*` tables; the CRM's tailoring `orders` and its admin accounts are not modified or reused. Before setup, confirm the portal database has a `users` table with `id`, `name`, `email`, `phone`, `city`, `password_hash`, `created_at`, and `updated_at` columns. User IDs must accept UUID strings and the two timestamp columns must accept millisecond timestamps, as used by the portal.

1. Copy `.env.example` to `.env`. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` to the CRM's database connection values. Do not copy credentials from application source code or commit `.env`.
2. If connecting from a local machine to a cPanel database, enable/allowlist that machine's public IP in cPanel Remote MySQL. Use the DB hostname cPanel provides; `localhost` only works when the Node app runs on the same hosting server. The phpMyAdmin server label alone is not enough to determine remote connection settings.
3. Generate a private JWT secret with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   Set `JWT_SECRET`, `ADMIN_EMAIL`, and a private `ADMIN_PASSWORD` of at least 12 characters. The database user needs permission to create and use the `shop_*` tables, and `SELECT`/`INSERT` access to the existing CRM `users` table. `npm run db:setup` creates only namespaced shop tables and the separate shop admin; it does not create or alter CRM tables.
4. Install dependencies and initialize the shop tables/admin:
   ```powershell
   npm ci
   npm run db:setup
   ```
   To add four sample shop products, import `server/demo-products.sql` through phpMyAdmin's SQL tab after the shop tables exist. The inserts are safe to run again and won't overwrite products already present.

5. Start both the Vite website and API:

   ```powershell
   npm run dev:full
   ```

   Open `http://127.0.0.1:5173`. The Vite server proxies `/api` and `/uploads` to the Express API on port 3001. `npm run dev` starts only the frontend.

## Store management

- **Storefront:** `/shop`; product pages, cart, signed-in checkout, cash on delivery, and WhatsApp confirmation.
- **Customer accounts:** `/account`; register/sign in and view past orders.
- **Admin:** `/admin`; sign in using the initial admin account to create products, categories, and blog posts, upload product/article images, and update order statuses.
- Product and article images are stored under `server/uploads`. Back up this directory with the database.
- Orders reserve stock at checkout. Cancelling a pending or confirmed order restores stock. Delivery charges are confirmed with the customer before dispatch.

## Build and cPanel deployment

The Node.js-enabled cPanel account must support a Node version listed above. Basic static/PHP-only hosting cannot run this API.

1. Configure the app to use the same CRM MySQL database. Grant the database user permission to create/use the `shop_*` tables and `SELECT`/`INSERT` access to the CRM's existing `users` table. The shop does not need access to CRM admin or tailoring-order tables.
2. Configure the environment variables from `.env.example` in cPanel's Node.js application settings. Set the private JWT secret and separate shop admin credentials.
3. Install production dependencies, build the frontend, and initialize the shop tables:

   ```sh
   npm ci
   npm run build
   npm run db:setup
   ```

4. Configure the cPanel Node.js app to start `server/index.js` (or run `npm start`) with the project root as its working directory. Keep `server/uploads` writable and persistent across deployments, and use HTTPS so session cookies are secure.

The API and built frontend are served from one origin in production. No online payment gateway is configured; checkout is cash on delivery with optional WhatsApp confirmation.
