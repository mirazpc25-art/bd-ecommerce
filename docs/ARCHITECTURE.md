# Architecture decisions

- Frontend: React + Vite + Tailwind CSS.
- Hosting: Cloudflare Pages.
- Source and catalog content: GitHub repository JSON.
- Orders and live stock: Google Sheets via a secure server-side integration.
- No traditional database.
- Product cart and service cart will be independent.
- Guest checkout and Google sign-in are planned.
- Cash on Delivery is the initial payment method.
- Cloudflare Functions will act as the secure API gateway.
