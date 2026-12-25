import { describe, expect, it } from 'vitest';
import { examplePaymentStub } from '../adapters/exampleStub';
import { PAYMENT_MODULES_ENABLED } from '../config';
import { createPaymentRegistry, paymentRegistry } from '../registry';

describe('payment module registry', () => {
  it('stays strictly dormant by default', () => {
    expect(PAYMENT_MODULES_ENABLED).toBe(false);
    expect(paymentRegistry.isEnabled()).toBe(false);
    expect(paymentRegistry.hasActiveProvider()).toBe(false);
    expect(paymentRegistry.listProviders('ETB')).toEqual([]);
  });

  it('supports registering and unregistering configured adapters when enabled', async () => {
    const reg = createPaymentRegistry(true);
    reg.register({
      ...examplePaymentStub,
      id: 'mock_etb',
      isConfigured: () => true,
      initiatePayment: async (req) => ({
        intentId: `int_${req.referenceId}`,
        providerId: 'mock_etb',
        status: 'pending',
      }),
      verifyPayment: async (intentId) => ({
        intentId,
        providerId: 'mock_etb',
        status: 'paid',
        receiptRef: 'MOCK-RCPT-1',
      }),
    });

    expect(reg.hasActiveProvider('ETB')).toBe(true);
    expect(reg.hasActiveProvider('EUR')).toBe(false);

    const provider = reg.getProvider('mock_etb');
    const intent = await provider!.initiatePayment({
      obligationId: 'ob1',
      title: 'Test Bill',
      amount: 500,
      currency: 'ETB',
      referenceId: 'ref1',
    });
    expect(intent.intentId).toBe('int_ref1');

    const verified = await provider!.verifyPayment(intent.intentId);
    expect(verified.status).toBe('paid');
    expect(verified.receiptRef).toBe('MOCK-RCPT-1');

    reg.unregister('mock_etb');
    expect(reg.hasActiveProvider('ETB')).toBe(false);
  });
});
