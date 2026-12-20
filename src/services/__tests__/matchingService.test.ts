import { describe, expect, it } from 'vitest';
import { calculateMatchAnalysis } from '../matchingService';
import type { UserPreferences, UserProfile } from '../../types';

const makeUser = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  id: 'u1',
  email: 'u1@example.com',
  emailVerified: true,
  role: 'user',
  name: 'Alex',
  profileImage: '',
  age: 24,
  gender: 'Male',
  occupation: 'Engineer',
  bio: 'Clean and quiet flatmate.',
  onboardingComplete: true,
  isActive: true,
  verificationStatus: 'verified',
  privacySettings: { showOnlineStatus: true, showExactBudget: true, discoverable: true },
  onlineAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

const makePrefs = (overrides: Partial<UserPreferences> = {}): UserPreferences => ({
  userId: 'u1',
  city: 'Bangalore',
  locality: 'Koramangala',
  preferredLocations: ['Koramangala', 'HSR Layout'],
  budgetMin: 15000,
  budgetMax: 20000,
  propertyType: 'Private Room in 2BHK/3BHK',
  movingInDate: '2027-01',
  leaseDuration: '11 months',
  genderPreference: 'Any',
  sleepSchedule: 'early_sleeper',
  wakeSchedule: 'early_morning',
  partyPreferences: 'never',
  cleaningHabits: 'daily',
  cookingPreferences: 'cook_regularly',
  noisePreferences: 'quiet',
  guestPreferences: 'rarely',
  smoking: 'no',
  drinking: 'no',
  petComfort: 'yes',
  shareGroceries: 'yes',
  shareResponsibilities: 'yes',
  workFromHome: 'flexible',
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('calculateMatchAnalysis', () => {
  it('scores identical lifestyle, budget, and location at 100% with zero conflicts', () => {
    const u1 = makeUser({ id: 'u1', name: 'Alex' });
    const p1 = makePrefs({ userId: 'u1' });
    const u2 = makeUser({ id: 'u2', name: 'Aarav' });
    const p2 = makePrefs({ userId: 'u2' });

    const res = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });

    expect(res.percentage).toBe(100);
    expect(res.headline).toBe('SAME HABITS. SAME VIBE.');
    expect(res.isHardExcluded).toBe(false);
    expect(res.conflicts).toHaveLength(0);
    expect(res.strengths.length).toBeGreaterThan(0);
  });

  it('produces deterministic results and highlights conflicts for opposing habits', () => {
    const u1 = makeUser({ id: 'u1' });
    const p1 = makePrefs({ userId: 'u1' });
    const u2 = makeUser({ id: 'u2', name: 'Rohan' });
    const p2 = makePrefs({
      userId: 'u2',
      city: 'Mumbai',
      locality: 'Bandra',
      preferredLocations: ['Bandra'],
      budgetMin: 28000,
      budgetMax: 35000,
      sleepSchedule: 'night_owl',
      wakeSchedule: 'late_morning',
      cleaningHabits: 'flexible',
      partyPreferences: 'frequently',
      noisePreferences: 'social',
      smoking: 'yes',
      petComfort: 'no',
    });

    const res1 = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });
    const res2 = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });

    expect(res1.percentage).toBe(res2.percentage);
    expect(res1.percentage).toBeLessThan(40);
    expect(res1.conflicts.length).toBeGreaterThan(2);
  });

  it('flags hard exclusions when smoker or gender dealbreakers fail', () => {
    const u1 = makeUser({ id: 'u1', gender: 'Female' });
    const p1 = makePrefs({
      userId: 'u1',
      genderPreference: 'Female',
      excludeSmokers: true,
    });
    const u2 = makeUser({ id: 'u2', name: 'Kabir', gender: 'Male' });
    const p2 = makePrefs({ userId: 'u2', smoking: 'yes' });

    const res = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });

    expect(res.isHardExcluded).toBe(true);
    expect(res.hardExclusionReasons.length).toBeGreaterThanOrEqual(2);
    expect(res.percentage).toBeLessThanOrEqual(38);
  });
});
