import { beforeEach, describe, expect, it } from 'vitest';
import { devDataService, resetDevDatabase } from '../devDataService';
import { calculateMatchAnalysis } from '../matchingService';
import { getSubscriptionDaysRemaining, hasActiveProSubscription } from '../../utils/subscription';

// Lightweight localStorage & window polyfill for Node vitest environment
const store = new Map<string, string>();
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, String(v)),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    },
  });
}
if (typeof globalThis.window === 'undefined') {
  Object.defineProperty(globalThis, 'window', {
    value: {
      addEventListener: () => {},
      removeEventListener: () => {},
    },
  });
}

describe('devDataService end-to-end flatmate workflows', () => {
  beforeEach(() => {
    store.clear();
    resetDevDatabase();
  });

  it('never includes the logged-in user in discovery candidates', async () => {
    const alex = await devDataService.signInWithDevQuickAccount('alex@roommate.app');
    const candidates = await devDataService.listDiscoverableCandidates(alex.id);

    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.some((c) => c.user.id === alex.id)).toBe(false);
  });

  it('creates a mutual match when two users like each other and supports chat', async () => {
    const alex = await devDataService.signInWithDevQuickAccount('alex@roommate.app');
    const aarav = await devDataService.getUserProfile('dev_aarav');
    expect(aarav).not.toBeNull();

    // Seed data has Aarav liking Alex; Alex liking Aarav creates a mutual match
    const swipeRes = await devDataService.recordSwipe(alex.id, 'dev_aarav', 'like');
    expect(swipeRes.matched).toBe(true);
    expect(swipeRes.match).toBeDefined();

    // Verify match score equals real calculateMatchAnalysis score
    const alexPrefs = await devDataService.getUserPreferences(alex.id);
    const aaravPrefs = await devDataService.getUserPreferences('dev_aarav');
    const expected = calculateMatchAnalysis(alex, alexPrefs!, {
      user: aarav!,
      preferences: aaravPrefs!,
    });
    expect(swipeRes.match!.compatibilityScore).toBe(expected.percentage);

    // Send a message and verify persistence + unread counts
    const matchId = swipeRes.match!.id;
    await devDataService.sendMessage(matchId, alex.id, 'Hey Aarav, ready to tour Koramangala?');
    const messages = await devDataService.getMatchMessages(matchId);
    expect(messages).toHaveLength(1);
    expect(messages[0].text).toBe('Hey Aarav, ready to tour Koramangala?');

    const aaravUnread = await devDataService.getUnreadCounts('dev_aarav');
    expect(aaravUnread[matchId]).toBe(1);
  });

  it('keeps identity verification in pending state until admin approves', async () => {
    const alex = await devDataService.signInWithDevQuickAccount('alex@roommate.app');
    const req = await devDataService.submitVerification(
      alex.id,
      'Aadhaar / National ID',
      'XXXX-4821'
    );

    expect(req.status).toBe('pending');
    const afterSubmit = await devDataService.getUserProfile(alex.id);
    expect(afterSubmit?.verificationStatus).toBe('pending');

    // Admin approves
    await devDataService.reviewVerification(req.id, 'verified', 'Document checked');
    const afterApproval = await devDataService.getUserProfile(alex.id);
    expect(afterApproval?.verificationStatus).toBe('verified');
  });

  it('filters blocked users out of discovery and matches', async () => {
    const alex = await devDataService.signInWithDevQuickAccount('alex@roommate.app');
    await devDataService.blockUser(alex.id, 'dev_meera');

    const matches = await devDataService.getUserMatches(alex.id);
    expect(matches.some((m) => m.participants.includes('dev_meera'))).toBe(false);

    const candidates = await devDataService.listDiscoverableCandidates(alex.id);
    expect(candidates.some((c) => c.user.id === 'dev_meera')).toBe(false);
  });

  it('activates ₹200 Pro subscription and records payment receipt', async () => {
    const alex = await devDataService.signInWithDevQuickAccount('alex@roommate.app');
    expect(hasActiveProSubscription(alex)).toBe(false);

    const now = Date.now();
    const expiresAt = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
    const updated = await devDataService.activateProSubscription(
      alex.id,
      {
        plan: 'pro',
        status: 'active',
        priceInr: 200,
        provider: 'razorpay',
        lastOrderId: 'order_123',
        lastPaymentId: 'pay_123',
        startedAt: new Date(now).toISOString(),
        expiresAt,
      },
      {
        id: 'pay_123',
        userId: alex.id,
        userName: alex.name,
        userEmail: alex.email,
        amountInr: 200,
        currency: 'INR',
        plan: 'pro',
        provider: 'razorpay',
        orderId: 'order_123',
        paymentId: 'pay_123',
        status: 'paid',
        createdAt: new Date(now).toISOString(),
      }
    );

    expect(hasActiveProSubscription(updated)).toBe(true);
    expect(getSubscriptionDaysRemaining(updated)).toBe(30);

    const payments = await devDataService.getUserPayments(alex.id);
    expect(payments).toHaveLength(1);
    expect(payments[0].amountInr).toBe(200);
  });
});

