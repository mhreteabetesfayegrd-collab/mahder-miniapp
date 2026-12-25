import { PAYMENT_MODULES_ENABLED } from './config';
import type { PaymentCurrency } from '../../types/document';
import type { PaymentProviderId, PaymentProviderModule } from './types';

export interface PaymentModuleRegistry {
  register: (module: PaymentProviderModule) => void;
  unregister: (id: PaymentProviderId) => void;
  getProvider: (id: PaymentProviderId) => PaymentProviderModule | undefined;
  listProviders: (currency?: PaymentCurrency) => PaymentProviderModule[];
  hasActiveProvider: (currency?: PaymentCurrency) => boolean;
  isEnabled: () => boolean;
}

export function createPaymentRegistry(enabled: boolean = PAYMENT_MODULES_ENABLED): PaymentModuleRegistry {
  const providers = new Map<PaymentProviderId, PaymentProviderModule>();

  const listProviders = (currency?: PaymentCurrency): PaymentProviderModule[] => {
    if (!enabled) return [];
    const out: PaymentProviderModule[] = [];
    for (const provider of providers.values()) {
      if (!provider.isConfigured()) continue;
      if (currency && !provider.supportedCurrencies.includes(currency)) continue;
      out.push(provider);
    }
    return out;
  };

  return {
    register(module) {
      providers.set(module.id, module);
    },
    unregister(id) {
      providers.delete(id);
    },
    getProvider(id) {
      if (!enabled) return undefined;
      return providers.get(id);
    },
    listProviders,
    hasActiveProvider(currency) {
      return listProviders(currency).length > 0;
    },
    isEnabled() {
      return enabled;
    },
  };
}

/**
 * Default dormant registry instance. Register custom adapters here only once
 * PAYMENT_MODULES_ENABLED is turned on in config.ts.
 */
export const paymentRegistry: PaymentModuleRegistry = createPaymentRegistry();
