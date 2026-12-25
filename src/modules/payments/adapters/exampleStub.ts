import type { PaymentProviderModule } from '../types';

/**
 * Reference stub adapter demonstrating how future payment modules
 * (e.g., Telebirr, Chapa, CBE Birr, SantimPay, ArifPay, or custom internal modules)
 * plug into Mahder's paymentRegistry.
 *
 * Intentionally NOT registered by default while PAYMENT_MODULES_ENABLED is false.
 */
export const examplePaymentStub: PaymentProviderModule = {
  id: 'example_stub',
  displayNameEn: 'Example Payment Adapter',
  displayNameAm: 'የምሳሌ ክፍያ አገናኝ',
  supportedCurrencies: ['ETB'],
  isConfigured() {
    return false;
  },
  async initiatePayment(request) {
    return {
      intentId: `stub_${request.referenceId}`,
      providerId: 'example_stub',
      status: 'failed',
      errorMessage: 'Payment module is not yet enabled.',
    };
  },
  async verifyPayment(intentId) {
    return {
      intentId,
      providerId: 'example_stub',
      status: 'pending',
      errorMessage: 'Payment verification backend not configured.',
    };
  },
};
