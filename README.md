# Mahder — ማህደር (Always-Encrypted Telegram Mini App)

**Mahder (ማህደር)** is an independent, private, **always-encrypted** personal document and bill organizer built as a **Telegram Mini App** for Ethiopian everyday life.

> **Important Independence Notice:** Mahder has **no government affiliation**. It is not connected to, endorsed by, or issued by any government agency or official database. It is strictly a private personal folder stored encrypted on your own device.

---

## v2 Security & Feature Highlights

- **Always Encrypted at Rest (`AES-256-GCM`)**: Zero plaintext documents, numbers, bills, tags, notes, or files are ever written to IndexedDB or `localStorage`.
  - **Two-layer DEK + KEK architecture** in [`src/lib/crypto.ts`](./src/lib/crypto.ts): a random 256-bit Data Encryption Key (DEK) encrypts every record and binary attachment (`PDF`/image) individually with unique 96-bit IVs and record-bound AAD.
  - Wrapped twice via **PBKDF2-SHA256 (`310,000` iterations)**: once by your **6-digit PIN or custom passphrase**, and once by a one-time **Recovery Key** (`MHDR-XXXX-...`).
  - Per-owner IndexedDB namespacing (`mahder_vault_v2_<tgUserId>`), auto-lock timeout (`1 / 3 / 5 min / Off`), lock on tab hide, exponential brute-force cooldown after 5 wrong unlocks, optional 30s clipboard auto-clear, and full memory/blob-URL wipe on lock.
- **Optional Encrypted Backup (`.mahder.enc`)**: No forced sync or cloud storage. Optionally export/restore a passphrase-protected `AES-256-GCM` bundle (including encrypted attachments) to keep in your files or Telegram Saved Messages.
- **Rich Bilingual Querying**: In-memory ranked search (active only while unlocked, destroyed on lock) with **Amharic homophone normalization** (`ሐ/ኀ/ኸ → ሀ`, `ሠ → ሰ`, `ዐ → አ`, `ፀ → ጸ`), Latin transliteration (`telebirr`, `libre`, `bolo`, `kebele`, `kiray`), partial number matching, custom **Tags**, Quick View chips (**All, Action Needed, Unpaid Bills, Expiring, Has Files, Pinned**), inline query operators (`status:unpaid`, `status:overdue`, `status:expiring`, `type:housing`, `has:file`, `has:payment`, `tag:...`, `year:2019`), and sorting.
- **Payment & Expiration Alerts**: Track recurring or one-time bills (default **ETB / ብር**, plus USD/EUR) and document renewals in both **Ethiopian (`ዓ.ም.`) and Gregorian** calendars, with 1-tap **Mark as Paid** (automatically advances recurring due dates and logs receipt history), `.ics` calendar export, and Saved Messages digest copy.
- **Encrypted Images & PDFs**: Attach compressed front/back photos or PDF documents (up to 5 MB each), stored strictly as encrypted binary chunks in IndexedDB.
- **Dormant Modular Payment Layer**: Clean decoupled plug-in contract in [`src/modules/payments/`](./src/modules/payments/README.md) (`PAYMENT_MODULES_ENABLED = false`) ready for your future payment modules without exposing vault keys.

---

## Direct `@BotFather` Setup

A complete copy-pasteable launch kit lives in [`botfather/`](./botfather/):
- [`botfather/BOTFATHER_SETUP.md`](./botfather/BOTFATHER_SETUP.md) — step-by-step `@BotFather` commands, texts, and `startapp` deep links (`alerts`, `add`, `settings`).
- [`botfather/bot-avatar-512x512.png`](./botfather/bot-avatar-512x512.png) — `512×512` bot profile picture.
- [`botfather/miniapp-photo-640x360.png`](./botfather/miniapp-photo-640x360.png) — exact `640×360` Mini App banner for `/newapp`.
- [`botfather/bot-launcher.mjs`](./botfather/bot-launcher.mjs) — optional zero-dependency Node.js 22 `/start` launcher bot.
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) — GitHub Pages CI/CD for an instant HTTPS URL.

---

## Local Development

```bash
npm install
npm run dev       # Start local dev server
npm run test      # Run Vitest unit suites
npx tsc --noEmit  # Typecheck
npm run build     # Build static bundle to dist/ (base: './')
```
