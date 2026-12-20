import type {
  CompatibilityDimension,
  FlatmateCandidate,
  HabitChoice,
  MatchAnalysis,
  UserPreferences,
  UserProfile,
} from '../types';
import {
  CLEANING_LABELS,
  COOKING_LABELS,
  GUEST_LABELS,
  NOISE_LABELS,
  PARTY_LABELS,
  PET_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
} from '../utils/labels';
import { formatBudgetRange } from '../utils/formatters';

interface DimensionConfig {
  key: string;
  label: string;
  weight: number;
}

const WEIGHTS: Record<string, DimensionConfig> = {
  budget: { key: 'budget', label: 'Budget Alignment', weight: 22 },
  location: { key: 'location', label: 'Location Overlap', weight: 20 },
  sleep: { key: 'sleep', label: 'Sleep & Wake Rhythm', weight: 14 },
  cleaning: { key: 'cleaning', label: 'Cleaning Standards', weight: 12 },
  noise: { key: 'noise', label: 'Noise & Vibe', weight: 8 },
  party: { key: 'party', label: 'Social & Party Style', weight: 7 },
  guests: { key: 'guests', label: 'Guest Expectations', weight: 5 },
  cooking: { key: 'cooking', label: 'Kitchen & Cooking', weight: 4 },
  pets: { key: 'pets', label: 'Pet Compatibility', weight: 4 },
  habits: { key: 'habits', label: 'Daily Habits & Sharing', weight: 4 },
};

