import type { PaymentCurrency } from '../../types/document';

export type PaymentProviderId = string;

export interface PaymentIntentRequest {
  obligationId: string;
  title: string;
  amount: number;
  currency: PaymentCurrency;
  /** Optional opaque reference ID (never pass unrelated vault data or keys). */
  referenceId: string;
  returnUrl?: string;
}

export interface PaymentIntentResult {
  intentId: string;
  providerId: PaymentProviderId;
  status: 'pending' | 'redirect_required' | 'failed';
  checkoutUrl?: string;
  instructions?: string;
  errorMessage?: string;
}

export interface PaymentVerificationResult {
  intentId: string;
  providerId: PaymentProviderId;
  status: 'paid' | 'pending' | 'failed' | 'cancelled';
  receiptRef?: string;
  paidAtIso?: string;
  errorMessage?: string;
}

/**
 * Contract for plugging external or internal payment modules into Mahder.
 * Security boundary: adapters NEVER receive the vault DEK, passcode, or full document object.
 */
export interface PaymentProviderModule {
  id: PaymentProviderId;
  displayNameEn: string;
  displayNameAm: string;
  supportedCurrencies: PaymentCurrency[];
  isConfigured: () => boolean;
  initiatePayment: (request: PaymentIntentRequest) => Promise<PaymentIntentResult>;
  verifyPayment: (intentId: string) => Promise<PaymentVerificationResult>;
  handleCallback?: (payload: Record<string, string>) => Promise<PaymentVerificationResult>;
}
