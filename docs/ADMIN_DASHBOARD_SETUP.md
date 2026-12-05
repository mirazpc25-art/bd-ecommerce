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

## What this version manages

- Overview counts and order totals
- Search by Order ID, customer name, phone, and area
- Filter by order status
- View customer, address, item, and payment details
- Update order status: Pending, Confirmed, Processing, Shipped, Delivered, Cancelled

Product/service catalog editing and customer account management are not included in this first admin release.
