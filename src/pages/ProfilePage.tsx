import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  MailCheck,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  UserX,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { calculateProfileCompletion } from '../utils/formatters';
import type {
  CleaningHabit,
  CookingHabit,
  Gender,
  GenderPreference,
  GuestPreference,
  HabitChoice,
  NoisePreference,
  PartyPreference,
  SleepSchedule,
  UserProfile,
  WakeSchedule,
} from '../types';

export function ProfilePage() {
  const { user, preferences, refreshUserData, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);

  const [name, setName] = useState('');
  const [age, setAge] = useState(23);
  const [gender, setGender] = useState<Gender>('Prefer not to say');
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [bio, setBio] = useState('');
  const [profileImage, setProfileImage] = useState('');

  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [showExactBudget, setShowExactBudget] = useState(true);
  const [discoverable, setDiscoverable] = useState(true);

  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [budgetMin, setBudgetMin] = useState(15000);
  const [budgetMax, setBudgetMax] = useState(20000);
  const [movingInDate, setMovingInDate] = useState('2027-01');
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('Any');
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule>('early_sleeper');
  const [wakeSchedule, setWakeSchedule] = useState<WakeSchedule>('early_morning');
  const [cleaningHabits, setCleaningHabits] = useState<CleaningHabit>('daily');
  const [partyPreferences, setPartyPreferences] = useState<PartyPreference>('occasionally');
  const [cookingPreferences, setCookingPreferences] = useState<CookingHabit>('both');
  const [noisePreferences, setNoisePreferences] = useState<NoisePreference>('quiet');
  const [guestPreferences, setGuestPreferences] = useState<GuestPreference>('occasionally');
  const [smoking, setSmoking] = useState<HabitChoice>('no');
  const [drinking, setDrinking] = useState<HabitChoice>('flexible');
  const [petComfort, setPetComfort] = useState<HabitChoice>('yes');
  const [excludeSmokers, setExcludeSmokers] = useState(false);
  const [requirePetFriendly, setRequirePetFriendly] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setAge(user.age);
    setGender(user.gender);
    setOccupation(user.occupation);
    setOrganization(user.organization || '');
    setBio(user.bio);
    setProfileImage(user.profileImage);
    setShowOnlineStatus(user.privacySettings.showOnlineStatus);
    setShowExactBudget(user.privacySettings.showExactBudget);
    setDiscoverable(user.privacySettings.discoverable);

    dataService.getBlockedUserIds(user.id).then(async (ids) => {
      const profiles = await Promise.all(ids.map((id) => dataService.getUserProfile(id)));
      setBlockedUsers(profiles.filter((p): p is UserProfile => Boolean(p)));
    });
  }, [user]);

  useEffect(() => {
    if (!preferences) return;
    setCity(preferences.city);
    setLocality(preferences.locality);
    setBudgetMin(preferences.budgetMin);
    setBudgetMax(preferences.budgetMax);
    setMovingInDate(preferences.movingInDate);
    setGenderPreference(preferences.genderPreference);
    setSleepSchedule(preferences.sleepSchedule);
    setWakeSchedule(preferences.wakeSchedule);
    setCleaningHabits(preferences.cleaningHabits);
    setPartyPreferences(preferences.partyPreferences);
    setCookingPreferences(preferences.cookingPreferences);
    setNoisePreferences(preferences.noisePreferences);
    setGuestPreferences(preferences.guestPreferences);
    setSmoking(preferences.smoking);
    setDrinking(preferences.drinking);
    setPetComfort(preferences.petComfort);
    setExcludeSmokers(Boolean(preferences.excludeSmokers));
    setRequirePetFriendly(Boolean(preferences.requirePetFriendly));
  }, [preferences]);

  if (!user) return null;

  const completion = calculateProfileCompletion(user, preferences);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await dataService.uploadProfilePhoto(user.id, file);
      setProfileImage(url);
      await dataService.saveUserProfile(user.id, { profileImage: url });
      await refreshUserData();
      showToast('Profile photo updated', undefined, 'success');
    } catch (err) {
      showToast('Upload failed', err instanceof Error ? err.message : undefined, 'error');
    }
  };

  const handleVerifyEmail = async () => {
    try {
      await dataService.resendVerificationEmail(user.id);
      await refreshUserData();
      showToast(
        dataService.isDevMode ? 'Email verified (Dev Mode)' : 'Verification email sent',
        dataService.isDevMode
          ? 'Your email verification badge is now active.'
          : 'Check your inbox to confirm your email address.',
        'success'
      );
    } catch (err) {
      showToast('Action failed', err instanceof Error ? err.message : undefined, 'error');
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || age < 18) {
      showToast('Invalid details', 'Name is required and age must be 18+.', 'error');
      return;
    }
    setSaving(true);
    try {
      await dataService.saveUserProfile(user.id, {
        name: name.trim(),
        age: Number(age),
        gender,
        occupation: occupation.trim(),
        organization: organization.trim(),
        bio: bio.trim(),
        profileImage,
        onboardingComplete: true,
        privacySettings: {
          showOnlineStatus,
          showExactBudget,
          discoverable,
        },
      });
      if (preferences || city.trim()) {
        await dataService.saveUserPreferences(user.id, {
          userId: user.id,
          city: city.trim(),
          locality: locality.trim(),
          preferredLocations: preferences?.preferredLocations?.length
            ? preferences.preferredLocations
            : [locality.trim()].filter(Boolean),
          budgetMin: Number(budgetMin),
          budgetMax: Math.max(Number(budgetMin), Number(budgetMax)),
          propertyType: preferences?.propertyType || 'Private Room in 2BHK/3BHK',
          movingInDate,
          leaseDuration: preferences?.leaseDuration || '11 months',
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
          shareGroceries: preferences?.shareGroceries || 'flexible',
          shareResponsibilities: preferences?.shareResponsibilities || 'yes',
          workFromHome: preferences?.workFromHome || 'flexible',
          excludeSmokers,
          requirePetFriendly,
          updatedAt: new Date().toISOString(),
        });
      }
      await refreshUserData();
      showToast('Profile saved', 'Compatibility scores will update automatically.', 'success');
    } catch (err) {
      showToast('Save failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (targetId: string) => {
    await dataService.unblockUser(user.id, targetId);
    setBlockedUsers((prev) => prev.filter((u) => u.id !== targetId));
    showToast('User unblocked', undefined, 'info');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await dataService.deleteAccount(user.id);
      await signOut();
      showToast('Account deleted', 'Your profile and personal data have been removed.', 'info');
      navigate('/');
    } catch (err) {
      showToast('Deletion failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setDeleting(false);
      setDeleteModalOpen(false);
    }
  };

  const fieldClass =
    'w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2.5 text-sm text-[#1F1718] focus:border-[#B8325D] focus:outline-none';

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
              Your Profile
            </h1>
            <p className="text-sm text-[#6E5A5C]">
              Keep your living preferences accurate for sharper flatmate matches.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <VerificationBadge status={user.verificationStatus} />
            <Link
              to="/safety"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] px-3.5 py-2 text-xs font-semibold text-[#1F1718] hover:bg-[#FFE8C4] transition"
            >
              <ShieldCheck className="h-4 w-4 text-[#B8325D]" />
              Identity Verification
            </Link>
          </div>
        </div>

        {/* Completion & Email Verification Banner */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span className="text-[#1F1718]">Profile Completion</span>
              <span className="font-mono font-bold text-[#B8325D]">{completion}%</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[#FFE8C4] overflow-hidden">
              <div
                className="h-full bg-[#B8325D] transition-all duration-300"
                style={{ width: `${completion}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-[#6E5A5C]">
              <span>Complete profiles get 3x more mutual matches</span>
              <Link to="/onboarding" className="font-semibold text-[#B8325D] hover:underline">
                Open 5-step wizard
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#1F1718] flex items-center gap-2">
                <MailCheck
                  className={`h-4 w-4 ${user.emailVerified ? 'text-emerald-700' : 'text-[#9C4221]'}`}
                />
                Email Status: {user.emailVerified ? 'Verified' : 'Pending verification'}
              </p>
              <p className="mt-1 text-xs text-[#6E5A5C]">{user.email}</p>
            </div>
            {!user.emailVerified ? (
              <button
                type="button"
                onClick={handleVerifyEmail}
                className="shrink-0 rounded-xl bg-[#1F1718] px-3.5 py-2 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729]"
              >
                Verify Email
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Confirmed
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveAll} className="space-y-6">
          {/* Basic Info Card */}
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={profileImage}
                  alt={name}
                  className="h-20 w-20 rounded-2xl object-cover border border-[#EBD0C8]"
                />
                <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1F1718] text-[#FFF4DE] shadow-lg">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#1F1718]">Basic Details</h2>
                <p className="text-xs text-[#6E5A5C]">Update your photo, occupation, and bio.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Age</label>
                <input
                  type="number"
                  min={18}
                  max={80}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className={fieldClass}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Occupation</label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">College / Company</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#6E5A5C] mb-1.5">Personal Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>

          {/* Location, Budget & Lifestyle Preferences */}
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sliders className="h-5 w-5 text-[#B8325D]" />
              <h2 className="font-display text-lg font-bold text-[#1F1718]">
                Location, Budget & Lifestyle
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Locality</label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Min Budget (₹)</label>
                <input
                  type="number"
                  step={1000}
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(Number(e.target.value))}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Max Budget (₹)</label>
                <input
                  type="number"
                  step={1000}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Sleeping Schedule</label>
                <select
                  value={sleepSchedule}
                  onChange={(e) => setSleepSchedule(e.target.value as SleepSchedule)}
                  className={fieldClass}
                >
                  <option value="early_sleeper">Early sleeper</option>
                  <option value="night_owl">Night owl</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Cleaning Habits</label>
                <select
                  value={cleaningHabits}
                  onChange={(e) => setCleaningHabits(e.target.value as CleaningHabit)}
                  className={fieldClass}
                >
                  <option value="daily">Daily cleaning</option>
                  <option value="weekly">Weekly cleaning</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Noise Preference</label>
                <select
                  value={noisePreferences}
                  onChange={(e) => setNoisePreferences(e.target.value as NoisePreference)}
                  className={fieldClass}
                >
                  <option value="quiet">Quiet environment</option>
                  <option value="moderate">Moderate noise</option>
                  <option value="social">Social environment</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Party Preferences</label>
                <select
                  value={partyPreferences}
                  onChange={(e) => setPartyPreferences(e.target.value as PartyPreference)}
                  className={fieldClass}
                >
                  <option value="never">Never</option>
                  <option value="occasionally">Occasionally</option>
                  <option value="frequently">Frequently</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Smoking</label>
                <select
                  value={smoking}
                  onChange={(e) => setSmoking(e.target.value as HabitChoice)}
                  className={fieldClass}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6E5A5C] mb-1.5">Pet Comfort</label>
                <select
                  value={petComfort}
                  onChange={(e) => setPetComfort(e.target.value as HabitChoice)}
                  className={fieldClass}
                >
                  <option value="yes">Pet friendly</option>
                  <option value="no">No pets</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-center gap-3 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 text-xs text-[#6E5A5C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeSmokers}
                  onChange={(e) => setExcludeSmokers(e.target.checked)}
                  className="h-4 w-4 accent-[#B8325D]"
                />
                Hard requirement: Non-smoking flatmates only
              </label>
              <label className="flex items-center gap-3 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 text-xs text-[#6E5A5C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePetFriendly}
                  onChange={(e) => setRequirePetFriendly(e.target.checked)}
                  className="h-4 w-4 accent-[#B8325D]"
                />
                Hard requirement: Pet-friendly flatmates only
              </label>
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1F1718]">Privacy Settings</h2>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 cursor-pointer">
                <span className="text-[#6E5A5C]">Appear in Flatmate Discovery</span>
                <input
                  type="checkbox"
                  checked={discoverable}
                  onChange={(e) => setDiscoverable(e.target.checked)}
                  className="h-4 w-4 accent-[#B8325D]"
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 cursor-pointer">
                <span className="text-[#6E5A5C]">Show online status in chat</span>
                <input
                  type="checkbox"
                  checked={showOnlineStatus}
                  onChange={(e) => setShowOnlineStatus(e.target.checked)}
                  className="h-4 w-4 accent-[#B8325D]"
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 cursor-pointer">
                <span className="text-[#6E5A5C]">Show exact rental budget range</span>
                <input
                  type="checkbox"
                  checked={showExactBudget}
                  onChange={(e) => setShowExactBudget(e.target.checked)}
                  className="h-4 w-4 accent-[#B8325D]"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#1F1718] px-6 py-3 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition disabled:opacity-60"
            >
              <Save className="h-4 w-4 text-[#FFCED8]" />
              {saving ? 'Saving Changes...' : 'Save Profile & Preferences'}
            </button>
          </div>
        </form>

        {/* Blocked Users */}
        {blockedUsers.length > 0 && (
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
            <h2 className="font-display text-lg font-bold text-[#1F1718] flex items-center gap-2">
              <UserX className="h-5 w-5 text-[#B8325D]" />
              Blocked Accounts
            </h2>
            <div className="mt-4 space-y-2">
              {blockedUsers.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={b.profileImage}
                      alt={b.name}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                    <span className="text-sm font-medium text-[#1F1718]">{b.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnblock(b.id)}
                    className="rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] px-3 py-1.5 text-xs text-[#6E5A5C] hover:text-[#1F1718]"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Danger Zone */}
        <div className="rounded-3xl border border-[#EFA8B8] bg-[#FFDDDD]/55 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#9F1239]">Delete Account</h2>
            <p className="text-xs text-[#6E5A5C] mt-1">
              Permanently remove your ROOMMATE profile, matches, and preference data.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-2xl border border-[#EFA8B8] bg-[#FFCED8] px-4 py-2.5 text-xs font-bold text-[#9F1239] hover:bg-[#B8325D] hover:text-white transition"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </div>

      <ConfirmModal
        open={deleteModalOpen}
        title="Delete your ROOMMATE account?"
        description="This action permanently removes your profile, preferences, matches, and shortlist. This cannot be undone."
        confirmLabel="Yes, Delete Account"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onClose={() => setDeleteModalOpen(false)}
      />
    </AppLayout>
  );
}
