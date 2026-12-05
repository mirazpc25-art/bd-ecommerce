# BD E-commerce Store Starter

React + Vite + Tailwind CSS starter for a Bangla/English Bangladesh e-commerce website.

## Run locally
1. Install Node.js (LTS).
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local URL shown in the terminal.

## Build
Run `npm run build`. The production files are created in `dist/`.

## Important architecture notes
- Product and service catalogs are JSON files in `src/data/`.
- This starter has no traditional database.
- Do not put GitHub tokens, Google secrets, or private keys in frontend code.
- Order submission, inventory updates, GitHub publishing, and owner-only admin APIs will be added through secure Cloudflare Functions in later phases.
- Orders will be stored in Google Sheets through a server-side integration.
- Product and service carts will be implemented separately.

## First setup
Edit `src/data/settings.json` to set the shop name, contact details, and branding.
