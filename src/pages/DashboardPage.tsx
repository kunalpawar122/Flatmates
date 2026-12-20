import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Compass,
  Heart,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { calculateMatchAnalysis } from '../services/matchingService';
import {
  calculateProfileCompletion,
  formatBudgetRange,
  formatRelativeTime,
} from '../utils/formatters';
import type { FlatmateCandidate, MatchAnalysis, MatchRecord } from '../types';

export function DashboardPage() {
  const { user, preferences } = useAuth();
  const [recommended, setRecommended] = useState<
    { candidate: FlatmateCandidate; analysis: MatchAnalysis }[]
  >([]);
  const [matches, setMatches] = useState<
    { match: MatchRecord; other: FlatmateCandidate; analysis: MatchAnalysis }[]
  >([]);
  const [savedProfiles, setSavedProfiles] = useState<FlatmateCandidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !preferences) {
      setLoading(false);
      return;
    }

    let active = true;
    const loadDashboard = async () => {
      try {
        const [cands, shortlistIds] = await Promise.all([
          dataService.listDiscoverableCandidates(user.id),
          dataService.getShortlistedIds(user.id),
        ]);

        const scored = cands
          .filter((c) => c.user.id !== user.id)
          .map((candidate) => ({
            candidate,
            analysis: calculateMatchAnalysis(user, preferences, candidate),
          }))
          .filter((item) => !item.analysis.isHardExcluded)
          .sort((a, b) => b.analysis.percentage - a.analysis.percentage);

        if (active) {
          setRecommended(scored.slice(0, 3));
          setSavedProfiles(cands.filter((c) => shortlistIds.includes(c.user.id)));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();

    const unsub = dataService.subscribeMatches(user.id, async (matchList) => {
      const enriched = await Promise.all(
        matchList.map(async (m) => {
          const otherId = m.participants.find((p) => p !== user.id) || '';
          const [u, p] = await Promise.all([
            dataService.getUserProfile(otherId),
            dataService.getUserPreferences(otherId),
          ]);
          if (!u || !p) return null;
          const candidate = { user: u, preferences: p };
          return {
            match: m,
            other: candidate,
            analysis: calculateMatchAnalysis(user, preferences, candidate),
          };
        })
      );
      if (active) {
        setMatches(
          enriched.filter(
            (e): e is { match: MatchRecord; other: FlatmateCandidate; analysis: MatchAnalysis } =>
              Boolean(e)
          )
        );
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [user, preferences]);

  if (!user) return null;

  const completion = calculateProfileCompletion(user, preferences);
  const firstName = user.name.split(' ')[0];

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Welcome Hero */}
        <div className="rounded-[28px] border border-[#EFA8B8] bg-gradient-to-br from-[#FFDDDD] via-[#FFF4DE] to-[#FFE8C4] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-3 py-1 text-xs font-bold text-[#1F1718]">
                <Sparkles className="h-3.5 w-3.5 text-[#B8325D]" />
                Welcome back, {firstName}
              </span>
              <VerificationBadge status={user.verificationStatus} />
            </div>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-[#1F1718]">
              Your Flatmate Compatibility Hub
            </h1>
            <p className="mt-1.5 text-sm text-[#6E5A5C]">
              {preferences
                ? `Matching in ${preferences.locality}, ${preferences.city} • Budget ${formatBudgetRange(
                    preferences.budgetMin,
                    preferences.budgetMax
                  )}`
                : 'Complete your living preferences to unlock tailored matches.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#1F1718] px-5 py-3 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition shadow-md"
            >
              <Compass className="h-4 w-4 text-[#FFCED8]" />
              Discover Flatmates
            </Link>
            {user.verificationStatus !== 'verified' && (
              <Link
                to="/safety"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] px-4 py-3 text-sm font-semibold text-[#1F1718] hover:bg-[#FFE8C4] transition"
              >
                <ShieldCheck className="h-4 w-4 text-[#B8325D]" />
                Verify ID
              </Link>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <p className="text-xs text-[#6E5A5C]">Profile Completion</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#B8325D]">{completion}%</p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#FFE8C4] overflow-hidden">
              <div className="h-full bg-[#B8325D]" style={{ width: `${completion}%` }} />
            </div>
          </div>

          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <p className="text-xs text-[#6E5A5C]">Mutual Matches</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#1F1718]">{matches.length}</p>
            <Link to="/matches" className="mt-2 inline-block text-xs font-semibold text-[#B8325D] hover:underline">
              View matches →
            </Link>
          </div>

          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <p className="text-xs text-[#6E5A5C]">Saved Shortlist</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#1F1718]">{savedProfiles.length}</p>
            <Link to="/matches" className="mt-2 inline-block text-xs text-[#6E5A5C] hover:text-[#1F1718]">
              Compare saved →
            </Link>
          </div>

          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <p className="text-xs text-[#6E5A5C]">Trust Status</p>
            <p className="mt-2 text-lg font-bold capitalize text-[#1F1718]">
              {user.verificationStatus}
            </p>
            <Link to="/safety" className="mt-2 inline-block text-xs font-semibold text-[#B8325D] hover:underline">
              Safety center →
            </Link>
          </div>
        </div>

        {/* Recommended Flatmates */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1F1718]">
                Top Recommended Flatmates
              </h2>
              <p className="text-xs text-[#6E5A5C]">
                Highest weighted lifestyle & budget scores right now.
              </p>
            </div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#B8325D] hover:underline"
            >
              Open full deck <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] animate-pulse"
                />
              ))}
            </div>
          ) : recommended.length === 0 ? (
            <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-8 text-center text-sm text-[#6E5A5C]">
              No active recommendations yet. Update your city or filters in Profile or Discover.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommended.map(({ candidate, analysis }) => (
                <Link
                  key={candidate.user.id}
                  to="/discover"
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 hover:border-[#EFA8B8] hover:bg-[#FFDDDD]/35 transition flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={candidate.user.profileImage}
                          alt={candidate.user.name}
                          className="h-12 w-12 rounded-2xl object-cover border border-[#EBD0C8]"
                        />
                        <div>
                          <p className="font-display font-bold text-[#1F1718]">
                            {candidate.user.name}, {candidate.user.age}
                          </p>
                          <p className="text-xs text-[#6E5A5C]">{candidate.user.occupation}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-2.5 py-1 font-mono text-xs font-bold text-[#1F1718]">
                        {analysis.percentage}%
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-[#6E5A5C]">
                      {candidate.preferences.locality}, {candidate.preferences.city} •{' '}
                      {formatBudgetRange(
                        candidate.preferences.budgetMin,
                        candidate.preferences.budgetMax
                      )}
                    </p>
                    <p className="mt-2 text-xs text-[#1F1718]/85 line-clamp-2">
                      {analysis.strengths[0] || analysis.headline}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* New Matches & Recent Conversations + Saved Profiles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#1F1718] flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-[#B8325D]" />
                Recent Conversations & Matches
              </h2>
              <Link to="/chats" className="text-xs font-semibold text-[#B8325D] hover:underline">
                All chats
              </Link>
            </div>

            {matches.length === 0 ? (
              <div className="py-8 text-center">
                <Heart className="mx-auto h-8 w-8 text-[#6E5A5C]" />
                <p className="mt-2 text-sm text-[#6E5A5C]">
                  Like flatmates in Discover to start your first match conversation.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.slice(0, 4).map(({ match, other, analysis }) => (
                  <Link
                    key={match.id}
                    to={`/chats?matchId=${match.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] p-3.5 hover:bg-[#FFDDDD]/50 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={other.user.profileImage}
                        alt={other.user.name}
                        className="h-11 w-11 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1F1718] truncate">
                          {other.user.name}{' '}
                          <span className="font-mono text-xs text-[#B8325D]">
                            • {analysis.percentage}%
                          </span>
                        </p>
                        <p className="text-xs text-[#6E5A5C] truncate">
                          {match.lastMessageText || 'New match — start chatting!'}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#6E5A5C]">
                      {formatRelativeTime(match.lastMessageAt || match.createdAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#1F1718] flex items-center gap-2">
                <Bookmark className="h-5 w-5 text-[#B8325D]" />
                Saved Profiles
              </h2>
              <Link to="/matches" className="text-xs text-[#6E5A5C] hover:text-[#1F1718]">
                Manage
              </Link>
            </div>

            {savedProfiles.length === 0 ? (
              <div className="py-8 text-center">
                <UserCheck className="mx-auto h-8 w-8 text-[#6E5A5C]" />
                <p className="mt-2 text-xs text-[#6E5A5C]">
                  Bookmark candidates in Discover to keep them handy here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedProfiles.slice(0, 4).map((c) => (
                  <Link
                    key={c.user.id}
                    to="/matches"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] p-3 hover:bg-[#FFE8C4]/65 transition"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={c.user.profileImage}
                        alt={c.user.name}
                        className="h-10 w-10 rounded-xl object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1F1718]">
                          {c.user.name}, {c.user.age}
                        </p>
                        <p className="text-xs text-[#6E5A5C]">
                          {c.preferences.locality}, {c.preferences.city}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#6E5A5C]" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
