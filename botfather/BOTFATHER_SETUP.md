# Mahder (ማህደር) — `@BotFather` Direct Launch Guide

Everything in this folder is ready to paste or upload directly into **`@BotFather`** on Telegram.

> **Reminder:** Mahder is an **independent, private personal document organizer with zero government affiliations**. All files stay encrypted on the user's own device (`AES-256-GCM`).

---

## Step 1: Get Your Live HTTPS URL

Telegram Mini Apps require an **HTTPS** URL. You have three easy options:
1. **GitHub Pages (included):** Push this folder to GitHub, enable **Settings → Pages → Source: GitHub Actions**. [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) builds, runs tests, and publishes `dist/` automatically.
2. **Cloudflare Pages / Netlify / Vercel:** Connect the repo with build command `npm run build` and output directory `dist`.
3. **Google Cloud Hosting:** Deploy the static `dist/` folder over HTTPS.

---

## Step 2: Create the Bot in `@BotFather`

Send `/newbot` to **`@BotFather`**, then copy & paste:

- **Bot Name:**
  `Mahder — ማህደር`
- **Bot Username (pick an available one ending in `bot`):**
  `mahder_folder_bot` (or `my_mahder_vault_bot`)

---

## Step 3: Set Bot Profile Text & Picture

Run these commands in `@BotFather` and paste the exact texts below (already checked against Telegram's limits):

### `/setabouttext` (104 / 120 chars)
```text
Private encrypted personal folder for Ethiopian dates, numbers & bill alerts. No government affiliation.
```

### `/setdescription` (349 / 512 chars)
```text
Mahder (ማህደር) is an independent, private personal document organizer — no government affiliation.

• Always encrypted on your device (AES-256-GCM)
• Amharic (አማርኛ) & English
• Dual Ethiopian (ዓ.ም.) & Gregorian dates
• Fast search, tags & filters
• Bill & expiration alerts
• Optional encrypted .mahder.enc backup

Tap Open to start your private folder.
```

### `/setuserpic`
Upload [`bot-avatar-512x512.png`](./bot-avatar-512x512.png) (`512×512` PNG).

---

## Step 4: Register the Mini App (`/newapp`)

Send `/newapp` to `@BotFather` and choose your bot:

1. **Title:** `Mahder — ማህደር`
2. **Description:** `Encrypted personal paper folder with Amharic/English search, dual Ethiopian-Gregorian dates, and bill/expiry alerts. Independent — no government affiliation.`
3. **Photo (`640×360`):** Upload [`miniapp-photo-640x360.png`](./miniapp-photo-640x360.png)
4. **GIF / Demo:** Send `/empty` (optional)
5. **Web App URL:** Paste your live HTTPS URL (e.g. `https://<user>.github.io/<repo>/`)
6. **Short Name:** `mahder`

Telegram gives you a direct link:
```text
https://t.me/<your_bot_username>/mahder
```

### Deep-Link Shortcuts (`startapp`)
- Open directly to Alerts: `https://t.me/<your_bot_username>/mahder?startapp=alerts`
- Open directly to Add Paper: `https://t.me/<your_bot_username>/mahder?startapp=add`
- Open directly to Settings: `https://t.me/<your_bot_username>/mahder?startapp=settings`

---

## Step 5: Set the Persistent Chat Menu Button

Send `/mybots` → select your bot → **Bot Settings → Menu Button → Configure menu button**:
- **URL:** Your live HTTPS URL
- **Button text:** `Open Mahder`

---

## Step 6 (Optional): Bilingual `/start` Greeting Bot

If you want `/start` inside the chat to reply with a warm Amharic + English message and an **Open Mahder / ማህደርን ክፈት** button, run [`bot-launcher.mjs`](./bot-launcher.mjs) on Node.js 22+:

```bash
BOT_TOKEN="your_botfather_token" MINIAPP_URL="https://your-https-url/" node botfather/bot-launcher.mjs
```

> Never commit your `BOT_TOKEN` to git or paste it into public chats.
