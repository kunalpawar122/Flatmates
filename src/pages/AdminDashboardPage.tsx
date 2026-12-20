import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Shield,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { formatRelativeTime } from '../utils/formatters';
import { hasActiveProSubscription, PRO_PLAN_PRICE_INR } from '../utils/subscription';
import type { ReportRecord, UserProfile, VerificationRequest } from '../types';

interface AdminSnapshot {
  totalUsers: number;
  activeProfiles: number;
  totalMatches: number;
  pendingVerifications: number;
  pendingReports: number;
  users: UserProfile[];
  verifications: VerificationRequest[];
  reports: ReportRecord[];
}

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [tab, setTab] = useState<'verifications' | 'reports' | 'users'>('verifications');
  const [loading, setLoading] = useState(true);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dataService.getAdminSnapshot();
      setSnapshot(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  const handleReviewVerification = async (
    id: string,
    decision: 'verified' | 'rejected'
  ) => {
    await dataService.reviewVerification(
      id,
      decision,
      decision === 'verified' ? 'Approved by admin review' : 'Document unclear or invalid'
    );
    showToast(
      decision === 'verified' ? 'Identity approved' : 'Verification rejected',
      undefined,
      decision === 'verified' ? 'success' : 'info'
    );
    loadSnapshot();
  };

  const handleReportAction = async (id: string, status: ReportRecord['status']) => {
    await dataService.updateReportStatus(id, status);
    showToast('Report updated', `Marked as ${status}.`, 'info');
    loadSnapshot();
  };

  const handleToggleSuspension = async (uid: string) => {
    await dataService.toggleUserSuspension(uid);
    showToast('Account status updated', undefined, 'info');
    loadSnapshot();
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-3 py-1 text-xs font-bold text-[#1F1718]">
              <Shield className="h-3.5 w-3.5 text-[#B8325D]" />
              Admin Moderation Console
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
              Platform Operations & Trust
            </h1>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {[
            { label: 'Total Users', val: snapshot?.totalUsers ?? '—' },
            { label: 'Active Profiles', val: snapshot?.activeProfiles ?? '—' },
            { label: 'Total Matches', val: snapshot?.totalMatches ?? '—' },
            {
              label: 'Pro Subscribers',
              val: snapshot
                ? snapshot.users.filter((u) => u.role !== 'admin' && hasActiveProSubscription(u)).length
                : '—',
              accent: 'text-emerald-700',
            },
            {
              label: 'Est. MRR (₹200)',
              val: snapshot
                ? `₹${
                    snapshot.users.filter((u) => u.role !== 'admin' && hasActiveProSubscription(u))
                      .length * PRO_PLAN_PRICE_INR
                  }`
                : '—',
              accent: 'text-[#B8325D]',
            },
            {
              label: 'Pending Verifications / Reports',
              val: snapshot
                ? `${snapshot.pendingVerifications} / ${snapshot.pendingReports}`
                : '—',
              accent: 'text-[#9C4221]',
            },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-4"
            >
              <p className="text-[11px] text-[#6E5A5C]">{k.label}</p>
              <p className={`mt-1.5 font-mono text-2xl font-bold ${k.accent || 'text-[#1F1718]'}`}>
                {k.val}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'verifications', label: 'Verification Queue', icon: ShieldCheck },
            { id: 'reports', label: 'Reported Accounts', icon: Flag },
            { id: 'users', label: 'User Management', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold border transition ${
                  active
                    ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#1F1718]'
                    : 'border-[#EBD0C8] bg-[#FFFBF2] text-[#6E5A5C] hover:text-[#1F1718]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading || !snapshot ? (
          <div className="h-48 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] animate-pulse" />
        ) : tab === 'verifications' ? (
          <div className="space-y-3">
            {snapshot.verifications.length === 0 ? (
              <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-10 text-center text-sm text-[#6E5A5C]">
                No verification submissions found.
              </div>
            ) : (
              snapshot.verifications.map((v) => (
                <div
                  key={v.id}
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <p className="font-display font-bold text-[#1F1718]">{v.userName}</p>
                      <VerificationBadge status={v.status} />
                    </div>
                    <p className="text-xs text-[#6E5A5C] mt-1">
                      {v.userEmail} • {v.documentType}:{' '}
                      <strong className="text-[#1F1718]">{v.documentReference}</strong>
                    </p>
                    <p className="text-[11px] text-[#6E5A5C] mt-0.5">
                      Submitted {formatRelativeTime(v.submittedAt)}
                    </p>
                  </div>

                  {v.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewVerification(v.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFA8B8] bg-[#FFDDDD] px-3.5 py-2 text-xs font-semibold text-[#9F1239] hover:bg-[#B8325D] hover:text-white transition"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewVerification(v.id, 'verified')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1718] px-3.5 py-2 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729] transition"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#FFCED8]" />
                        Approve Verified
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : tab === 'reports' ? (
          <div className="space-y-3">
            {snapshot.reports.length === 0 ? (
              <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-10 text-center text-sm text-[#6E5A5C]">
                No reported accounts.
              </div>
            ) : (
              snapshot.reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1F1718]">{r.reportedUserName}</span>
                      <span className="rounded-full border border-[#F0C896] bg-[#FFE8C4] px-2.5 py-0.5 text-[11px] capitalize font-semibold text-[#7A4B12]">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#B8325D] mt-1 font-semibold">{r.reason}</p>
                    <p className="text-xs text-[#6E5A5C] mt-0.5">
                      {r.details} • Reported by {r.reporterName} ({formatRelativeTime(r.createdAt)})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'resolved')}
                      className="rounded-xl bg-[#1F1718] px-3 py-1.5 text-xs font-bold text-[#FFF4DE]"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'dismissed')}
                      className="rounded-xl border border-[#EBD0C8] bg-[#FFF4DE] px-3 py-1.5 text-xs text-[#6E5A5C] hover:text-[#1F1718]"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EBD0C8] bg-[#FFE8C4]/55 text-[#6E5A5C]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">User</th>
                    <th className="px-5 py-3.5 font-semibold">Role</th>
                    <th className="px-5 py-3.5 font-semibold">Verification</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBD0C8]/70">
                  {snapshot.users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FFF4DE]/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={u.profileImage}
                            alt={u.name}
                            className="h-9 w-9 rounded-full object-cover border border-[#EBD0C8]"
                          />
                          <div>
                            <p className="font-semibold text-[#1F1718]">{u.name}</p>
                            <p className="text-[11px] text-[#6E5A5C]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 capitalize text-[#6E5A5C]">{u.role}</td>
                      <td className="px-5 py-3.5">
                        <VerificationBadge status={u.verificationStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        {u.isSuspended ? (
                          <span className="text-[#9F1239] font-semibold">Suspended</span>
                        ) : u.onboardingComplete ? (
                          <span className="text-emerald-700 font-semibold">Active</span>
                        ) : (
                          <span className="text-[#6E5A5C]">Onboarding</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleToggleSuspension(u.id)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              u.isSuspended
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                : 'border-[#EFA8B8] bg-[#FFDDDD] text-[#9F1239] hover:bg-[#B8325D] hover:text-white'
                            }`}
                          >
                            {u.isSuspended ? 'Reinstate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
