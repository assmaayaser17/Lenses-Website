# Lenses Shama — E-commerce (Next.js full-stack)

Storefront + admin panel for the Lenses Shama colored-lens brand, built from the Stitch design.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind 3 · TypeScript · SQLite (better-sqlite3) · zod · jose/bcrypt auth.

## Run locally
```bash
npm install
cp .env.example .env.local     # set ADMIN_PASSWORD (and AUTH_SECRET)
npm run db:seed                # creates data/shama.db with the real Urban Layer catalog + admin (add --demo for the design's sample products)
npm run dev                    # http://localhost:3000
```
- Storefront: `/` · Admin: `/admin` (login with `ADMIN_EMAIL` / `ADMIN_PASSWORD`; if you left the password empty the seed prints a random one).
- Change an admin password: `npm run admin:password -- you@example.com "new password"`.
- Start over from the seed: `npm run db:reset` (wipes the DB, including orders).

## Production
```bash
npm run build && npm start
```
Set `AUTH_SECRET`. SQLite and uploaded images live in `data/`, so host on a VPS / container with a **persistent volume** (not Vercel/serverless), or swap `lib/db.ts` for Postgres.

## How it works
- Cart is stored in the browser; the server re-prices every item and checks stock when the order is placed (`/api/orders`). Free shipping ≥ 1200 EGP, otherwise 75 EGP (`lib/config.ts`).
- A shade is sellable when `available` and stock > 0. Draft products are hidden from the storefront. Stock is decremented on order and restored if the order is cancelled.
- Admin: Overview, Products (add/edit/delete, images upload), Shade assignment per product (SKU, stock, availability), Collections, Lens Shades, Orders (+ status).

## Adding a brand
Add its photos to `public/images/lenses/<brand>/` and a block like `realProducts` in `scripts/seed.ts` (or simply use Admin → Products / Lens Shades). A *product* is a lens type (e.g. Breeze); its *shades* are the colors. Brands appear automatically under **Brands** in the menu (`/brands`, `/brand/<slug>`).

## Notes
- **Lens/eye photos** from the design are hot-linked from the Stitch image host (see `lib/images.ts`). Replace them by uploading your own photos in the admin (products, shades, collections).
- Spec fields marked “(Sample)” are placeholders — edit them per product.
- No payment gateway: InstaPay/Card orders are recorded and confirmed with the customer (e.g. via WhatsApp). Integrate Paymob/Fawry in `app/api/orders` + `components/store/CheckoutView.tsx` when ready.
- English/LTR only (as in the design).
