# Digital Point Admin Dashboard Setup

The admin page is available at `/admin`. It uses a signed, HttpOnly session cookie and reads/updates orders through Cloudflare Pages Functions. The browser never receives the Google Apps Script secret.

## 1. Update Google Apps Script

1. Open the Google Sheet used for orders.
2. Open **Extensions → Apps Script**.
3. Replace the complete editor content with the latest `docs/GOOGLE_SHEETS_SETUP.gs` file from this repository.
4. Save.
5. Confirm **Project Settings → Script Properties** contains `ORDER_API_SECRET` with the same value already stored in Cloudflare.
6. Open **Deploy → Manage deployments**.
7. Edit the existing Web App deployment, choose **New version**, and Deploy.
8. Keep **Execute as: Me** and **Who has access: Anyone**. Requests are authenticated by the secret checked in the script.

The existing `Orders` sheet uses 16 columns and the `Order Items` sheet uses 6 columns. Do not delete existing order data or rename these sheets.

## 2. Add Cloudflare secrets

Cloudflare Dashboard → Workers & Pages → your Pages project → Settings → Variables and Secrets. Add these as **Secrets** (not plain-text frontend variables):

- `ADMIN_PASSWORD`: choose a strong, private password for the dashboard.
- `ADMIN_SESSION_SECRET`: a long random secret, at least 32 random bytes.
- Keep the existing `GOOGLE_APPS_SCRIPT_URL` and `ORDER_API_SECRET` secrets unchanged.

For Windows PowerShell, generate a random session secret with:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Copy the generated value directly into the Cloudflare `ADMIN_SESSION_SECRET` secret. Do not paste secrets into chat, GitHub files, or screenshots.

## 3. Deploy and sign in

1. Save the Cloudflare secrets and trigger a new deployment (or wait for the GitHub-triggered deployment).
2. Open `https://digital-point-shop.pages.dev/admin`.
3. Sign in with your `ADMIN_PASSWORD`.

The session expires after 8 hours. Use Logout when finished.

## 2.1 Delivery charge settings

The admin dashboard now includes **Settings** in the left navigation. It stores the two delivery amounts in Google Apps Script Script Properties, not in the public website files.

After updating `docs/GOOGLE_SHEETS_SETUP.gs` and deploying a **New version** of the Apps Script Web App:

1. Open `/admin` and sign in.
2. Select **Settings** in the left menu.
3. Enter the delivery fee for Inside Dhaka and Outside Dhaka (BDT).
4. Click **Save Settings**.

The checkout page reads the latest saved amounts automatically. The order API independently reads the same settings and calculates the delivery fee and total on the server, so the amount shown to the customer cannot be changed by editing the browser request. The Orders sheet records the delivery fee and total.

No new Cloudflare secrets are required. Keep the existing `GOOGLE_APPS_SCRIPT_URL` and `ORDER_API_SECRET` secrets unchanged.

## Admin sections and additional setup

The Admin sidebar now has separate pages for Overview, Orders, Products, Services, Categories, Inventory, Customers, Reports, and Settings.

### GitHub catalog access

Product, Service, and Category records are stored in the repository JSON files. To let the secure Cloudflare Function update those files:

1. Create a GitHub Fine-grained Personal Access Token for **only** `mirazpc25-art/bd-ecommerce`.
2. Grant **Contents: Read and write** permission. No organization-wide access is needed.
3. In Cloudflare Dashboard → Workers & Pages → your Pages project → Settings → Variables and Secrets, add `GITHUB_TOKEN` as a **Secret**.
4. Trigger a new Cloudflare deployment so the Pages Function receives the secret.

Never put this token in React code, GitHub files, screenshots, or chat. Saving a catalog item creates a GitHub commit and triggers a Cloudflare build/deployment; the customer-facing catalog updates after deployment completes.

### Customer list

The Customers page lists registered customer accounts from the Google Sheets `Customers` sheet. To activate it, replace Apps Script with the latest `docs/GOOGLE_SHEETS_SETUP.gs`, Save, then Deploy → Manage deployments → Edit → New version → Deploy. Existing `ORDER_API_SECRET` Script Property remains unchanged.

### Inventory and reports

Inventory reads product stock from the GitHub product catalog and saves manual stock changes there. Low stock is shown as 1–5 units and zero stock is shown as Out of Stock. Manual changes are recorded in the Google Sheets `Inventory Log` tab. For product orders, stock is deducted when the order moves from Pending/Cancelled to Confirmed, Processing, Shipped, or Delivered; it is restored when a stock-applied order moves to Pending or Cancelled. Repeating the same status does not apply another movement. Service orders do not change product stock. Stock updates require the existing Cloudflare `GITHUB_TOKEN` Secret and the updated Apps Script actions `logInventoryMovement` and `listInventoryMovements`.

Reports summarize order revenue by selected period and support CSV export. Revenue is not profit; profit is intentionally not displayed until purchase cost and operating expenses can be reliably reconciled. Customer list currently contains registered accounts, not guest checkout records.

## Customer Account System

Customer registration, login, profile, and order history use the existing Google Apps Script + Google Sheets connection. No Supabase or paid database is required.

After updating the repository, update the Apps Script code:
1. Open the Google Sheet connected to Digital Point.
2. Select Extensions → Apps Script.
3. Replace the old script with the complete current `docs/GOOGLE_SHEETS_SETUP.gs` file from GitHub and Save.
4. Open Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
5. Keep the existing `ORDER_API_SECRET` Script Property and Cloudflare secrets unchanged.

The script creates a `Customers` sheet automatically when the first customer registers. It adds a `Customer ID` column to the `Orders` sheet and links new orders placed by logged-in customers. Passwords are stored as PBKDF2 hashes with per-customer random salts, never as plain text.

Customers can open `/account` to register, log in, update their profile, change their password after confirming the current password, and view their own orders. Guest checkout remains available. Password reset by phone/email OTP is not enabled because no free verified OTP/email delivery service is connected.


## Admin Activity Log
The Admin Dashboard now includes `/admin/activity`. It records catalog changes, delivery-setting updates, and order-status changes in a Google Sheets tab named `Activity Log`. The tab is created automatically when the first activity is recorded.

After updating `docs/GOOGLE_SHEETS_SETUP.gs`, save the full script and deploy it as a new version:
1. Open the linked Google Sheet → Extensions → Apps Script.
2. Replace the script with the latest repository file and Save.
3. Deploy → Manage deployments → Edit → New version → Deploy.
4. Keep the existing Cloudflare `GOOGLE_APPS_SCRIPT_URL` and `ORDER_API_SECRET` values unchanged.


## Inventory Stock Log and order-based stock movement

The Inventory page shows the latest 500 stock movements. The `Inventory Log` Google Sheets tab is created automatically on the first manual or order-based stock movement. Before using this feature, replace the Apps Script code with the latest `docs/GOOGLE_SHEETS_SETUP.gs`, save it, and deploy a **New version**. Keep `ORDER_API_SECRET` unchanged. The Cloudflare Pages project must also have the `GITHUB_TOKEN` Secret with Contents: Read and write access to this repository. Product stock is updated in `src/data/products.json` through the authenticated Cloudflare Function; do not edit the stock count independently in Sheets.
