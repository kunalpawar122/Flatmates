export type Gender = 'Male' | 'Female' | 'Non-binary' | 'Prefer not to say';
export type GenderPreference = 'Any' | 'Male' | 'Female' | 'Non-binary';

export type SleepSchedule = 'early_sleeper' | 'night_owl' | 'flexible';
export type WakeSchedule = 'early_morning' | 'late_morning' | 'flexible';
export type PartyPreference = 'never' | 'occasionally' | 'frequently';
export type CleaningHabit = 'daily' | 'weekly' | 'flexible';
export type CookingHabit = 'cook_regularly' | 'order_food' | 'both';
export type NoisePreference = 'quiet' | 'moderate' | 'social';
export type GuestPreference = 'rarely' | 'occasionally' | 'frequently';

export type HabitChoice = 'yes' | 'no' | 'flexible';
export type PropertyType = 'Shared Flat' | 'Private Room in 2BHK/3BHK' | 'Studio / 1BHK Split' | 'Co-living';
export type LeaseDuration = '3 months' | '6 months' | '11 months' | '12+ months' | 'Flexible';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type VerificationDocType = 'Aadhaar / National ID' | 'Passport' | 'Driver License' | 'Work / University ID';

export type SubscriptionPlan = 'free' | 'pro';

export interface SubscriptionInfo {
  plan: SubscriptionPlan;
  status: 'active' | 'expired' | 'none';
  priceInr: number;
  provider?: 'razorpay' | 'dev_test';
  lastPaymentId?: string;
  lastOrderId?: string;
  startedAt?: string;
  expiresAt?: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountInr: number;
  currency: 'INR';
  plan: 'pro';
  provider: 'razorpay' | 'dev_test';
  orderId: string;
  paymentId: string;
  status: 'paid' | 'failed';
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  role: 'user' | 'admin';
  name: string;
  profileImage: string;
  age: number;
  gender: Gender;
  occupation: string;
  organization?: string;
  bio: string;
  onboardingComplete: boolean;
  isActive: boolean;
  isSuspended?: boolean;
  verificationStatus: VerificationStatus;
  subscription?: SubscriptionInfo;
  privacySettings: {
    showOnlineStatus: boolean;
    showExactBudget: boolean;
    discoverable: boolean;
  };
  onlineAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  city: string;
  locality: string;
  preferredLocations: string[];
  budgetMin: number;
  budgetMax: number;
  propertyType: PropertyType;
  movingInDate: string;
  leaseDuration: LeaseDuration;
  genderPreference: GenderPreference;

  // Lifestyle Preferences (Step 3)
  sleepSchedule: SleepSchedule;
  wakeSchedule: WakeSchedule;
  partyPreferences: PartyPreference;
  cleaningHabits: CleaningHabit;
  cookingPreferences: CookingHabit;
  noisePreferences: NoisePreference;
  guestPreferences: GuestPreference;

  // Personal Habits (Step 4) - allow flexible options
  smoking: HabitChoice;
  drinking: HabitChoice;
  petComfort: HabitChoice;
  shareGroceries: HabitChoice;
  shareResponsibilities: HabitChoice;
  workFromHome: HabitChoice;

  // Hard dealbreakers (optional)
  excludeSmokers?: boolean;
  requirePetFriendly?: boolean;
  updatedAt: string;
}

export interface FlatmateCandidate {
  user: UserProfile;
  preferences: UserPreferences;
}

export interface CompatibilityDimension {
  key: string;
  label: string;
  score: number; // 0..100
  weight: number;
  status: 'aligned' | 'moderate' | 'conflict';
  summary: string;
}

export interface MatchAnalysis {
  percentage: number;
  headline: string;
  vibeTag: string;
  isHardExcluded: boolean;
  hardExclusionReasons: string[];
  strengths: string[];
  conflicts: string[];
  dimensions: CompatibilityDimension[];
}

export interface SwipeAction {
  id: string;
  senderId: string;
  receiverId: string;
  action: 'like' | 'pass';
  createdAt: string;
}

export interface ShortlistEntry {
  id: string;
  userId: string;
  targetUserId: string;
  createdAt: string;
}

export interface MatchRecord {
  id: string;
  userOneId: string;
  userTwoId: string;
  participants: string[];
  compatibilityScore: number;
  vibeTag: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  readBy: string[];
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  documentType: VerificationDocType;
  documentReference: string;
  documentPreviewUrl?: string;
  status: VerificationStatus;
  reviewerNotes?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  createdAt: string;
  reviewedAt?: string;
}

export interface BlockRecord {
  id: string;
  blockerId: string;
  blockedUserId: string;
  createdAt: string;
}

export interface MeetChecklistState {
  matchId: string;
  userId: string;
  metInPublic: boolean;
  discussedRentAndDeposit: boolean;
  visitedProperty: boolean;
  discussedResponsibilities: boolean;
  confirmedAgreement: boolean;
  updatedAt: string;
}

export interface DiscoveryFilters {
  locationQuery: string;
  budgetMin?: number;
  budgetMax?: number;
  ageMin?: number;
  ageMax?: number;
  genderPreference: GenderPreference;
  occupationQuery: string;
  minCompatibility: number;
  sleepSchedule?: SleepSchedule | 'any';
  cleaningHabits?: CleaningHabit | 'any';
  smoking?: HabitChoice | 'any';
  petComfort?: HabitChoice | 'any';
}
