import type { UserProfile } from '../types';

export const PRO_PLAN_PRICE_INR = 200;
export const PRO_PLAN_DURATION_DAYS = 30;

export function hasActiveProSubscription(user?: UserProfile | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const sub = user.subscription;
  if (!sub || sub.plan !== 'pro' || sub.status !== 'active') return false;
  if (!sub.expiresAt) return true;
  return new Date(sub.expiresAt).getTime() > Date.now();
}

export function getSubscriptionDaysRemaining(user?: UserProfile | null): number {
  if (!user?.subscription?.expiresAt) return 0;
  const diff = new Date(user.subscription.expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
