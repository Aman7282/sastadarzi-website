# Sasta Darzi deployment

Use Node 22 or 24 and MySQL or MariaDB. The website and portal share one Express process and the users table. Website orders stay in shop_orders. Tailoring orders stay in orders. The portal copy in this repository is the integrated application. The original sibling project is unchanged.

## Namecheap production

The Node 22 Passenger application is sd-node-291226. Its startup file is staging.cjs. Despite the staging name this is serving production. Keep APP_MOUNT=/sd-stage-291226 and the application private .env outside the document roots. The routing files in deployment correspond to public_html and customer.sastadarzi.com. The customer domain redirects to /app while retaining uploaded design images. Password reset uses SENDMAIL_PATH=/usr/sbin/sendmail on this host. Verify delivery before relying on it.

The private file backup is migration_backup/pre-node-291226-2341.tar.gz. The completed SQL backup is migration_backup/sd291226/approved.sql. Original rewrite files are site-rules and portal-rules in that same SQL backup folder. Restoring those two rules reactivates the previous frontends. Verify the old backend configuration before rollback. Do not overwrite new customer records with the snapshot.

Portal accounts use admins and users. Shop administrators remain separate in shop_admins. Run npm run db:setup with private bootstrap settings only when provisioning an authorized shop administrator. Never distribute the runtime .env or old site archives.

## Build from source

Run npm ci, npm ci --prefix portal, then npm run build. The runtime archive already contains dist and dist/app. Install runtime packages only in the archive with npm ci --omit=dev. Run from its root.

## Before switching traffic

1. Back up production MySQL, existing uploads and the previous application. Restore to staging first. Compare portal/server/base.sql and schema.sql with the existing tables, including IDs, timestamps, password hashes, design data and customer links. The scripts only create missing tables. They cannot reconcile incompatible columns or import old designs, PHP uploads or admin accounts. Map these before cutover.
2. Configure the hosting Node application outside the public document root. Send both / and /app including their API paths to server/index.js through the same HTTPS origin. Keep server/uploads persistent. Do not route API requests through the legacy Apache index.html rewrite.
3. Set private environment variables from .env.example through the host. Use the database host confirmed by the provider. The database name indicated in cPanel is sastazsu_sastadarzi_db. Rotate exposed credentials before use. Generate a random JWT_SECRET of at least 32 bytes. Use unique admin credentials. For external SMTP use an authenticated smtps:// URL for SMTP_URL and a verified MAIL_FROM. PUBLIC_ORIGIN must be the HTTPS website origin.
4. Test npm run db:all against the staging copy with an account allowed to create tables. This also creates missing shop and portal administrators. Remove bootstrap passwords from the runtime environment. Run npm start with NODE_ENV=production. Check /api/health, /app/api?action=test, /app/login, /app/user/login, registration, password reset, existing logins, measurements, images, order histories and checkout. Verify public design visibility and any moderation requirements before opening uploads.
5. After staging checks pass, apply the reviewed migration on production and switch traffic. Keep the previous release available for rollback and reconcile writes before restoring any backup.

## Local tests

Use a disposable local database named sd_local and set DB_HOST to 127.0.0.1. Configure the port, credentials, admin settings and JWT_SECRET in the environment, run npm run db:all and npm run build, then run node --test server/integration.test.js with NODE_ENV=test. The test creates synthetic accounts and records.

## Registration controls

Both signup forms use the shared component in shared/SignupCaptcha.jsx and fetch /app/signup-captcha. Install dependencies from the root lockfile and create signup_challenges from server/schema.sql before restarting the server. Apply the schema with an account that can create tables. No third-party CAPTCHA keys or email sending are required.

Each challenge permits one attempt within five minutes. The website and portal share a signup limit of ten requests per IP in fifteen minutes per Node process. The CAPTCHA limits automated registrations but does not prove identity or inbox ownership. Existing users remain unchanged. Keep rate limiting and proxy settings aligned with the hosting configuration.

## Website CMS

The website server needs shared/content.js, dist, server and portal/server. Run ensureCms from server/cmsSchema.js with a database account allowed to create tables and add columns before restarting an existing deployment. New installations invoke it during npm run db:setup. Keep the login cookie private. Administrators must sign in again after upgrading to the eight-hour session model.

Use /admin to manage products, articles and customer requests. The Requests tab includes new contact, shop visit and pickup submissions. Opening a request reveals contact details, status and private notes. Activity lists the latest 150 recorded events including CMS login attempts, changes, requests access and explicit sign-outs. The database stores older entries until an operator removes them. Protect backups of these records and set a retention schedule appropriate for the business.

Product editing includes a selectable website-image/upload gallery (first image is the cover), manual product FAQs, and Customise, Ready to wear (RTW), and Ready to ship (RTS) options. Product pages show one main image with selectable thumbnails, option labels and any saved FAQs.

SEO fields default to visible page content. Use canonical overrides only for duplicate content. Published article and active product metadata are inserted by Express and updated during React navigation. A noindex flag excludes an entry from the generated sitemap. Schema fields describe the item and do not guarantee search placement. For a disposable local database use node --test server/cms.test.js server/integration.test.js with the same environment described above.

Checkout runs at /cart and /checkout. Apply ensureCms before release to extend the COD-only payment_method enum. Both payment methods start unpaid. Confirm the total and bank details manually on WhatsApp and verify receipt before marking an order paid. No online bank payment is captured.
