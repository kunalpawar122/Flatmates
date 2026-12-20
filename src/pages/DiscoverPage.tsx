import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  Briefcase,
  Eye,
  Filter,
  Heart,
  LayoutGrid,
  Layers,
  MapPin,
  RotateCcw,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { FlatmateDetailModal } from '../components/FlatmateDetailModal';
import { MatchCelebrationModal } from '../components/MatchCelebrationModal';
import { UpgradeModal } from '../components/UpgradeModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { calculateMatchAnalysis } from '../services/matchingService';
import { formatBudgetRange } from '../utils/formatters';
import { getLifestyleBadges } from '../utils/labels';
import { hasActiveProSubscription } from '../utils/subscription';
import type {
  CleaningHabit,
  DiscoveryFilters,
  FlatmateCandidate,
  GenderPreference,
  HabitChoice,
  MatchAnalysis,
  MatchRecord,
  SleepSchedule,
  SwipeAction,
  UserProfile,
} from '../types';

interface ScoredCandidate {
  candidate: FlatmateCandidate;
  analysis: MatchAnalysis;
}

export function DiscoverPage() {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();

  const [candidates, setCandidates] = useState<FlatmateCandidate[]>([]);
  const [swipes, setSwipes] = useState<SwipeAction[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'deck' | 'grid'>('deck');
  const [showFilters, setShowFilters] = useState(false);
  const [includeHardExcluded, setIncludeHardExcluded] = useState(false);

  const [selectedItem, setSelectedItem] = useState<ScoredCandidate | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [celebration, setCelebration] = useState<{
    match: MatchRecord;
    otherUser: UserProfile;
  } | null>(null);

  const [filters, setFilters] = useState<DiscoveryFilters>({
    locationQuery: '',
    budgetMin: undefined,
    budgetMax: undefined,
    ageMin: undefined,
    ageMax: undefined,
    genderPreference: 'Any',
    occupationQuery: '',
    minCompatibility: 0,
    sleepSchedule: 'any',
    cleaningHabits: 'any',
    smoking: 'any',
    petComfort: 'any',
  });

  const loadDiscovery = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [cands, userSwipes, shortlist] = await Promise.all([
        dataService.listDiscoverableCandidates(user.id),
        dataService.getUserSwipes(user.id),
        dataService.getShortlistedIds(user.id),
      ]);
      setCandidates(cands.filter((c) => c.user.id !== user.id));
      setSwipes(userSwipes);
      setShortlistedIds(shortlist);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDiscovery();
  }, [loadDiscovery]);

  const swipedIds = useMemo(() => new Set(swipes.map((s) => s.receiverId)), [swipes]);

  const scoredList = useMemo<ScoredCandidate[]>(() => {
    if (!user || !preferences) return [];
    return candidates
      .filter((c) => c.user.id !== user.id)
      .filter((c) => !swipedIds.has(c.user.id))
      .map((candidate) => ({
        candidate,
        analysis: calculateMatchAnalysis(user, preferences, candidate),
      }))
      .filter(({ candidate, analysis }) => {
        if (!includeHardExcluded && analysis.isHardExcluded) return false;
        if (analysis.percentage < filters.minCompatibility) return false;
        if (filters.genderPreference !== 'Any' && candidate.user.gender !== filters.genderPreference) {
          return false;
        }
        if (filters.locationQuery.trim()) {
          const q = filters.locationQuery.trim().toLowerCase();
          const locText = `${candidate.preferences.city} ${candidate.preferences.locality} ${candidate.preferences.preferredLocations.join(' ')}`.toLowerCase();
          if (!locText.includes(q)) return false;
        }
        if (filters.occupationQuery.trim()) {
          const q = filters.occupationQuery.trim().toLowerCase();
          const occ = `${candidate.user.occupation} ${candidate.user.organization || ''}`.toLowerCase();
          if (!occ.includes(q)) return false;
        }
        if (filters.budgetMax && candidate.preferences.budgetMin > filters.budgetMax) return false;
        if (filters.budgetMin && candidate.preferences.budgetMax < filters.budgetMin) return false;
        if (filters.ageMin && candidate.user.age < filters.ageMin) return false;
        if (filters.ageMax && candidate.user.age > filters.ageMax) return false;
        if (
          filters.sleepSchedule &&
          filters.sleepSchedule !== 'any' &&
          candidate.preferences.sleepSchedule !== filters.sleepSchedule
        ) {
          return false;
        }
        if (
          filters.cleaningHabits &&
          filters.cleaningHabits !== 'any' &&
          candidate.preferences.cleaningHabits !== filters.cleaningHabits
        ) {
          return false;
        }
        if (filters.smoking && filters.smoking !== 'any' && candidate.preferences.smoking !== filters.smoking) {
          return false;
        }
        if (
          filters.petComfort &&
          filters.petComfort !== 'any' &&
          candidate.preferences.petComfort !== filters.petComfort
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.analysis.percentage - a.analysis.percentage);
  }, [user, preferences, candidates, swipedIds, filters, includeHardExcluded]);

  const handleSwipe = async (target: FlatmateCandidate, action: 'like' | 'pass') => {
    if (!user) return;
    if (action === 'like' && !hasActiveProSubscription(user)) {
      setUpgradeModalOpen(true);
      return;
    }
    const optimisticSwipe: SwipeAction = {
      id: `tmp_${target.user.id}`,
      senderId: user.id,
      receiverId: target.user.id,
      action,
      createdAt: new Date().toISOString(),
    };
    setSwipes((prev) => [...prev, optimisticSwipe]);

    try {
      const res = await dataService.recordSwipe(user.id, target.user.id, action);
      if (res.matched && res.match) {
        setCelebration({ match: res.match, otherUser: target.user });
      } else if (action === 'like') {
        showToast(
          `Liked ${target.user.name.split(' ')[0]}`,
          'If they like you back, you will match instantly.',
          'success'
        );
      }
    } catch (err) {
      showToast('Action failed', err instanceof Error ? err.message : undefined, 'error');
      loadDiscovery();
    }
  };

  const handleToggleShortlist = async (targetUserId: string) => {
    if (!user) return;
    const saved = await dataService.toggleShortlist(user.id, targetUserId);
    setShortlistedIds((prev) =>
      saved ? [...prev, targetUserId] : prev.filter((id) => id !== targetUserId)
    );
    showToast(saved ? 'Added to Shortlist' : 'Removed from Shortlist', undefined, 'info');
  };

  const handleReport = async (target: UserProfile) => {
    if (!user) return;
    await dataService.reportUser(
      user.id,
      target.id,
      'Suspicious or inappropriate profile',
      'Flagged during discovery review.'
    );
    showToast('Profile reported', 'Our safety team will review this account.', 'info');
  };

  const handleBlock = async (target: UserProfile) => {
    if (!user) return;
    await dataService.blockUser(user.id, target.id);
    setCandidates((prev) => prev.filter((c) => c.user.id !== target.id));
    setSelectedItem(null);
    showToast('User blocked', `${target.name} will no longer appear in your feed.`, 'info');
  };

  const resetFilters = () => {
    setFilters({
      locationQuery: '',
      budgetMin: undefined,
      budgetMax: undefined,
      ageMin: undefined,
      ageMax: undefined,
      genderPreference: 'Any',
      occupationQuery: '',
      minCompatibility: 0,
      sleepSchedule: 'any',
      cleaningHabits: 'any',
      smoking: 'any',
      petComfort: 'any',
    });
    setIncludeHardExcluded(false);
  };

  const topCard = scoredList[0];
  const filterInputClass =
    'w-full rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2 text-xs text-[#1F1718] focus:border-[#B8325D] focus:outline-none';

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
              Discover Flatmates
            </h1>
            <p className="text-sm text-[#6E5A5C]">
              Ranked by real weighted compatibility across lifestyle, budget & location.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition ${
                showFilters
                  ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718]'
                  : 'border-[#EBD0C8] bg-[#FFFBF2] text-[#1F1718] hover:bg-[#FFE8C4]'
              }`}
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>

            <div className="flex rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] p-1">
              <button
                type="button"
                onClick={() => setViewMode('deck')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  viewMode === 'deck' ? 'bg-[#FFCED8] text-[#1F1718]' : 'text-[#6E5A5C]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Deck
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  viewMode === 'grid' ? 'bg-[#FFCED8] text-[#1F1718]' : 'text-[#6E5A5C]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
            </div>
          </div>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 space-y-4 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Location</label>
                    <input
                      type="text"
                      value={filters.locationQuery}
                      onChange={(e) => setFilters({ ...filters, locationQuery: e.target.value })}
                      placeholder="City or locality..."
                      className={filterInputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Max Budget (₹)</label>
                    <input
                      type="number"
                      step={1000}
                      value={filters.budgetMax || ''}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          budgetMax: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="e.g. 22000"
                      className={filterInputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Occupation</label>
                    <input
                      type="text"
                      value={filters.occupationQuery}
                      onChange={(e) => setFilters({ ...filters, occupationQuery: e.target.value })}
                      placeholder="Engineer, Designer..."
                      className={filterInputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Gender</label>
                    <select
                      value={filters.genderPreference}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          genderPreference: e.target.value as GenderPreference,
                        })
                      }
                      className={filterInputClass}
                    >
                      <option value="Any">Any Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-binary">Non-binary</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Sleep Schedule</label>
                    <select
                      value={filters.sleepSchedule}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          sleepSchedule: e.target.value as SleepSchedule | 'any',
                        })
                      }
                      className={filterInputClass}
                    >
                      <option value="any">Any</option>
                      <option value="early_sleeper">Early sleeper</option>
                      <option value="night_owl">Night owl</option>
                      <option value="flexible">Flexible</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Cleaning</label>
                    <select
                      value={filters.cleaningHabits}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          cleaningHabits: e.target.value as CleaningHabit | 'any',
                        })
                      }
                      className={filterInputClass}
                    >
                      <option value="any">Any</option>
                      <option value="daily">Daily cleaning</option>
                      <option value="weekly">Weekly cleaning</option>
                      <option value="flexible">Flexible</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Smoking</label>
                    <select
                      value={filters.smoking}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          smoking: e.target.value as HabitChoice | 'any',
                        })
                      }
                      className={filterInputClass}
                    >
                      <option value="any">Any</option>
                      <option value="no">Non-smoker</option>
                      <option value="yes">Smoker</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">Age Range</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        placeholder="Min"
                        value={filters.ageMin || ''}
                        onChange={(e) =>
                          setFilters({
                            ...filters,
                            ageMin: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-1/2 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-2 text-xs text-[#1F1718]"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={filters.ageMax || ''}
                        onChange={(e) =>
                          setFilters({
                            ...filters,
                            ageMax: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-1/2 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-2 text-xs text-[#1F1718]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E5A5C] mb-1">
                      Min Compatibility:{' '}
                      <strong className="text-[#B8325D]">{filters.minCompatibility}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={5}
                      value={filters.minCompatibility}
                      onChange={(e) =>
                        setFilters({ ...filters, minCompatibility: Number(e.target.value) })
                      }
                      className="w-full accent-[#B8325D] mt-2"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs text-[#6E5A5C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeHardExcluded}
                      onChange={(e) => setIncludeHardExcluded(e.target.checked)}
                      className="h-4 w-4 accent-[#B8325D]"
                    />
                    Include profiles outside hard dealbreakers
                  </label>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8325D] hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        {loading ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-8 animate-pulse space-y-4">
            <div className="h-56 rounded-2xl bg-[#FFE8C4]" />
            <div className="h-6 w-2/3 rounded bg-[#FFDDDD]" />
            <div className="h-4 w-full rounded bg-[#FFF4DE]" />
          </div>
        ) : scoredList.length === 0 ? (
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-12 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-[#B8325D]" />
            <h2 className="mt-4 font-display text-xl font-bold text-[#1F1718]">
              You&apos;ve reviewed all current flatmates!
            </h2>
            <p className="mt-2 text-sm text-[#6E5A5C] max-w-md mx-auto">
              Adjust your discovery filters or check back as new verified flatmates join your city.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-5 py-2.5 text-xs font-semibold text-[#1F1718] hover:bg-[#FFE8C4]"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={loadDiscovery}
                className="rounded-2xl bg-[#1F1718] px-5 py-2.5 text-xs font-bold text-[#FFF4DE]"
              >
                Refresh Feed
              </button>
            </div>
          </div>
        ) : viewMode === 'deck' && topCard ? (
          /* Tinder-Style Card Deck */
          <div className="mx-auto max-w-md">
            <div className="mb-3 flex items-center justify-between text-xs text-[#6E5A5C]">
              <span>{scoredList.length} compatible flatmates in queue</span>
              <span className="font-mono font-semibold text-[#B8325D]">
                Drag card or tap actions
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={topCard.candidate.user.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x > 110) {
                    handleSwipe(topCard.candidate, 'like');
                  } else if (info.offset.x < -110) {
                    handleSwipe(topCard.candidate, 'pass');
                  }
                }}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -12 }}
                transition={{ duration: 0.25 }}
                className="cursor-grab active:cursor-grabbing rounded-[32px] border border-[#EFA8B8] bg-[#FFFBF2] overflow-hidden shadow-2xl glow-rose"
              >
                {/* Top Hero Image & Compatibility Pill */}
                <div className="relative h-72 bg-[#FFE8C4] overflow-hidden">
                  <img
                    src={topCard.candidate.user.profileImage}
                    alt={topCard.candidate.user.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1F1718]/75 via-[#1F1718]/10 to-transparent" />

                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <VerificationBadge status={topCard.candidate.user.verificationStatus} />
                    <div className="rounded-2xl border border-[#EFA8B8] bg-[#FFF4DE]/95 px-3.5 py-1.5 backdrop-blur-md shadow">
                      <span className="font-mono text-sm font-extrabold text-[#B8325D]">
                        {topCard.analysis.percentage}% Compatible
                      </span>
                    </div>
                  </div>

                  <div className="absolute bottom-4 left-5 right-5">
                    <h2 className="font-display text-2xl font-extrabold text-white">
                      {topCard.candidate.user.name}, {topCard.candidate.user.age}
                    </h2>
                    <p className="flex items-center gap-1.5 text-xs text-white/90 mt-0.5">
                      <Briefcase className="h-3.5 w-3.5 text-[#FFCED8]" />
                      {topCard.candidate.user.occupation}
                      {topCard.candidate.user.organization
                        ? ` • ${topCard.candidate.user.organization}`
                        : ''}
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#6E5A5C]">
                      <MapPin className="h-3.5 w-3.5 text-[#B8325D]" />
                      {topCard.candidate.preferences.locality}, {topCard.candidate.preferences.city}
                    </span>
                    {topCard.candidate.user.privacySettings.showExactBudget && (
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#1F1718]">
                        <Wallet className="h-3.5 w-3.5 text-[#B8325D]" />
                        {formatBudgetRange(
                          topCard.candidate.preferences.budgetMin,
                          topCard.candidate.preferences.budgetMax
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#1F1718]/90 line-clamp-2 leading-relaxed">
                    {topCard.candidate.user.bio}
                  </p>

                  {/* Headline & Lifestyle Badges */}
                  <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFDDDD]/55 px-3.5 py-2.5">
                    <p className="font-mono text-[11px] font-bold text-[#B8325D]">
                      {topCard.analysis.headline}
                    </p>
                    {topCard.analysis.strengths[0] && (
                      <p className="text-xs text-[#6E5A5C] mt-0.5">
                        ✓ {topCard.analysis.strengths[0]}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {getLifestyleBadges(topCard.candidate.preferences)
                      .slice(0, 4)
                      .map((badge) => (
                        <span
                          key={badge}
                          className="rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-1 text-[11px] font-medium text-[#1F1718]"
                        >
                          {badge}
                        </span>
                      ))}
                  </div>

                  {/* Deck Actions */}
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSwipe(topCard.candidate, 'pass')}
                      aria-label="Pass"
                      className="flex h-13 w-13 items-center justify-center rounded-full border border-[#EBD0C8] bg-[#FFF4DE] text-[#6E5A5C] hover:border-[#EFA8B8] hover:text-[#B8325D] transition"
                    >
                      <X className="h-6 w-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedItem(topCard)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[#EBD0C8] bg-[#FFE8C4]/70 py-3 text-xs font-bold text-[#1F1718] hover:bg-[#FFE8C4] transition"
                    >
                      <Eye className="h-4 w-4 text-[#B8325D]" />
                      View Full Profile
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleShortlist(topCard.candidate.user.id)}
                      aria-label="Shortlist"
                      className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
                        shortlistedIds.includes(topCard.candidate.user.id)
                          ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718]'
                          : 'border-[#EBD0C8] bg-[#FFF4DE] text-[#6E5A5C] hover:text-[#1F1718]'
                      }`}
                    >
                      <Bookmark className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwipe(topCard.candidate, 'like')}
                      aria-label="Like"
                      className="flex h-13 w-13 items-center justify-center rounded-full bg-[#1F1718] text-[#FFCED8] hover:bg-[#332729] shadow-lg transition"
                    >
                      <Heart className="h-6 w-6 fill-current" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          /* Grid View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {scoredList.map((item) => {
              const { candidate, analysis } = item;
              const isSaved = shortlistedIds.includes(candidate.user.id);
              return (
                <div
                  key={candidate.user.id}
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex flex-col justify-between hover:border-[#EFA8B8] transition shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={candidate.user.profileImage}
                          alt={candidate.user.name}
                          className="h-14 w-14 rounded-2xl object-cover border border-[#EBD0C8]"
                        />
                        <div>
                          <h3 className="font-display font-bold text-[#1F1718]">
                            {candidate.user.name}, {candidate.user.age}
                          </h3>
                          <p className="text-xs text-[#6E5A5C]">{candidate.user.occupation}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-2.5 py-1 font-mono text-xs font-bold text-[#1F1718]">
                        {analysis.percentage}%
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6E5A5C]">
                      <span>
                        {candidate.preferences.locality}, {candidate.preferences.city}
                      </span>
                      <span>•</span>
                      <span>
                        {formatBudgetRange(
                          candidate.preferences.budgetMin,
                          candidate.preferences.budgetMax
                        )}
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-[#1F1718]/85 line-clamp-2">
                      {candidate.user.bio}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {getLifestyleBadges(candidate.preferences)
                        .slice(0, 3)
                        .map((b) => (
                          <span
                            key={b}
                            className="rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-0.5 text-[11px] text-[#6E5A5C]"
                          >
                            {b}
                          </span>
                        ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-[#EBD0C8] pt-4">
                    <button
                      type="button"
                      onClick={() => handleSwipe(candidate, 'pass')}
                      className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2 text-xs text-[#6E5A5C] hover:text-[#B8325D]"
                    >
                      Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="flex-1 rounded-xl border border-[#EBD0C8] bg-[#FFE8C4]/70 py-2 text-xs font-semibold text-[#1F1718] hover:bg-[#FFE8C4]"
                    >
                      Inspect Match
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleShortlist(candidate.user.id)}
                      aria-label="Shortlist"
                      className={`rounded-xl border p-2 ${
                        isSaved
                          ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718]'
                          : 'border-[#EBD0C8] bg-[#FFF4DE] text-[#6E5A5C]'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwipe(candidate, 'like')}
                      className="rounded-xl bg-[#1F1718] px-3.5 py-2 text-xs font-bold text-[#FFF4DE]"
                    >
                      Like
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <FlatmateDetailModal
        candidate={selectedItem?.candidate || null}
        analysis={selectedItem?.analysis || null}
        isShortlisted={
          selectedItem ? shortlistedIds.includes(selectedItem.candidate.user.id) : false
        }
        onClose={() => setSelectedItem(null)}
        onLike={() => selectedItem && handleSwipe(selectedItem.candidate, 'like')}
        onPass={() => selectedItem && handleSwipe(selectedItem.candidate, 'pass')}
        onToggleShortlist={() =>
          selectedItem && handleToggleShortlist(selectedItem.candidate.user.id)
        }
        onReport={() => selectedItem && handleReport(selectedItem.candidate.user)}
        onBlock={() => selectedItem && handleBlock(selectedItem.candidate.user)}
      />

      <MatchCelebrationModal
        open={Boolean(celebration)}
        currentUser={user}
        matchedUser={celebration?.otherUser || null}
        match={celebration?.match || null}
        onClose={() => setCelebration(null)}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        reason="Sending Likes & creating Mutual Matches requires ROOMMATE Pro (₹200 / 30 days)."
        onClose={() => setUpgradeModalOpen(false)}
      />
    </AppLayout>
  );
}
