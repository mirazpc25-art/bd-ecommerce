# Digital Point — Current Architecture

Last reviewed: 2026-12-06

## Technology stack

- Frontend: React 18, JavaScript (ES modules), React Router, Tailwind CSS.
- Development and build: Vite.
- Source control and catalog storage: GitHub repository; product, service, category and default settings data are maintained as JSON files.
- Catalog administration: GitHub API calls are made through server-side Cloudflare Pages Functions. GitHub credentials must remain in Cloudflare environment secrets and must never be exposed to browser code.
- Hosting and deployment: Cloudflare Pages, connected to the GitHub repository.
- Backend/API: Cloudflare Pages Functions running on the Cloudflare Workers runtime. This project does not currently define a separate standalone Workers service.
- Order and operational data: Google Sheets, accessed through Google Apps Script from server-side Functions.
- Browser-side temporary data: Local Storage. The current shopping experience uses a combined product-and-service cart, with item types retained separately.
- Secrets/configuration: Cloudflare environment variables/secrets; Apps Script also checks the shared order API secret in Script Properties.

## Data responsibilities

- GitHub JSON: Product catalog, service catalog, categories and default website settings.
- Google Sheets: Orders, order items, customer records and supported operational records such as activity/inventory/expenses.
- Local Storage: Cart and other browser-local convenience state; it is not the authoritative order or stock database.
- Cloudflare Pages Functions: Validate requests, enforce access rules, verify current catalog prices/stock, calculate order totals and securely coordinate GitHub/Google integrations.
- Google Apps Script: Receives authorized server-side requests and reads/writes Google Sheets.

## Architecture rules

- Do not add Supabase, Firebase, MySQL, MongoDB or a separate traditional database server without an explicit architecture decision.
- Do not place GitHub tokens, Apps Script secrets, admin secrets or other private credentials in frontend code or public JSON.
- Treat Google Sheets as the lightweight data store for this project, not as a full relational database.
- Validate all customer-submitted data on the server. Never trust client-side prices, discounts, stock or delivery totals.
- Keep product and service line items distinguishable in mixed orders; product stock rules must not be applied to services.
- Cloudflare Pages Functions are the deployed backend layer; refer to Workers runtime as their execution environment, not as a second hosting platform.
- Re-deploy the Apps Script Web App when its script changes; Cloudflare deployment alone does not publish Apps Script changes.

## Current implementation notes

- React Router handles customer and admin routes.
- Route-level code splitting is configured in Vite/React.
- SEO metadata, sitemap endpoint, robots.txt and static asset cache/security headers are included in the repository.
- Image conversion to WebP/AVIF is not automatic; optimized image assets/URLs must be supplied.
- Local Storage is browser-specific and can be cleared; submitted orders are stored separately in Google Sheets.
