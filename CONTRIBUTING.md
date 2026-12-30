# Contributing

1. Use Node.js 22 or newer, then run `npm ci` and `npm run dev`.
2. Before opening a pull request, run `npm run lint`, `npm test` and `npm run build`.
3. Add or update a test when you fix a bug or change logic in `src/lib/`.

Rules that keep users safe:

- Never write decrypted papers, passcodes or keys to storage, logs or the network.
- Never change the encryption format or its `AAD` strings without a migration: existing vaults would stop opening.
- Every visible string goes in `src/lib/i18n.ts` in **both** English and Amharic.
- Use made-up data in tests, screenshots and issues, never real documents.
