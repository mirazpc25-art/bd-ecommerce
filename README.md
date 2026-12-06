# Digital Point — E-commerce Website

Bangla/English ecommerce website for Digital Point, built with React, Vite and Tailwind CSS.

## Technology

- React 18 + React Router
- JavaScript (ES modules)
- Vite
- Tailwind CSS
- GitHub repository and GitHub API for source/catalog management
- Cloudflare Pages for hosting and deployment
- Cloudflare Pages Functions (Cloudflare Workers runtime) for backend APIs
- Google Apps Script + Google Sheets for order and operational data
- Browser Local Storage for combined cart and browser-local state

## Run locally

1. Install Node.js (LTS).
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local URL shown in the terminal.

## Build

Run `npm run build`. The production files are created in `dist/`.

## Architecture and security

- Product, service, category and default settings data are stored as JSON in the GitHub repository.
- Catalog changes from the admin panel are handled through server-side Cloudflare Functions and the GitHub API.
- Orders and supported operational records are stored in Google Sheets through Google Apps Script.
- The customer cart is a combined product-and-service cart stored in browser Local Storage.
- Cloudflare Pages Functions provide the backend API and run on the Cloudflare Workers runtime. There is no separate standalone Workers service in this repository.
- This project does not use a traditional database server.
- Never put GitHub tokens, Apps Script secrets, admin secrets or private keys in frontend code, public JSON or committed environment files.
- Configure required secrets as Cloudflare environment variables. Configure the matching order API secret in Apps Script Script Properties.
- Changes to the Apps Script file require a new Apps Script Web App deployment/version; a Cloudflare Pages deployment does not update Apps Script.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the current data responsibilities and architecture rules.
