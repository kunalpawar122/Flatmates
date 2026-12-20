import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  MapPin,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { DevModeBanner } from '../components/DevModeBanner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { formatBudgetRange } from '../utils/formatters';
import { getLifestyleBadges } from '../utils/labels';
import type {
  CleaningHabit,
  CookingHabit,
  Gender,
  GenderPreference,
  GuestPreference,
  HabitChoice,
  LeaseDuration,
  NoisePreference,
  PartyPreference,
  PropertyType,
  SleepSchedule,
  UserPreferences,
  WakeSchedule,
} from '../types';

const STEPS = [
  'Basic Info',
  'Location & Budget',
  'Lifestyle',
  'Personal Habits',
  'Review & Publish',
];

function ChoicePills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#1F1718] mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
                active
                  ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718] shadow-sm'
                  : 'border-[#EBD0C8] bg-[#FFF4DE] text-[#6E5A5C] hover:text-[#1F1718] hover:bg-[#FFE8C4]/70'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function OnboardingPage() {
  const { user, preferences, refreshUserData } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Step 1
  const [name, setName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [age, setAge] = useState<number>(23);
  const [gender, setGender] = useState<Gender>('Prefer not to say');
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [bio, setBio] = useState('');

  // Step 2
  const [city, setCity] = useState('Bangalore');
  const [locality, setLocality] = useState('Koramangala');
  const [preferredLocationsText, setPreferredLocationsText] = useState('Koramangala, HSR Layout');
  const [budgetMin, setBudgetMin] = useState(15000);
  const [budgetMax, setBudgetMax] = useState(20000);
  const [propertyType, setPropertyType] = useState<PropertyType>('Private Room in 2BHK/3BHK');
  const [movingInDate, setMovingInDate] = useState('2027-01');
  const [leaseDuration, setLeaseDuration] = useState<LeaseDuration>('11 months');
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('Any');

  // Step 3
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule>('early_sleeper');
  const [wakeSchedule, setWakeSchedule] = useState<WakeSchedule>('early_morning');
  const [partyPreferences, setPartyPreferences] = useState<PartyPreference>('occasionally');
  const [cleaningHabits, setCleaningHabits] = useState<CleaningHabit>('daily');
  const [cookingPreferences, setCookingPreferences] = useState<CookingHabit>('both');
  const [noisePreferences, setNoisePreferences] = useState<NoisePreference>('quiet');
  const [guestPreferences, setGuestPreferences] = useState<GuestPreference>('occasionally');

  // Step 4
  const [smoking, setSmoking] = useState<HabitChoice>('no');
  const [drinking, setDrinking] = useState<HabitChoice>('flexible');
  const [petComfort, setPetComfort] = useState<HabitChoice>('yes');
  const [shareGroceries, setShareGroceries] = useState<HabitChoice>('flexible');
  const [shareResponsibilities, setShareResponsibilities] = useState<HabitChoice>('yes');
  const [workFromHome, setWorkFromHome] = useState<HabitChoice>('flexible');
  const [excludeSmokers, setExcludeSmokers] = useState(false);
  const [requirePetFriendly, setRequirePetFriendly] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setProfileImage(user.profileImage || '');
      setAge(user.age || 23);
      setGender(user.gender || 'Prefer not to say');
      setOccupation(user.occupation || '');
      setOrganization(user.organization || '');
      setBio(user.bio || '');
    }
    if (preferences) {
      setCity(preferences.city);
      setLocality(preferences.locality);
      setPreferredLocationsText(preferences.preferredLocations.join(', '));
      setBudgetMin(preferences.budgetMin);
      setBudgetMax(preferences.budgetMax);
      setPropertyType(preferences.propertyType);
      setMovingInDate(preferences.movingInDate);
      setLeaseDuration(preferences.leaseDuration);
      setGenderPreference(preferences.genderPreference);
      setSleepSchedule(preferences.sleepSchedule);
      setWakeSchedule(preferences.wakeSchedule);
      setPartyPreferences(preferences.partyPreferences);
      setCleaningHabits(preferences.cleaningHabits);
      setCookingPreferences(preferences.cookingPreferences);
      setNoisePreferences(preferences.noisePreferences);
      setGuestPreferences(preferences.guestPreferences);
      setSmoking(preferences.smoking);
      setDrinking(preferences.drinking);
      setPetComfort(preferences.petComfort);
      setShareGroceries(preferences.shareGroceries);
      setShareResponsibilities(preferences.shareResponsibilities);
      setWorkFromHome(preferences.workFromHome);
      setExcludeSmokers(Boolean(preferences.excludeSmokers));
      setRequirePetFriendly(Boolean(preferences.requirePetFriendly));
    }
  }, [user, preferences]);

  if (!user) return null;

  const buildPreferencesPayload = (): UserPreferences => ({
    userId: user.id,
    city: city.trim(),
    locality: locality.trim(),
    preferredLocations: preferredLocationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    budgetMin: Number(budgetMin),
    budgetMax: Math.max(Number(budgetMin), Number(budgetMax)),
    propertyType,
    movingInDate,
    leaseDuration,
    genderPreference,
    sleepSchedule,
    wakeSchedule,
    partyPreferences,
    cleaningHabits,
    cookingPreferences,
    noisePreferences,
    guestPreferences,
    smoking,
    drinking,
    petComfort,
    shareGroceries,
    shareResponsibilities,
    workFromHome,
    excludeSmokers,
    requirePetFriendly,
    updatedAt: new Date().toISOString(),
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image too large', 'Please pick an image smaller than 4 MB.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await dataService.uploadProfilePhoto(user.id, file);
      setProfileImage(url);
      showToast('Photo updated', undefined, 'success');
    } catch (err) {
      showToast('Upload failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validateCurrentStep = (): boolean => {
    if (step === 0) {
      if (!name.trim()) {
        showToast('Name required', 'Please enter your full name.', 'error');
        return false;
      }
      if (!age || age < 18 || age > 80) {
        showToast('Valid age required', 'You must be at least 18 years old.', 'error');
        return false;
      }
      if (!occupation.trim()) {
        showToast('Occupation required', 'Share what you do (e.g., Designer, Student).', 'error');
        return false;
      }
      if (bio.trim().length < 15) {
        showToast('Bio too short', 'Write at least 15 characters about your living style.', 'error');
        return false;
      }
    }
    if (step === 1) {
      if (!city.trim() || !locality.trim()) {
        showToast('Location required', 'Please specify your preferred city and locality.', 'error');
        return false;
      }
      if (budgetMin <= 0 || budgetMax < budgetMin) {
        showToast('Check budget range', 'Maximum budget must be at least minimum budget.', 'error');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      await dataService.saveUserProfile(user.id, {
        name: name.trim(),
        profileImage,
        age: Number(age),
        gender,
        occupation: occupation.trim(),
        organization: organization.trim(),
        bio: bio.trim(),
        onboardingComplete: true,
        isActive: true,
      });
      await dataService.saveUserPreferences(user.id, buildPreferencesPayload());
      await refreshUserData();
      showToast('Profile published!', 'Your compatibility engine is now live.', 'success');
      navigate('/discover', { replace: true });
    } catch (err) {
      showToast('Save failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSaving(false);
    }
  };

  const previewPrefs = buildPreferencesPayload();
  const previewBadges = getLifestyleBadges(previewPrefs);

  const inputClass =
    'w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 text-sm text-[#1F1718] placeholder-[#6E5A5C]/60 focus:border-[#B8325D] focus:outline-none';

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#1F1718] flex flex-col">
      <DevModeBanner />

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo to="/dashboard" size="sm" />
          <span className="font-mono text-xs font-bold text-[#B8325D]">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#6E5A5C] mb-2">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx < step && setStep(idx)}
                className={`transition ${
                  idx === step
                    ? 'text-[#B8325D] font-bold'
                    : idx < step
                      ? 'text-[#1F1718] font-semibold cursor-pointer'
                      : 'text-[#6E5A5C]/60 cursor-default'
                }`}
              >
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{idx + 1}</span>
              </button>
            ))}
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#FFE8C4] overflow-hidden border border-[#EBD0C8]">
            <motion.div
              className="h-full bg-gradient-to-r from-[#FFCED8] to-[#B8325D]"
              animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Step Content */}
        <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 sm:p-8 shadow-xl">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold">Basic Information</h2>
                  <p className="text-sm text-[#6E5A5C] mt-1">
                    Introduce yourself to future flatmates.
                  </p>
                </div>

                {/* Avatar Upload */}
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0">
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt={name}
                        className="h-20 w-20 rounded-2xl object-cover border border-[#EBD0C8]"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#FFE8C4] border border-[#EBD0C8]">
                        <UserIcon className="h-8 w-8 text-[#6E5A5C]" />
                      </div>
                    )}
                    <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1F1718] text-[#FFF4DE] shadow-lg hover:scale-105 transition">
                      <Camera className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="text-xs text-[#6E5A5C]">
                    <p className="font-semibold text-[#1F1718]">Profile Photo</p>
                    <p className="mt-0.5">
                      {uploadingPhoto
                        ? 'Uploading photo...'
                        : 'Upload a clear portrait (max 4 MB) or keep your generated avatar.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Full name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Age *
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={80}
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                </div>

                <ChoicePills<Gender>
                  label="Gender"
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Non-binary', label: 'Non-binary' },
                    { value: 'Prefer not to say', label: 'Prefer not to say' },
                  ]}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Occupation *
                    </label>
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="e.g. Product Designer, MBA Student"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      College or Company (optional)
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Swiggy, IIM Bangalore"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                    Short personal bio *
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your daily routine, hobbies, and what kind of home vibe you love..."
                    className={inputClass}
                  />
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold">Location & Budget</h2>
                  <p className="text-sm text-[#6E5A5C] mt-1">
                    Budget and location carry the highest weight in compatibility scoring.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Preferred city *
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bangalore"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Primary locality *
                    </label>
                    <input
                      type="text"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="Koramangala"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                    Other preferred locations (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={preferredLocationsText}
                    onChange={(e) => setPreferredLocationsText(e.target.value)}
                    placeholder="Koramangala, Indiranagar, HSR Layout"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Min monthly rent (₹)
                    </label>
                    <input
                      type="number"
                      step={1000}
                      min={3000}
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Max monthly rent (₹)
                    </label>
                    <input
                      type="number"
                      step={1000}
                      min={3000}
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                </div>

                <ChoicePills<PropertyType>
                  label="Preferred property type"
                  value={propertyType}
                  onChange={setPropertyType}
                  options={[
                    { value: 'Private Room in 2BHK/3BHK', label: 'Private Room in 2BHK/3BHK' },
                    { value: 'Shared Flat', label: 'Shared Flat' },
                    { value: 'Studio / 1BHK Split', label: 'Studio / 1BHK Split' },
                    { value: 'Co-living', label: 'Co-living' },
                  ]}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Moving-in month
                    </label>
                    <input
                      type="month"
                      value={movingInDate}
                      onChange={(e) => setMovingInDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                      Preferred lease duration
                    </label>
                    <select
                      value={leaseDuration}
                      onChange={(e) => setLeaseDuration(e.target.value as LeaseDuration)}
                      className={inputClass}
                    >
                      {['3 months', '6 months', '11 months', '12+ months', 'Flexible'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ChoicePills<GenderPreference>
                  label="Preferred flatmate gender"
                  value={genderPreference}
                  onChange={setGenderPreference}
                  options={[
                    { value: 'Any', label: 'Any' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Non-binary', label: 'Non-binary' },
                  ]}
                />
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold">Lifestyle Preferences</h2>
                  <p className="text-sm text-[#6E5A5C] mt-1">
                    Tell us how you live day-to-day so we match your real vibe.
                  </p>
                </div>

                <ChoicePills<SleepSchedule>
                  label="Sleeping schedule"
                  value={sleepSchedule}
                  onChange={setSleepSchedule}
                  options={[
                    { value: 'early_sleeper', label: 'Early sleeper' },
                    { value: 'night_owl', label: 'Night owl' },
                    { value: 'flexible', label: 'Flexible' },
                  ]}
                />

                <ChoicePills<WakeSchedule>
                  label="Wake-up schedule"
                  value={wakeSchedule}
                  onChange={setWakeSchedule}
                  options={[
                    { value: 'early_morning', label: 'Early morning' },
                    { value: 'late_morning', label: 'Late morning' },
                    { value: 'flexible', label: 'Flexible' },
                  ]}
                />

                <ChoicePills<PartyPreference>
                  label="Party preferences"
                  value={partyPreferences}
                  onChange={setPartyPreferences}
                  options={[
                    { value: 'never', label: 'Never' },
                    { value: 'occasionally', label: 'Occasionally' },
                    { value: 'frequently', label: 'Frequently' },
                  ]}
                />

                <ChoicePills<CleaningHabit>
                  label="Cleaning habits"
                  value={cleaningHabits}
                  onChange={setCleaningHabits}
                  options={[
                    { value: 'daily', label: 'Daily cleaning' },
                    { value: 'weekly', label: 'Weekly cleaning' },
                    { value: 'flexible', label: 'Flexible' },
                  ]}
                />

                <ChoicePills<CookingHabit>
                  label="Cooking & food"
                  value={cookingPreferences}
                  onChange={setCookingPreferences}
                  options={[
                    { value: 'cook_regularly', label: 'Cook regularly' },
                    { value: 'order_food', label: 'Order food' },
                    { value: 'both', label: 'Both' },
                  ]}
                />

                <ChoicePills<NoisePreference>
                  label="Noise preferences"
                  value={noisePreferences}
                  onChange={setNoisePreferences}
                  options={[
                    { value: 'quiet', label: 'Quiet environment' },
                    { value: 'moderate', label: 'Moderate noise' },
                    { value: 'social', label: 'Social environment' },
                  ]}
                />

                <ChoicePills<GuestPreference>
                  label="Guests over"
                  value={guestPreferences}
                  onChange={setGuestPreferences}
                  options={[
                    { value: 'rarely', label: 'Rarely' },
                    { value: 'occasionally', label: 'Occasionally' },
                    { value: 'frequently', label: 'Frequently' },
                  ]}
                />
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold">Personal Habits</h2>
                  <p className="text-sm text-[#6E5A5C] mt-1">
                    Pick what fits you best — &ldquo;Flexible&rdquo; is always an option.
                  </p>
                </div>

                {[
                  { label: 'Do you smoke?', val: smoking, set: setSmoking },
                  { label: 'Do you drink?', val: drinking, set: setDrinking },
                  { label: 'Are you comfortable with pets?', val: petComfort, set: setPetComfort },
                  {
                    label: 'Do you prefer sharing groceries?',
                    val: shareGroceries,
                    set: setShareGroceries,
                  },
                  {
                    label: 'Are you comfortable sharing household responsibilities?',
                    val: shareResponsibilities,
                    set: setShareResponsibilities,
                  },
                  { label: 'Do you work or study from home?', val: workFromHome, set: setWorkFromHome },
                ].map((q) => (
                  <ChoicePills<HabitChoice>
                    key={q.label}
                    label={q.label}
                    value={q.val}
                    onChange={q.set}
                    options={[
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                      { value: 'flexible', label: 'Flexible / Neutral' },
                    ]}
                  />
                ))}

                <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFE8C4]/55 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#1F1718]">Optional Hard Dealbreakers</p>
                  <label className="flex items-center gap-3 text-xs text-[#6E5A5C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={excludeSmokers}
                      onChange={(e) => setExcludeSmokers(e.target.checked)}
                      className="h-4 w-4 accent-[#B8325D]"
                    />
                    Strictly exclude profiles who smoke
                  </label>
                  <label className="flex items-center gap-3 text-xs text-[#6E5A5C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requirePetFriendly}
                      onChange={(e) => setRequirePetFriendly(e.target.checked)}
                      className="h-4 w-4 accent-[#B8325D]"
                    />
                    Strictly require pet-friendly flatmates
                  </label>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-2xl font-bold">Profile Preview</h2>
                    <p className="text-sm text-[#6E5A5C] mt-1">
                      Review how your card appears to compatible flatmates.
                    </p>
                  </div>
                  <Sparkles className="h-6 w-6 text-[#B8325D]" />
                </div>

                {/* Live Card Preview */}
                <div className="rounded-3xl border border-[#EFA8B8] bg-[#FFDDDD]/55 p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={profileImage}
                        alt={name}
                        className="h-16 w-16 rounded-2xl object-cover border border-[#EBD0C8]"
                      />
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#1F1718]">
                          {name}, {age}
                        </h3>
                        <p className="text-sm text-[#6E5A5C]">
                          {occupation}
                          {organization ? ` • ${organization}` : ''}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8325D]">
                          <MapPin className="h-3.5 w-3.5" />
                          {locality}, {city} • Budget: {formatBudgetRange(budgetMin, budgetMax)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] px-3 py-1.5 text-xs font-medium text-[#1F1718] hover:bg-[#FFE8C4]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>

                  <p className="mt-4 text-sm text-[#1F1718]/90 leading-relaxed">{bio}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {previewBadges.map((b) => (
                      <span
                        key={b}
                        className="rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-1 text-xs font-medium text-[#1F1718]"
                      >
                        {b}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-[#EFA8B8]/60 pt-4 text-xs text-[#6E5A5C]">
                    <div>
                      <span className="block text-[11px]">Property</span>
                      <span className="text-[#1F1718] font-semibold">{propertyType}</span>
                    </div>
                    <div>
                      <span className="block text-[11px]">Moving In</span>
                      <span className="text-[#1F1718] font-semibold">{movingInDate}</span>
                    </div>
                    <div>
                      <span className="block text-[11px]">Lease</span>
                      <span className="text-[#1F1718] font-semibold">{leaseDuration}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Step Jump */}
                <div className="flex flex-wrap gap-2">
                  {STEPS.slice(0, 4).map((s, idx) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStep(idx)}
                      className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-1.5 text-xs font-medium text-[#6E5A5C] hover:text-[#1F1718] transition"
                    >
                      Edit {s}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-[#EBD0C8] pt-6">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2.5 text-sm font-medium text-[#1F1718] hover:bg-[#FFE8C4] disabled:opacity-40 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1F1718] px-6 py-2.5 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FFCED8] border border-[#EFA8B8] px-6 py-2.5 text-sm font-bold text-[#1F1718] hover:bg-[#ffbfcd] transition disabled:opacity-60 shadow-md"
              >
                {saving ? 'Publishing...' : 'Publish & Discover Matches'}
                {saving ? <Check className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
