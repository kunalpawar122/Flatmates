export function formatCurrencyINR(amount: number): string {
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? `₹${k}K` : `₹${amount.toLocaleString('en-IN')}`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatBudgetRange(min: number, max: number): string {
  return `${formatCurrencyINR(min)}–${formatCurrencyINR(max)}`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatMessageTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isUserOnline(onlineAt?: string, showOnlineStatus = true): boolean {
  if (!onlineAt || !showOnlineStatus) return false;
  const diffMs = Date.now() - new Date(onlineAt).getTime();
  return diffMs < 5 * 60 * 1000;
}

export function calculateProfileCompletion(
  user?: {
    name?: string;
    profileImage?: string;
    age?: number;
    occupation?: string;
    bio?: string;
    emailVerified?: boolean;
  } | null,
  prefs?: {
    city?: string;
    locality?: string;
    budgetMin?: number;
    budgetMax?: number;
    movingInDate?: string;
    sleepSchedule?: string;
    cleaningHabits?: string;
  } | null
): number {
  if (!user) return 0;
  let score = 0;
  const checks: boolean[] = [
    Boolean(user.name?.trim()),
    Boolean(user.profileImage?.trim()),
    Boolean(user.age && user.age >= 18),
    Boolean(user.occupation?.trim()),
    Boolean(user.bio && user.bio.trim().length >= 15),
    Boolean(user.emailVerified),
    Boolean(prefs?.city?.trim() && prefs?.locality?.trim()),
    Boolean(prefs?.budgetMin && prefs?.budgetMax),
    Boolean(prefs?.movingInDate),
    Boolean(prefs?.sleepSchedule && prefs?.cleaningHabits),
  ];
  for (const ok of checks) {
    if (ok) score += 10;
  }
  return Math.min(100, score);
}
