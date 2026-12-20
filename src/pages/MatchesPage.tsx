import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Heart, MapPin, MessageCircle, Sparkles, UserCheck } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { FlatmateDetailModal } from '../components/FlatmateDetailModal';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { calculateMatchAnalysis } from '../services/matchingService';
import { formatBudgetRange, formatRelativeTime } from '../utils/formatters';
import type { FlatmateCandidate, MatchAnalysis, MatchRecord } from '../types';

interface EnrichedMatch {
  match: MatchRecord;
  other: FlatmateCandidate;
  analysis: MatchAnalysis;
}

export function MatchesPage() {
  const { user, preferences } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'matches' | 'shortlist'>('matches');
  const [enrichedMatches, setEnrichedMatches] = useState<EnrichedMatch[]>([]);
  const [shortlisted, setShortlisted] = useState<
    { candidate: FlatmateCandidate; analysis: MatchAnalysis }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [inspectItem, setInspectItem] = useState<{
    candidate: FlatmateCandidate;
    analysis: MatchAnalysis;
    isMatch: boolean;
  } | null>(null);

  useEffect(() => {
    if (!user || !preferences) return;

    const unsub = dataService.subscribeMatches(user.id, async (matches) => {
      try {
        const enriched = await Promise.all(
          matches.map(async (m) => {
            const otherId = m.participants.find((p) => p !== user.id) || '';
            const [otherUser, otherPrefs] = await Promise.all([
              dataService.getUserProfile(otherId),
              dataService.getUserPreferences(otherId),
            ]);
            if (!otherUser || !otherPrefs) return null;
            const candidate = { user: otherUser, preferences: otherPrefs };
            const analysis = calculateMatchAnalysis(user, preferences, candidate);
            return { match: m, other: candidate, analysis };
          })
        );
        setEnrichedMatches(enriched.filter((e): e is EnrichedMatch => Boolean(e)));

        const shortlistIds = await dataService.getShortlistedIds(user.id);
        const shortlistItems = await Promise.all(
          shortlistIds.map(async (id) => {
            const [u, p] = await Promise.all([
              dataService.getUserProfile(id),
              dataService.getUserPreferences(id),
            ]);
            if (!u || !p) return null;
            const candidate = { user: u, preferences: p };
            return {
              candidate,
              analysis: calculateMatchAnalysis(user, preferences, candidate),
            };
          })
        );
        setShortlisted(
          shortlistItems.filter(
            (i): i is { candidate: FlatmateCandidate; analysis: MatchAnalysis } => Boolean(i)
          )
        );
      } finally {
        setLoading(false);
      }
    });

    return unsub;
  }, [user, preferences]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
              Matches & Shortlist
            </h1>
            <p className="text-sm text-[#6E5A5C]">
              Mutual flatmate matches and profiles you saved for later.
            </p>
          </div>

          <div className="flex rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('matches')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === 'matches' ? 'bg-[#FFCED8] text-[#1F1718]' : 'text-[#6E5A5C]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              Mutual Matches ({enrichedMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('shortlist')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === 'shortlist' ? 'bg-[#FFCED8] text-[#1F1718]' : 'text-[#6E5A5C]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Shortlisted ({shortlisted.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] animate-pulse"
              />
            ))}
          </div>
        ) : tab === 'matches' ? (
          enrichedMatches.length === 0 ? (
            <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-12 text-center">
              <UserCheck className="mx-auto h-10 w-10 text-[#B8325D]" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#1F1718]">
                No mutual matches yet
              </h2>
              <p className="mt-2 text-sm text-[#6E5A5C]">
                Swipe through compatible flatmates in Discover — when you both like each other,
                they appear here.
              </p>
              <Link
                to="/discover"
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#1F1718] px-5 py-2.5 text-xs font-bold text-[#FFF4DE]"
              >
                <Sparkles className="h-4 w-4 text-[#FFCED8]" />
                Explore Discover
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {enrichedMatches.map(({ match, other, analysis }) => (
                <div
                  key={match.id}
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex flex-col justify-between hover:border-[#EFA8B8] transition shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={other.user.profileImage}
                        alt={other.user.name}
                        className="h-16 w-16 rounded-2xl object-cover border border-[#EBD0C8]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-[#1F1718]">
                            {other.user.name}, {other.user.age}
                          </h3>
                          <VerificationBadge status={other.user.verificationStatus} compact />
                        </div>
                        <p className="text-xs text-[#6E5A5C]">{other.user.occupation}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#6E5A5C]">
                          <MapPin className="h-3.5 w-3.5 text-[#B8325D]" />
                          {other.preferences.locality}, {other.preferences.city} •{' '}
                          {formatBudgetRange(
                            other.preferences.budgetMin,
                            other.preferences.budgetMax
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-block rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-3 py-1 font-mono text-xs font-bold text-[#1F1718]">
                        {analysis.percentage}% MATCH
                      </span>
                      <p className="mt-1 text-[11px] text-[#6E5A5C]">
                        Matched {formatRelativeTime(match.createdAt)}
                      </p>
                    </div>
                  </div>

                  {match.lastMessageText && (
                    <div className="mt-4 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-3.5 py-2.5 text-xs text-[#6E5A5C] truncate">
                      &ldquo;{match.lastMessageText}&rdquo;
                    </div>
                  )}

                  <div className="mt-5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectItem({ candidate: other, analysis, isMatch: true })
                      }
                      className="rounded-2xl border border-[#EBD0C8] bg-[#FFE8C4]/65 px-4 py-2.5 text-xs font-semibold text-[#1F1718] hover:bg-[#FFE8C4]"
                    >
                      Compatibility
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/chats?matchId=${match.id}`)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1F1718] py-2.5 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729]"
                    >
                      <MessageCircle className="h-4 w-4 text-[#FFCED8]" />
                      Open Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : shortlisted.length === 0 ? (
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-[#6E5A5C]" />
            <h2 className="mt-4 font-display text-xl font-bold text-[#1F1718]">
              No shortlisted profiles
            </h2>
            <p className="mt-2 text-sm text-[#6E5A5C]">
              Bookmark promising flatmates in Discover to compare them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shortlisted.map(({ candidate, analysis }) => (
              <div
                key={candidate.user.id}
                className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={candidate.user.profileImage}
                      alt={candidate.user.name}
                      className="h-12 w-12 rounded-2xl object-cover border border-[#EBD0C8]"
                    />
                    <div>
                      <h3 className="font-display font-bold text-[#1F1718]">
                        {candidate.user.name}, {candidate.user.age}
                      </h3>
                      <p className="text-xs text-[#6E5A5C]">
                        {candidate.preferences.locality}, {candidate.preferences.city}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#B8325D]">
                    {analysis.percentage}%
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setInspectItem({ candidate, analysis, isMatch: false })
                    }
                    className="flex-1 rounded-xl border border-[#EBD0C8] bg-[#FFE8C4]/70 py-2 text-xs font-semibold text-[#1F1718]"
                  >
                    View Profile
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <FlatmateDetailModal
        candidate={inspectItem?.candidate || null}
        analysis={inspectItem?.analysis || null}
        hideSwipeActions={inspectItem?.isMatch}
        onClose={() => setInspectItem(null)}
      />
    </AppLayout>
  );
}
