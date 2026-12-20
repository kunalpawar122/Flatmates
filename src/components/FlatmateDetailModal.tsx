import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  ShieldAlert,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { FlatmateCandidate, MatchAnalysis } from '../types';
import { formatBudgetRange } from '../utils/formatters';
import { getLifestyleBadges } from '../utils/labels';
import { VerificationBadge } from './ui/VerificationBadge';

interface FlatmateDetailModalProps {
  candidate: FlatmateCandidate | null;
  analysis: MatchAnalysis | null;
  isShortlisted?: boolean;
  onClose: () => void;
  onLike?: () => void;
  onPass?: () => void;
  onToggleShortlist?: () => void;
  onReport?: () => void;
  onBlock?: () => void;
  hideSwipeActions?: boolean;
}

export function FlatmateDetailModal({
  candidate,
  analysis,
  isShortlisted = false,
  onClose,
  onLike,
  onPass,
  onToggleShortlist,
  onReport,
  onBlock,
  hideSwipeActions = false,
}: FlatmateDetailModalProps) {
  if (!candidate || !analysis) return null;
  const { user, preferences } = candidate;
  const badges = getLifestyleBadges(preferences);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#1F1718]/45 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 sm:p-8 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-5 top-5 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] p-2 text-[#6E5A5C] hover:text-[#1F1718]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pr-10">
            <img
              src={user.profileImage}
              alt={user.name}
              className="h-24 w-24 rounded-3xl object-cover border border-[#EBD0C8]"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-[#1F1718]">
                  {user.name}, {user.age}
                </h2>
                <VerificationBadge status={user.verificationStatus} />
              </div>
              <p className="flex items-center gap-1.5 text-sm text-[#6E5A5C]">
                <Briefcase className="h-4 w-4 text-[#B8325D]" />
                {user.occupation}
                {user.organization ? ` at ${user.organization}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E5A5C]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#B8325D]" />
                  {preferences.locality}, {preferences.city}
                </span>
                {user.privacySettings.showExactBudget && (
                  <span className="inline-flex items-center gap-1">
                    <Wallet className="h-3.5 w-3.5 text-[#B8325D]" />
                    {formatBudgetRange(preferences.budgetMin, preferences.budgetMax)}/mo
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#9C4221]" />
                  Move-in: {preferences.movingInDate}
                </span>
              </div>
            </div>
          </div>

          {/* Compatibility Banner */}
          <div className="mt-6 rounded-2xl border border-[#EFA8B8] bg-[#FFDDDD]/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-2xl font-extrabold text-[#B8325D]">
                  {analysis.percentage}% MATCH
                </span>
                <p className="text-xs font-bold tracking-wider text-[#1F1718] mt-0.5">
                  {analysis.headline}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-3 py-1 text-xs font-bold text-[#1F1718]">
                <Sparkles className="h-3.5 w-3.5 text-[#B8325D]" />
                {analysis.vibeTag}
              </span>
            </div>

            {analysis.isHardExcluded && (
              <div className="mt-3 rounded-xl border border-[#EFA8B8] bg-[#FFF4DE] p-3 text-xs text-[#9F1239]">
                <strong>Hard Requirement Notice:</strong> {analysis.hardExclusionReasons.join(' • ')}
              </div>
            )}
          </div>

          {/* Bio & Lifestyle Badges */}
          <div className="mt-6 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E5A5C]">
                About {user.name.split(' ')[0]}
              </h3>
              <p className="mt-1.5 text-sm text-[#1F1718]/90 leading-relaxed">{user.bio}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {badges.map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-1 text-xs font-medium text-[#1F1718]"
                >
                  {b}
                </span>
              ))}
            </div>
          </div>

          {/* Strengths & Conflicts */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Why You&apos;re Compatible
              </h4>
              {analysis.strengths.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#1F1718]/85">
                  {analysis.strengths.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#6E5A5C]">
                  Moderate baseline overlap — chat to explore flexibility.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFE8C4]/55 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#B8325D]">
                <AlertTriangle className="h-4 w-4" />
                Potential Lifestyle Conflicts
              </h4>
              {analysis.conflicts.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#1F1718]/85">
                  {analysis.conflicts.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#6E5A5C]">
                  No major lifestyle conflicts detected.
                </p>
              )}
            </div>
          </div>

          {/* 10-Dimension Breakdown */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E5A5C] mb-3">
              Weighted Dimension Breakdown
            </h3>
            <div className="space-y-2.5">
              {analysis.dimensions.map((d) => (
                <div
                  key={d.key}
                  className="rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE]/70 px-4 py-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1F1718]">
                      {d.label}{' '}
                      <span className="text-[#6E5A5C] font-normal">({d.weight}% weight)</span>
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        d.status === 'aligned'
                          ? 'text-emerald-700'
                          : d.status === 'moderate'
                            ? 'text-[#9C4221]'
                            : 'text-[#B8325D]'
                      }`}
                    >
                      {d.score}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6E5A5C]">{d.summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBD0C8] pt-5">
            <div className="flex items-center gap-2">
              {onReport && (
                <button
                  type="button"
                  onClick={onReport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2 text-xs text-[#6E5A5C] hover:text-[#B8325D] transition"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
              {onBlock && (
                <button
                  type="button"
                  onClick={onBlock}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2 text-xs text-[#6E5A5C] hover:text-[#B8325D] transition"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Block
                </button>
              )}
            </div>

            {!hideSwipeActions && (
              <div className="flex items-center gap-2.5">
                {onToggleShortlist && (
                  <button
                    type="button"
                    onClick={onToggleShortlist}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      isShortlisted
                        ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718]'
                        : 'border-[#EBD0C8] bg-[#FFF4DE] text-[#1F1718] hover:bg-[#FFE8C4]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                  </button>
                )}
                {onPass && (
                  <button
                    type="button"
                    onClick={() => {
                      onPass();
                      onClose();
                    }}
                    className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2 text-xs font-semibold text-[#6E5A5C] hover:text-[#1F1718]"
                  >
                    Pass
                  </button>
                )}
                {onLike && (
                  <button
                    type="button"
                    onClick={() => {
                      onLike();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1718] px-5 py-2 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729]"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current text-[#FFCED8]" />
                    Like Flatmate
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
