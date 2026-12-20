import { dataService } from './dataService';
import { PRO_PLAN_DURATION_DAYS, PRO_PLAN_PRICE_INR } from '../utils/subscription';
import type { PaymentRecord, SubscriptionInfo, UserProfile } from '../types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface CreateOrderResult {
  mode: 'razorpay' | 'unconfigured';
  keyId?: string;
  orderId?: string;
  amount?: number;
  currency?: string;
  message?: string;
}

export const paymentService = {
  async createProOrder(user: UserProfile): Promise<CreateOrderResult> {
    try {
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, userEmail: user.email }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          mode: 'unconfigured',
          message:
            'Local Vite server detected (/api serverless routes run on Vercel). Use Test Checkout below or deploy to Vercel with Razorpay keys.',
        };
      }

      const data = (await res.json()) as CreateOrderResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create Razorpay order.');
      }
      return data;
    } catch (err) {
      if (err instanceof TypeError) {
        return {
          mode: 'unconfigured',
          message: 'Payment API endpoint unavailable in local dev mode.',
        };
      }
      throw err;
    }
  },

  async startRazorpayCheckout(
    user: UserProfile,
    order: CreateOrderResult
  ): Promise<{ paymentId: string; orderId: string }> {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
    }

    return new Promise((resolve, reject) => {
      const rzp = new window.Razorpay!({
        key: order.keyId,
        amount: order.amount || PRO_PLAN_PRICE_INR * 100,
        currency: order.currency || 'INR',
        name: 'ROOMMATE',
        description: 'ROOMMATE Pro — 30-Day Flatmate Access (Likes & Real-Time Chat)',
        order_id: order.orderId,
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: {
          color: '#FFCED8',
        },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled.')),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              orderId?: string;
              paymentId?: string;
              startedAt?: string;
              expiresAt?: string;
              error?: string;
            };
            if (!verifyRes.ok || !verifyData.verified) {
              reject(new Error(verifyData.error || 'Payment signature verification failed.'));
              return;
            }

            const subscription: SubscriptionInfo = {
              plan: 'pro',
              status: 'active',
              priceInr: PRO_PLAN_PRICE_INR,
              provider: 'razorpay',
              lastOrderId: verifyData.orderId,
              lastPaymentId: verifyData.paymentId,
              startedAt: verifyData.startedAt,
              expiresAt: verifyData.expiresAt,
            };

            const payment: PaymentRecord = {
              id: verifyData.paymentId || `pay_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              userEmail: user.email,
              amountInr: PRO_PLAN_PRICE_INR,
              currency: 'INR',
              plan: 'pro',
              provider: 'razorpay',
              orderId: verifyData.orderId || '',
              paymentId: verifyData.paymentId || '',
              status: 'paid',
              createdAt: verifyData.startedAt || new Date().toISOString(),
            };

            await dataService.activateProSubscription(user.id, subscription, payment);
            resolve({
              paymentId: payment.paymentId,
              orderId: payment.orderId,
            });
          } catch (err) {
            reject(err instanceof Error ? err : new Error('Payment verification failed.'));
          }
        },
      });

      rzp.open();
    });
  },

  async completeTestCheckout(user: UserProfile): Promise<{ paymentId: string; orderId: string }> {
    const now = Date.now();
    const startedAt = new Date(now).toISOString();
    const expiresAt = new Date(now + PRO_PLAN_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const orderId = `order_test_${now}`;
    const paymentId = `pay_test_${now}`;

    const subscription: SubscriptionInfo = {
      plan: 'pro',
      status: 'active',
      priceInr: PRO_PLAN_PRICE_INR,
      provider: 'dev_test',
      lastOrderId: orderId,
      lastPaymentId: paymentId,
      startedAt,
      expiresAt,
    };

    const payment: PaymentRecord = {
      id: paymentId,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      amountInr: PRO_PLAN_PRICE_INR,
      currency: 'INR',
      plan: 'pro',
      provider: 'dev_test',
      orderId,
      paymentId,
      status: 'paid',
      createdAt: startedAt,
    };

    await dataService.activateProSubscription(user.id, subscription, payment);
    return { paymentId, orderId };
  },
};
