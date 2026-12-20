# Dawai Dukan Helper

**Ek demo account · teen apps** — customer, shop owner aur super admin.
Sab kuch browser me chalta hai. Koi backend, payment, WhatsApp ya medical advice nahi.

> Ye ek **frontend demo prototype** hai jise PRD/TRD flows samajhne aur review karne ke liye banaya gaya hai. Asli dukan ya asli customer data se koi connection nahi hai.

---

## Live demo links

Teeno apps alag public sites par live hain (GitHub Pages, HTTPS):

| App | Live link |
|---|---|
| Customer app | https://webcopix-in1.github.io/dawai-dukan-customer/ |
| Shop owner app | https://webcopix-in1.github.io/dawai-dukan-shop/ |
| Super admin app | https://webcopix-in1.github.io/dawai-dukan-admin/ |

- Ye links **sample data** par chalte hain; sab kuch aapke browser me hi rehta hai.
- Login ke baad aap direct page link (jaise `/bills` ya `/shops`) bhi khol sakte hain.
- Deploy dobara karne ke liye: `node scripts/deploy-live.mjs customer` (isi tarah `shop` aur `admin`).

---

## Kaise chalayein

```bash
npm install
npm run dev
```

Phir browser me kholiye:

| App | URL |
|---|---|
| Customer app | `http://localhost:4000/customer` |
| Shop owner app | `http://localhost:4000/shop` |
| Super admin app | `http://localhost:4000/admin` |

Teeno apps alag entry points hain. Koi app-switcher ya role switcher nahi hai — har app apne address par khulti hai aur apna demo login rakhti hai.

Other commands:

```bash
npm run typecheck   # TypeScript check
npm run build       # production build
```

---

## Demo login

Teeno apps ek hi local demo data (localStorage) use karte hain.

| App | Username | Password |
|---|---|---|
| Customer | `customer@demo.local` | `Demo1234` |
| Shop owner | `9876501234` | `Demo1234` |
| Super admin | `admin@demo.local` | `Demo1234` |

- Login screen par **“Fill demo details”** button hai.
- Customer app bina login bhi khulti hai (public shop portfolio).
- **Reset sample data** menu ke andar hai.

---

## Design principles (naya UI)

- **Bade icons, bade buttons** — ek haath se phone chalane ke liye.
- **Profile control (top-right)** — avatar + naam + ⋮ menu; menu me app ke saare functions icon-grid me aur Profile / Settings / Help / Log out.
- **3 step max** — dawa request aur billing dono 3 steps me.
- **Bag / cart** — billing me dawaiyan chunte jaayein, upar bag me count aur total dikhe, phir ek baar confirm.
- **Simple Hinglish** — 10 saal ka bachcha bhi samajh sake.
- **Teen alag apps, ek repo** — har app ka apna address, navigation aur login; demo data browser me shared rehta hai.

---

## Kya-kya kaam karta hai

### Customer (`/customer`)

- Shop portfolio (photo, open/closed, owner, address + map, rating)
- Medicine search (catalogue + salt)
- **3-step request**: medicine → details/age consent → review & send
- My requests: shop reply, pickup status
- Reviews (report → support ticket)
- Opening timings, overnight request
- Help (rule-based FAQ + emergency 108/112 guard)
- Profile, privacy & data-rights request, local data export

### Shop owner (`/shop`)

- Dashboard: one-tap open/closed, today's sales, requests, low stock
- **3-step billing**: medicines (bag + steppers) → payment → review/receipt
  - Cash / UPI / Udhaar / Mixed, GST-inclusive, credit limit
  - Rx confirmation, cancel with reason (stock + ledger reversal)
- Request inbox: Hai / Nahi / Kal / Ready / Picked + customer note
- Stock & expiry: add batch, adjust with reason, expiry alerts
- Bill book, udhaar accounts + deposits, reports + CSV
- Shop QR (download / print), settings

### Super admin (`/admin`)

- Dashboard counters + 7-day sample activity
- Shop directory; private details need an access reason (audit logged)
- Support desk: filters, overdue 24h/72h, reply, emergency guard
- City on/off control (confirm + audit)
- Policy drafts, data-rights requests, read-only audit trail
- Reports + CSV export

---

## Deliberately out of scope

- Real backend, database, authentication or OTP
- Card payments, payment gateway, delivery, barcode scanning
- WhatsApp/SMS notifications, push notifications
- AI chatbot (help is rule-based only)
- Medical advice or medicine recommendations
- Real subscription money collection (manual UPI is simulated)

---

## Project structure

```text
src/
  App.tsx                 shell, profile menu, login, help, privacy, profile
  styles.css              global design system + big-and-simple layer
apps/
  customer/               customer routes + styles
  shop/                   shop owner routes + styles
  admin/                  super admin routes + styles
packages/shared/
  store.ts                demo data, localStorage store, helpers
  ui.tsx                  shared UI (tiles, steps, modal, notices)
scripts/
  review.mjs              route sweep (overflow, images, errors)
  flows.mjs               end-to-end demo flows
```

Demo data sirf is browser me save hota hai (`localStorage`). Doosre browser/device par apna alag demo hoga.

---

## Verification

- `npm run typecheck` — clean
- Route sweep: all customer/shop/admin routes at 1440px and 390px — no horizontal overflow, no broken images, no console errors
- 21 automated demo flows — login, request, reply, billing, bag, stock, QR, CSV, admin access, city toggle, rights, profile

---

## Note

Policies aur consent text **draft** hain, legal review ke bina final nahi. Emergency me **108 ya 112** par call karein — app emergency care nahi hai.
