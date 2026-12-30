# Security

## Reporting a problem

Please do **not** open a public issue for a vulnerability. Use **Security → Report a vulnerability** on this repository's GitHub page. Never include real documents, passcodes or Recovery Keys in a report.

## What Mahder protects against

- Someone reading the app's stored data without your passcode: papers and files are encrypted with AES-256-GCM.
- Data leaving the app: there is no server, and the production page's Content Security Policy blocks `fetch`/XHR/WebSocket connections (`connect-src 'none'`).

## What it does not protect against

- **Copied storage plus a 6-digit PIN.** A PIN has only 1,000,000 combinations. The wrong-PIN cooldown works inside the app, but an attacker who copies the raw storage can guess offline without it. Choose a long **passphrase** if this matters to you.
- A compromised phone, browser or Telegram client, or someone watching the screen.
- Whoever controls the hosting. The app is served as a web page, so a malicious update could read an unlocked vault. Telegram's SDK is also loaded from `telegram.org`.
- **Other pages on the same origin.** Every GitHub Pages project of one account shares one origin, and so shares browser storage. Host Mahder on its own domain for isolation.
- Information you copy, share or download out of the app. PDFs you open are briefly available to the browser as decrypted files.

Some metadata is not encrypted: random record IDs, the number and approximate size of records, last-edited times, and interface preferences. The Telegram user ID is part of the database name.