function scoreBudget(a: UserPreferences, b: UserPreferences): {
  score: number;
  summary: string;
  strength?: string;
  conflict?: string;
} {
  const overlapStart = Math.max(a.budgetMin, b.budgetMin);
  const overlapEnd = Math.min(a.budgetMax, b.budgetMax);

  if (overlapEnd >= overlapStart) {
    const overlapSpan = overlapEnd - overlapStart;
    const unionSpan = Math.max(1, Math.max(a.budgetMax, b.budgetMax) - Math.min(a.budgetMin, b.budgetMin));
    const ratio = overlapSpan / unionSpan;
    const score = Math.round(78 + ratio * 22);
    return {
      score,
      summary: `Shared budget range (${formatBudgetRange(overlapStart, overlapEnd)})`,
      strength: `Matching monthly budget around ${formatBudgetRange(overlapStart, overlapEnd)}`,
    };
  }

  const gap = overlapStart - overlapEnd;
  if (gap <= 3000) {
    return {
      score: 60,
      summary: `Close budgets (${gap.toLocaleString('en-IN')} INR apart)`,
    };
  }
  if (gap <= 7000) {
    return {
      score: 32,
      summary: `Moderate budget gap (${formatBudgetRange(a.budgetMin, a.budgetMax)} vs ${formatBudgetRange(b.budgetMin, b.budgetMax)})`,
      conflict: `Budget ranges differ by ₹${gap.toLocaleString('en-IN')}/month`,
    };
  }

  return {
    score: 8,
    summary: `Incompatible budgets (${formatBudgetRange(a.budgetMin, a.budgetMax)} vs ${formatBudgetRange(b.budgetMin, b.budgetMax)})`,
    conflict: `Significant budget mismatch (${formatBudgetRange(b.budgetMin, b.budgetMax)})`,
  };
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function scoreLocation(a: UserPreferences, b: UserPreferences): {
  score: number;
  summary: string;
  strength?: string;
  conflict?: string;
} {
  const cityA = normalizeToken(a.city);
  const cityB = normalizeToken(b.city);

  if (!cityA || !cityB || cityA !== cityB) {
    return {
      score: 5,
      summary: `Different cities (${a.city || 'Unspecified'} vs ${b.city || 'Unspecified'})`,
      conflict: `Looking in ${b.city} instead of ${a.city}`,
    };
  }

  const locsA = new Set([normalizeToken(a.locality), ...a.preferredLocations.map(normalizeToken)].filter(Boolean));
  const locsB = new Set([normalizeToken(b.locality), ...b.preferredLocations.map(normalizeToken)].filter(Boolean));

  const shared: string[] = [];
  for (const loc of locsA) {
    if (locsB.has(loc)) shared.push(loc);
  }

  if (normalizeToken(a.locality) === normalizeToken(b.locality)) {
    return {
      score: 100,
      summary: `Same primary locality: ${b.locality}, ${b.city}`,
      strength: `Both targeting ${b.locality}, ${b.city}`,
    };
  }

  if (shared.length > 0) {
    return {
      score: 86,
      summary: `Overlapping preferred areas in ${b.city}`,
      strength: `Shared preferred areas in ${b.city}`,
    };
  }

  return {
    score: 55,
    summary: `Same city (${b.city}), different localities (${a.locality} vs ${b.locality})`,
  };
}

function scoreSpectrum<T extends string>(
  valA: T,
  valB: T,
  order: readonly T[],
  flexibleValue?: T
): number {
  if (valA === valB) return 100;
  if (flexibleValue && (valA === flexibleValue || valB === flexibleValue)) return 82;
  const idxA = order.indexOf(valA);
  const idxB = order.indexOf(valB);
  if (idxA === -1 || idxB === -1) return 60;
  const dist = Math.abs(idxA - idxB);
  if (dist === 1) return 62;
  return 22;
}

function scoreHabitChoice(a: HabitChoice, b: HabitChoice, strictOppositeScore = 20): number {
  if (a === b) return 100;
  if (a === 'flexible' || b === 'flexible') return 80;
  return strictOppositeScore;
}

function getHeadlineAndVibe(percentage: number, strengthsCount: number, conflictsCount: number): {
  headline: string;
  vibeTag: string;
} {
  if (percentage >= 90) {
    return {
      headline: 'SAME HABITS. SAME VIBE.',
      vibeTag: 'Ultra Compatible',
    };
  }
  if (percentage >= 80) {
    return {
      headline: 'ALIGNED RHYTHM. GREAT FIT.',
      vibeTag: 'High Compatibility',
    };
  }
  if (percentage >= 68) {
    return {
      headline: strengthsCount >= conflictsCount ? 'SOLID MATCH. MINOR COMPROMISES.' : 'PROMISING MATCH. TALK HABITS FIRST.',
      vibeTag: 'Good Match',
    };
  }
  if (percentage >= 50) {
    return {
      headline: 'DIFFERENT HABITS. WORTH A CHAT.',
      vibeTag: 'Mixed Vibe',
    };
  }
  return {
    headline: 'HIGH LIFESTYLE FRICTION.',
    vibeTag: 'Low Match',
  };
}

export function calculateMatchAnalysis(
  currentUser: UserProfile,
  currentPrefs: UserPreferences,
  candidate: FlatmateCandidate
): MatchAnalysis {
  const { user: otherUser, preferences: otherPrefs } = candidate;
  const hardExclusionReasons: string[] = [];

  // Hard requirements checks
  if (
    currentPrefs.genderPreference !== 'Any' &&
    otherUser.gender !== currentPrefs.genderPreference
  ) {
    hardExclusionReasons.push(`Gender preference set to ${currentPrefs.genderPreference}`);
  }
  if (
    otherPrefs.genderPreference !== 'Any' &&
    currentUser.gender !== otherPrefs.genderPreference
  ) {
    hardExclusionReasons.push(`${otherUser.name} prefers ${otherPrefs.genderPreference} flatmates`);
  }
  if (currentPrefs.excludeSmokers && otherPrefs.smoking === 'yes') {
    hardExclusionReasons.push('Non-smoking household requirement');
  }
  if (otherPrefs.excludeSmokers && currentPrefs.smoking === 'yes') {
    hardExclusionReasons.push(`${otherUser.name} requires a smoke-free flat`);
  }
  if (currentPrefs.requirePetFriendly && otherPrefs.petComfort === 'no') {
    hardExclusionReasons.push('Pet-friendly flatmate required');
  }
  if (otherPrefs.requirePetFriendly && currentPrefs.petComfort === 'no') {
    hardExclusionReasons.push(`${otherUser.name} requires a pet-friendly flat`);
  }

  const strengths: string[] = [];
  const conflicts: string[] = [];
  const dimensions: CompatibilityDimension[] = [];

  const pushDimension = (
    cfg: DimensionConfig,
    score: number,
    summary: string,
    strength?: string,
    conflict?: string
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    dimensions.push({
      key: cfg.key,
      label: cfg.label,
      score: clamped,
      weight: cfg.weight,
      status: clamped >= 75 ? 'aligned' : clamped >= 50 ? 'moderate' : 'conflict',
      summary,
    });
    if (strength) strengths.push(strength);
    if (conflict) conflicts.push(conflict);
  };

  // 1. Budget
  const budgetRes = scoreBudget(currentPrefs, otherPrefs);
  pushDimension(WEIGHTS.budget, budgetRes.score, budgetRes.summary, budgetRes.strength, budgetRes.conflict);

  // 2. Location
  const locRes = scoreLocation(currentPrefs, otherPrefs);
  pushDimension(WEIGHTS.location, locRes.score, locRes.summary, locRes.strength, locRes.conflict);

  // 3. Sleep & Wake
  const sleepPart = scoreSpectrum(
    currentPrefs.sleepSchedule,
    otherPrefs.sleepSchedule,
    ['early_sleeper', 'flexible', 'night_owl'],
    'flexible'
  );
  const wakePart = scoreSpectrum(
    currentPrefs.wakeSchedule,
    otherPrefs.wakeSchedule,
    ['early_morning', 'flexible', 'late_morning'],
    'flexible'
  );
  const sleepScore = Math.round(sleepPart * 0.65 + wakePart * 0.35);
  pushDimension(
    WEIGHTS.sleep,
    sleepScore,
    `${SLEEP_LABELS[currentPrefs.sleepSchedule]} ↔ ${SLEEP_LABELS[otherPrefs.sleepSchedule]}`,
    sleepScore >= 85 ? `Compatible sleep routine (${SLEEP_LABELS[otherPrefs.sleepSchedule]})` : undefined,
    sleepScore < 45 ? `Opposing sleep schedules (${SLEEP_LABELS[currentPrefs.sleepSchedule]} vs ${SLEEP_LABELS[otherPrefs.sleepSchedule]})` : undefined
  );

  // 4. Cleaning
  const cleanScore = scoreSpectrum(
    currentPrefs.cleaningHabits,
    otherPrefs.cleaningHabits,
    ['daily', 'weekly', 'flexible']
  );
  pushDimension(
    WEIGHTS.cleaning,
    cleanScore,
    `${CLEANING_LABELS[currentPrefs.cleaningHabits]} ↔ ${CLEANING_LABELS[otherPrefs.cleaningHabits]}`,
    cleanScore >= 85 ? `Aligned cleanliness standard (${CLEANING_LABELS[otherPrefs.cleaningHabits]})` : undefined,
    cleanScore < 45 ? `Cleanliness mismatch (${CLEANING_LABELS[currentPrefs.cleaningHabits]} vs ${CLEANING_LABELS[otherPrefs.cleaningHabits]})` : undefined
  );

  // 5. Noise
  const noiseScore = scoreSpectrum(
    currentPrefs.noisePreferences,
    otherPrefs.noisePreferences,
    ['quiet', 'moderate', 'social']
  );
  pushDimension(
    WEIGHTS.noise,
    noiseScore,
    `${NOISE_LABELS[currentPrefs.noisePreferences]} ↔ ${NOISE_LABELS[otherPrefs.noisePreferences]}`,
    noiseScore >= 85 ? `Both prefer a ${NOISE_LABELS[otherPrefs.noisePreferences].toLowerCase()}` : undefined,
    noiseScore < 45 ? `Noise preference clash (${NOISE_LABELS[currentPrefs.noisePreferences]} vs ${NOISE_LABELS[otherPrefs.noisePreferences]})` : undefined
  );

  // 6. Party
  const partyScore = scoreSpectrum(
    currentPrefs.partyPreferences,
    otherPrefs.partyPreferences,
    ['never', 'occasionally', 'frequently']
  );
  pushDimension(
    WEIGHTS.party,
    partyScore,
    `${PARTY_LABELS[currentPrefs.partyPreferences]} ↔ ${PARTY_LABELS[otherPrefs.partyPreferences]}`,
    partyScore >= 85 ? `Same social rhythm (${PARTY_LABELS[otherPrefs.partyPreferences].toLowerCase()})` : undefined,
    partyScore < 45 ? `Party expectations differ (${PARTY_LABELS[otherPrefs.partyPreferences]} vs ${PARTY_LABELS[otherPrefs.partyPreferences]})` : undefined
  );

  // 7. Guests
  const guestScore = scoreSpectrum(
    currentPrefs.guestPreferences,
    otherPrefs.guestPreferences,
    ['rarely', 'occasionally', 'frequently']
  );
  pushDimension(
    WEIGHTS.guests,
    guestScore,
    `${GUEST_LABELS[currentPrefs.guestPreferences]} ↔ ${GUEST_LABELS[otherPrefs.guestPreferences]}`,
    guestScore >= 85 ? `Compatible guest boundaries` : undefined,
    guestScore < 45 ? `Guest frequency differs (${GUEST_LABELS[otherPrefs.guestPreferences]})` : undefined
  );

  // 8. Cooking
  const cookScore =
    currentPrefs.cookingPreferences === otherPrefs.cookingPreferences
      ? 100
      : currentPrefs.cookingPreferences === 'both' || otherPrefs.cookingPreferences === 'both'
        ? 85
        : 60;
  pushDimension(
    WEIGHTS.cooking,
    cookScore,
    `${COOKING_LABELS[currentPrefs.cookingPreferences]} ↔ ${COOKING_LABELS[otherPrefs.cookingPreferences]}`,
    cookScore >= 85 ? `Smooth kitchen dynamics (${COOKING_LABELS[otherPrefs.cookingPreferences]})` : undefined
  );

  // 9. Pets
  const petScore = scoreHabitChoice(currentPrefs.petComfort, otherPrefs.petComfort, 25);
  pushDimension(
    WEIGHTS.pets,
    petScore,
    `${PET_LABELS[currentPrefs.petComfort]} ↔ ${PET_LABELS[otherPrefs.petComfort]}`,
    petScore >= 85 ? `Aligned on pets (${PET_LABELS[otherPrefs.petComfort]})` : undefined,
    petScore < 45 ? `Pet comfort mismatch (${PET_LABELS[otherPrefs.petComfort]})` : undefined
  );

  // 10. Daily habits & sharing (smoking, drinking, groceries, responsibilities, WFH)
  const smokeScore = scoreHabitChoice(currentPrefs.smoking, otherPrefs.smoking, 15);
  const drinkScore = scoreHabitChoice(currentPrefs.drinking, otherPrefs.drinking, 45);
  const groceryScore = scoreHabitChoice(currentPrefs.shareGroceries, otherPrefs.shareGroceries, 50);
  const respScore = scoreHabitChoice(currentPrefs.shareResponsibilities, otherPrefs.shareResponsibilities, 35);
  const wfhScore = scoreHabitChoice(currentPrefs.workFromHome, otherPrefs.workFromHome, 65);
  const habitsScore = Math.round(
    smokeScore * 0.35 + drinkScore * 0.15 + groceryScore * 0.15 + respScore * 0.25 + wfhScore * 0.1
  );

  pushDimension(
    WEIGHTS.habits,
    habitsScore,
    `${SMOKING_LABELS[otherPrefs.smoking]}, ${otherPrefs.shareResponsibilities === 'yes' ? 'shares chores' : 'independent chores'}`,
    smokeScore === 100 && currentPrefs.smoking === 'no' ? 'Both are non-smokers' : undefined,
    smokeScore < 40 ? `Smoking habit mismatch (${SMOKING_LABELS[otherPrefs.smoking]})` : undefined
  );

  // Weighted total
  const totalWeight = dimensions.reduce((acc, d) => acc + d.weight, 0);
  const weightedSum = dimensions.reduce((acc, d) => acc + d.score * d.weight, 0);
  let percentage = Math.round(weightedSum / totalWeight);

  if (hardExclusionReasons.length > 0) {
    percentage = Math.min(percentage, 38);
  }

  const { headline, vibeTag } = getHeadlineAndVibe(percentage, strengths.length, conflicts.length);

  return {
    percentage,
    headline,
    vibeTag,
    isHardExcluded: hardExclusionReasons.length > 0,
    hardExclusionReasons,
    strengths: strengths.slice(0, 5),
    conflicts: conflicts.slice(0, 4),
    dimensions,
  };
}
