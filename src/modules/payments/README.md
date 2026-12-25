# Mahder Payment Modules (Dormant Integration Boundary)

Payment integrations are intentionally **left inactive for now** (`PAYMENT_MODULES_ENABLED = false` in [`config.ts`](./config.ts)).

No fake checkout buttons appear in the UI until a real provider module is registered and enabled.

## Security Boundary

Payment provider adapters are strictly isolated from Mahder's encrypted vault:
- Adapters **never** receive the user's Vault DEK, passcode, Recovery Key, attachments, or unrelated document fields.
- Adapters only receive a minimal `PaymentIntentRequest` (`obligationId`, `title`, `amount`, `currency`, `referenceId`).
- Once a provider verifies payment and returns a `receiptRef`, the app calls `markObligationPaid(...)` and encrypts the receipt inside the vault using the active in-memory DEK.

## How to Plug In Your Modules Later

1. Copy [`adapters/exampleStub.ts`](./adapters/exampleStub.ts) to create your adapter (e.g., Telebirr, Chapa, CBE Birr, SantimPay, ArifPay, or your own internal payment module).
2. Implement `isConfigured()`, `initiatePayment()`, `verifyPayment()`, and optional `handleCallback()`.
3. Call `paymentRegistry.register(yourAdapter)` during app bootstrap (keeping API secrets strictly on your backend server, never in frontend bundles).
4. Set `PAYMENT_MODULES_ENABLED = true` in [`config.ts`](./config.ts).
