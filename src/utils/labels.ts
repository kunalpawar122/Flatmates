import type {
  CleaningHabit,
  CookingHabit,
  GuestPreference,
  HabitChoice,
  NoisePreference,
  PartyPreference,
  SleepSchedule,
  UserPreferences,
  WakeSchedule,
} from '../types';

export const SLEEP_LABELS: Record<SleepSchedule, string> = {
  early_sleeper: 'Early sleeper',
  night_owl: 'Night owl',
  flexible: 'Flexible sleeper',
};

export const WAKE_LABELS: Record<WakeSchedule, string> = {
  early_morning: 'Early morning',
  late_morning: 'Late morning',
  flexible: 'Flexible mornings',
};

export const PARTY_LABELS: Record<PartyPreference, string> = {
  never: 'No parties',
  occasionally: 'Occasional hangouts',
  frequently: 'Social & parties often',
};

export const CLEANING_LABELS: Record<CleaningHabit, string> = {
  daily: 'Daily cleaner',
  weekly: 'Weekly cleaner',
  flexible: 'Flexible cleaning',
};

export const COOKING_LABELS: Record<CookingHabit, string> = {
  cook_regularly: 'Cooks regularly',
  order_food: 'Orders food mostly',
  both: 'Cooks & orders',
};

export const NOISE_LABELS: Record<NoisePreference, string> = {
  quiet: 'Quiet environment',
  moderate: 'Moderate noise',
  social: 'Lively & social',
};

export const GUEST_LABELS: Record<GuestPreference, string> = {
  rarely: 'Rarely has guests',
  occasionally: 'Occasional guests',
  frequently: 'Frequent guests',
};

export const SMOKING_LABELS: Record<HabitChoice, string> = {
  no: 'Non-smoker',
  yes: 'Smoker',
  flexible: 'Smoke-flexible',
};

export const DRINKING_LABELS: Record<HabitChoice, string> = {
  no: 'Non-drinker',
  yes: 'Drinks socially',
  flexible: 'Drink-flexible',
};

export const PET_LABELS: Record<HabitChoice, string> = {
  yes: 'Pet friendly',
  no: 'No pets',
  flexible: 'Open to pets',
};

export function getLifestyleBadges(prefs: UserPreferences): string[] {
  return [
    CLEANING_LABELS[prefs.cleaningHabits],
    SLEEP_LABELS[prefs.sleepSchedule],
    SMOKING_LABELS[prefs.smoking],
    COOKING_LABELS[prefs.cookingPreferences],
    NOISE_LABELS[prefs.noisePreferences],
    PET_LABELS[prefs.petComfort],
  ];
}
