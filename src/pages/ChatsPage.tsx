import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckSquare,
  Flag,
  MapPin,
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { UpgradeModal } from '../components/UpgradeModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { calculateMatchAnalysis } from '../services/matchingService';
import {
  formatBudgetRange,
  formatMessageTime,
  formatRelativeTime,
  isUserOnline,
} from '../utils/formatters';
import { hasActiveProSubscription } from '../utils/subscription';
import type {
  ChatMessage,
  FlatmateCandidate,
  MatchAnalysis,
  MatchRecord,
  MeetChecklistState,
} from '../types';

interface MatchConversation {
  match: MatchRecord;
  other: FlatmateCandidate;
  analysis: MatchAnalysis;
}

const STARTERS = [
  'Hey! Excited about our match. Are you free for a quick intro call this week?',
  'What move-in date and deposit range are you targeting?',
  'How do you usually split chores and groceries with flatmates?',
];

export function ChatsPage() {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedMatchId = searchParams.get('matchId');

  const [conversations, setConversations] = useState<MatchConversation[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [activeMatchId, setActiveMatchId] = useState<string | null>(requestedMatchId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfilePanel, setShowProfilePanel] = useState(true);
  const [checklist, setChecklist] = useState<MeetChecklistState | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate messages');
  const [reportDetails, setReportDetails] = useState('');
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const isPro = hasActiveProSubscription(user);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !preferences) return;
    const unsub = dataService.subscribeMatches(user.id, async (matches) => {
      const items = await Promise.all(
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
      const valid = items.filter((i): i is MatchConversation => Boolean(i));
      setConversations(valid);
      const counts = await dataService.getUnreadCounts(user.id);
      setUnreadCounts(counts);

      if (!activeMatchId && valid.length > 0 && window.innerWidth >= 768) {
        setActiveMatchId(valid[0].match.id);
      }
    });
    return unsub;
  }, [user, preferences, activeMatchId]);

  useEffect(() => {
    if (requestedMatchId) {
      setActiveMatchId(requestedMatchId);
    }
  }, [requestedMatchId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.match.id === activeMatchId) || null,
    [conversations, activeMatchId]
  );

  useEffect(() => {
    if (!activeMatchId || !user) {
      setMessages([]);
      return;
    }

    const unsub = dataService.subscribeMessages(activeMatchId, (msgs) => {
      setMessages(msgs);
      dataService.markMatchMessagesRead(activeMatchId, user.id).then(async () => {
        const counts = await dataService.getUnreadCounts(user.id);
        setUnreadCounts(counts);
      });
    });

    dataService.getMeetChecklist(activeMatchId, user.id).then(setChecklist);

    return unsub;
  }, [activeMatchId, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e?: React.FormEvent, preset?: string) => {
    e?.preventDefault();
    if (!user || !activeMatchId) return;
    if (!hasActiveProSubscription(user)) {
      setUpgradeModalOpen(true);
      return;
    }
    const text = (preset ?? draft).trim();
    if (!text) return;
    setSending(true);
    try {
      await dataService.sendMessage(activeMatchId, user.id, text);
      if (!preset) setDraft('');
    } catch (err) {
      showToast('Failed to send', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleChecklistToggle = async (
    field: keyof Omit<MeetChecklistState, 'matchId' | 'userId' | 'updatedAt'>
  ) => {
    if (!checklist) return;
    const updated: MeetChecklistState = {
      ...checklist,
      [field]: !checklist[field],
      updatedAt: new Date().toISOString(),
    };
    setChecklist(updated);
    await dataService.saveMeetChecklist(updated);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeConv) return;
    await dataService.reportUser(
      user.id,
      activeConv.other.user.id,
      reportReason,
      reportDetails || 'Reported from conversation.'
    );
    setReportModalOpen(false);
    setReportDetails('');
    showToast('Report submitted', 'Our safety moderators will review this chat.', 'info');
  };

  const handleConfirmBlock = async () => {
    if (!user || !activeConv) return;
    await dataService.blockUser(user.id, activeConv.other.user.id);
    setBlockModalOpen(false);
    setActiveMatchId(null);
    setSearchParams({});
    showToast('User blocked', `${activeConv.other.user.name} has been blocked.`, 'info');
  };

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-11rem)] md:h-[calc(100vh-5rem)] rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] overflow-hidden shadow-lg">
        {/* Conversations Sidebar */}
        <div
          className={`${
            activeConv ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 shrink-0 flex-col border-r border-[#EBD0C8] bg-[#FFFBF2]`}
        >
          <div className="border-b border-[#EBD0C8] bg-[#FFE8C4]/45 px-5 py-4">
            <h1 className="font-display text-lg font-bold text-[#1F1718]">Messages</h1>
            <p className="text-xs text-[#6E5A5C]">
              Chat first, verify habits, and plan a flat visit.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EBD0C8]/70">
            {conversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="mx-auto h-9 w-9 text-[#6E5A5C]" />
                <p className="mt-3 text-sm font-semibold text-[#1F1718]">No conversations yet</p>
                <p className="mt-1 text-xs text-[#6E5A5C]">
                  Match with flatmates in Discover to start chatting in real time.
                </p>
                <Link
                  to="/discover"
                  className="mt-4 inline-block rounded-xl bg-[#1F1718] px-4 py-2 text-xs font-bold text-[#FFF4DE]"
                >
                  Discover Flatmates
                </Link>
              </div>
            ) : (
              conversations.map(({ match, other, analysis }) => {
                const isActive = match.id === activeMatchId;
                const unread = unreadCounts[match.id] || 0;
                const online = isUserOnline(
                  other.user.onlineAt,
                  other.user.privacySettings.showOnlineStatus
                );
                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => {
                      setActiveMatchId(match.id);
                      setSearchParams({ matchId: match.id });
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                      isActive ? 'bg-[#FFDDDD]/70' : 'hover:bg-[#FFF4DE]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={other.user.profileImage}
                        alt={other.user.name}
                        className="h-12 w-12 rounded-2xl object-cover border border-[#EBD0C8]"
                      />
                      {online && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#FFFBF2] bg-emerald-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#1F1718]">
                          {other.user.name}
                        </p>
                        <span className="font-mono text-[11px] font-bold text-[#B8325D]">
                          {analysis.percentage}%
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-[#6E5A5C]">
                          {match.lastMessageText || 'Say hello & compare schedules!'}
                        </p>
                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B8325D] px-1.5 text-[10px] font-bold text-white">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        {activeConv ? (
          <div className="flex flex-1 flex-col min-w-0 bg-[#FFF4DE]/65">
            {/* Chat Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#EBD0C8] bg-[#FFFBF2] px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMatchId(null);
                    setSearchParams({});
                  }}
                  className="md:hidden rounded-xl p-1.5 text-[#6E5A5C] hover:text-[#1F1718]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <img
                  src={activeConv.other.user.profileImage}
                  alt={activeConv.other.user.name}
                  className="h-10 w-10 rounded-xl object-cover border border-[#EBD0C8]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#1F1718]">
                      {activeConv.other.user.name}
                    </p>
                    <VerificationBadge
                      status={activeConv.other.user.verificationStatus}
                      compact
                    />
                  </div>
                  <p className="text-[11px] text-[#6E5A5C]">
                    {isUserOnline(
                      activeConv.other.user.onlineAt,
                      activeConv.other.user.privacySettings.showOnlineStatus
                    )
                      ? 'Online now'
                      : `Active ${formatRelativeTime(activeConv.other.user.onlineAt)}`}
                    {' • '}
                    <span className="text-[#B8325D] font-mono font-semibold">
                      {activeConv.analysis.percentage}% Match
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowProfilePanel((v) => !v)}
                  className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-1.5 text-xs font-medium text-[#1F1718] hover:bg-[#FFE8C4]"
                >
                  <UserIcon className="h-3.5 w-3.5 text-[#B8325D]" />
                  {showProfilePanel ? 'Hide Info' : 'Profile Info'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  title="Report user"
                  className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] p-2 text-[#6E5A5C] hover:text-[#B8325D]"
                >
                  <Flag className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBlockModalOpen(true)}
                  title="Block user"
                  className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] p-2 text-[#6E5A5C] hover:text-[#B8325D]"
                >
                  <ShieldAlert className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              <div className="mx-auto max-w-md rounded-2xl border border-[#EBD0C8] bg-[#FFE8C4]/75 px-4 py-2.5 text-center text-[11px] text-[#4A3B3D]">
                <ShieldCheck className="inline h-3.5 w-3.5 text-[#B8325D] mr-1" />
                Chat first, never transfer deposits before touring the property, and use our{' '}
                <Link to="/safety" className="font-semibold text-[#B8325D] underline">
                  Meet-First Checklist
                </Link>
                .
              </div>

              {messages.length === 0 && (
                <div className="py-8 text-center space-y-3">
                  <Sparkles className="mx-auto h-7 w-7 text-[#B8325D]" />
                  <p className="text-sm font-semibold text-[#1F1718]">Break the ice</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleSend(undefined, s)}
                        className="rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] px-3.5 py-2 text-xs text-[#6E5A5C] hover:border-[#EFA8B8] hover:text-[#1F1718] transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const mine = msg.senderId === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        mine
                          ? 'bg-[#FFCED8] border border-[#EFA8B8] text-[#1F1718] font-medium rounded-br-sm'
                          : 'bg-[#FFFBF2] border border-[#EBD0C8] text-[#1F1718] rounded-bl-sm'
                      }`}
                    >
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      <p
                        className={`mt-1 text-[10px] ${
                          mine ? 'text-[#6E5A5C] text-right' : 'text-[#6E5A5C]'
                        }`}
                      >
                        {formatMessageTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            {isPro ? (
              <form
                onSubmit={(e) => handleSend(e)}
                className="border-t border-[#EBD0C8] bg-[#FFFBF2] p-3 sm:p-4 flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeConv.other.user.name.split(' ')[0]} about rent, flat tours, or habits...`}
                  className="flex-1 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 text-sm text-[#1F1718] placeholder-[#6E5A5C]/60 focus:border-[#B8325D] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1F1718] text-[#FFF4DE] hover:bg-[#332729] disabled:opacity-40 transition"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </form>
            ) : (
              <div className="border-t border-[#EBD0C8] bg-[#FFE8C4]/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#1F1718]">
                  <p className="font-bold">Unlock Real-Time Messaging — ₹200 / 30 days</p>
                  <p className="text-[#6E5A5C]">
                    Upgrade to ROOMMATE Pro to chat with {activeConv.other.user.name.split(' ')[0]} and send Likes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="shrink-0 rounded-2xl bg-[#1F1718] px-4 py-2.5 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729]"
                >
                  Upgrade for ₹200
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center bg-[#FFF4DE]/65 p-8 text-center">
            <div>
              <MessageCircle className="mx-auto h-10 w-10 text-[#6E5A5C]" />
              <p className="mt-3 font-display text-lg font-bold text-[#1F1718]">
                Select a conversation
              </p>
              <p className="mt-1 text-xs text-[#6E5A5C]">
                Choose a mutual match on the left to chat and plan your move.
              </p>
            </div>
          </div>
        )}

        {/* Right Profile Preview & Meet-First Checklist */}
        {activeConv && showProfilePanel && (
          <aside className="hidden lg:flex w-80 shrink-0 flex-col border-l border-[#EBD0C8] bg-[#FFFBF2] overflow-y-auto p-5 space-y-5">
            <div className="text-center">
              <img
                src={activeConv.other.user.profileImage}
                alt={activeConv.other.user.name}
                className="mx-auto h-20 w-20 rounded-3xl object-cover border border-[#EBD0C8]"
              />
              <h3 className="mt-3 font-display text-lg font-bold text-[#1F1718]">
                {activeConv.other.user.name}, {activeConv.other.user.age}
              </h3>
              <p className="text-xs text-[#6E5A5C]">{activeConv.other.user.occupation}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#B8325D]">
                <MapPin className="h-3.5 w-3.5" />
                {activeConv.other.preferences.locality}, {activeConv.other.preferences.city}
              </p>
              <p className="mt-1 font-mono text-xs font-semibold text-[#1F1718]">
                {formatBudgetRange(
                  activeConv.other.preferences.budgetMin,
                  activeConv.other.preferences.budgetMax
                )}
                /mo
              </p>
            </div>

            <div className="rounded-2xl border border-[#EFA8B8] bg-[#FFDDDD]/60 p-4">
              <p className="font-mono text-sm font-bold text-[#B8325D]">
                {activeConv.analysis.percentage}% MATCH
              </p>
              <p className="text-[11px] font-semibold text-[#1F1718] mt-0.5">
                {activeConv.analysis.headline}
              </p>
              {activeConv.analysis.conflicts.length > 0 && (
                <p className="mt-2 text-[11px] text-[#9F1239]">
                  Note: {activeConv.analysis.conflicts[0]}
                </p>
              )}
            </div>

            {checklist && (
              <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] p-4 space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#1F1718]">
                  <CheckSquare className="h-4 w-4 text-[#B8325D]" />
                  Meet-First Safety Checklist
                </h4>
                {[
                  { key: 'metInPublic', label: 'Meet in a public place' },
                  { key: 'discussedRentAndDeposit', label: 'Discuss rent & deposits' },
                  { key: 'visitedProperty', label: 'Visit the property together' },
                  { key: 'discussedResponsibilities', label: 'Align on chores & guests' },
                  { key: 'confirmedAgreement', label: 'Confirm rental agreement details' },
                ].map((item) => {
                  const k = item.key as keyof Omit<
                    MeetChecklistState,
                    'matchId' | 'userId' | 'updatedAt'
                  >;
                  return (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 text-xs text-[#6E5A5C] cursor-pointer hover:text-[#1F1718]"
                    >
                      <input
                        type="checkbox"
                        checked={checklist[k]}
                        onChange={() => handleChecklistToggle(k)}
                        className="h-4 w-4 accent-[#B8325D]"
                      />
                      <span className={checklist[k] ? 'line-through text-[#6E5A5C]/60' : ''}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Report Modal */}
      {reportModalOpen && activeConv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1718]/45 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-[#1F1718]">
              Report {activeConv.other.user.name}
            </h3>
            <div>
              <label className="block text-xs text-[#6E5A5C] mb-1">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2.5 text-sm text-[#1F1718]"
              >
                <option value="Inappropriate messages">Inappropriate messages</option>
                <option value="Fake profile or scam">Fake profile or scam</option>
                <option value="Inaccurate budget or listing">Inaccurate budget or listing</option>
                <option value="Harassment">Harassment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#6E5A5C] mb-1">Details</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share context for our safety review team..."
                className="w-full rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-2.5 text-sm text-[#1F1718]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2 text-xs text-[#6E5A5C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#B8325D] px-4 py-2 text-xs font-bold text-white"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={blockModalOpen}
        title={`Block ${activeConv?.other.user.name || 'user'}?`}
        description="They will no longer be able to message you or appear in your Discovery or Matches feeds."
        confirmLabel="Block User"
        danger
        onConfirm={handleConfirmBlock}
        onClose={() => setBlockModalOpen(false)}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        reason="Real-time messaging is part of ROOMMATE Pro (₹200 / 30 days)."
        onClose={() => setUpgradeModalOpen(false)}
      />
    </AppLayout>
  );
}
