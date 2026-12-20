import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { formatRelativeTime } from '../utils/formatters';
import type { VerificationDocType, VerificationRequest } from '../types';

export function SafetyPage() {
  const { user, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [docType, setDocType] = useState<VerificationDocType>('Aadhaar / National ID');
  const [docReference, setDocReference] = useState('');
  const [docFile, setDocFile] = useState<File | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [verificationReq, setVerificationReq] = useState<VerificationRequest | null>(null);

  const [meetChecks, setMeetChecks] = useState({
    publicPlace: false,
    rentAndDeposit: false,
    visitProperty: false,
    responsibilities: false,
    rentalAgreement: false,
  });

  useEffect(() => {
    if (!user) return;
    dataService.getUserVerification(user.id).then(setVerificationReq);
  }, [user]);

  if (!user) return null;

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docReference.trim()) {
      showToast('Reference required', 'Enter your document ID or reference number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const req = await dataService.submitVerification(user.id, docType, docReference, docFile);
      setVerificationReq(req);
      await refreshUserData();
      showToast(
        'Verification submitted',
        'Status is now Verification Pending until reviewed by an authorized moderator.',
        'success'
      );
    } catch (err) {
      showToast('Submission failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-3 py-1 text-xs font-bold text-[#1F1718]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#B8325D]" />
            Trust & Safety Center
          </span>
          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
            Verify, Chat, and Meet Safely Before Signing
          </h1>
          <p className="mt-1 text-sm text-[#6E5A5C]">
            ROOMMATE protects your move-in with real moderation review, privacy controls, and
            structured safety checkpoints.
          </p>
        </div>

        {/* A. Chat First & B. Identity Verification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1F1718]">
                  B. Identity Verification
                </h2>
                <p className="text-xs text-[#6E5A5C] mt-0.5">
                  Documents are never auto-verified. Verified status is granted only after
                  authorized moderation review.
                </p>
              </div>
              <VerificationBadge status={user.verificationStatus} />
            </div>

            {user.verificationStatus === 'verified' ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-emerald-950">Your identity is verified</p>
                  <p className="text-xs text-emerald-800 mt-1">
                    Reviewed{' '}
                    {verificationReq?.reviewedAt
                      ? formatRelativeTime(verificationReq.reviewedAt)
                      : 'by authorized moderator'}
                    . Your Verified badge is visible across Discovery and Chats.
                  </p>
                </div>
              </div>
            ) : user.verificationStatus === 'pending' && verificationReq ? (
              <div className="rounded-2xl border border-[#F0C896] bg-[#FFE8C4]/75 p-5 flex items-start gap-3">
                <Clock className="h-5 w-5 text-[#9C4221] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#1F1718]">Verification Pending Review</p>
                  <p className="text-xs text-[#6E5A5C] mt-1">
                    Submitted {formatRelativeTime(verificationReq.submittedAt)} (
                    {verificationReq.documentType} • {verificationReq.documentReference}). An
                    admin/verification reviewer will approve or request updates shortly.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitVerification} className="space-y-4">
                {user.verificationStatus === 'rejected' && (
                  <div className="rounded-2xl border border-[#EFA8B8] bg-[#FFDDDD] p-4 text-xs font-medium text-[#9F1239]">
                    Previous submission was declined
                    {verificationReq?.reviewerNotes
                      ? `: ${verificationReq.reviewerNotes}`
                      : '. Please submit a clear document.'}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#6E5A5C] mb-1.5">Document Type</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as VerificationDocType)}
                      className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2.5 text-sm text-[#1F1718]"
                    >
                      <option value="Aadhaar / National ID">Aadhaar / National ID</option>
                      <option value="Passport">Passport</option>
                      <option value="Driver License">Driver License</option>
                      <option value="Work / University ID">Work / University ID</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#6E5A5C] mb-1.5">
                      Last 4 digits / Reference ID *
                    </label>
                    <input
                      type="text"
                      value={docReference}
                      onChange={(e) => setDocReference(e.target.value)}
                      placeholder="e.g. XXXX-4821"
                      required
                      className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-2.5 text-sm text-[#1F1718] focus:border-[#B8325D] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#6E5A5C] mb-1.5">
                    Upload Document Image / PDF (optional in dev test, required in production)
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#EFA8B8] bg-[#FFF4DE] px-4 py-5 text-xs text-[#6E5A5C] hover:bg-[#FFDDDD]/50 hover:text-[#1F1718] transition">
                    <Upload className="h-4 w-4 text-[#B8325D]" />
                    <span>{docFile ? docFile.name : 'Choose ID document file'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setDocFile(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#1F1718] px-5 py-2.5 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729] transition disabled:opacity-60"
                >
                  <FileCheck2 className="h-4 w-4 text-[#FFCED8]" />
                  {submitting ? 'Submitting...' : 'Submit for Authorized Review'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFCED8] text-[#B8325D]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-[#1F1718]">A. Chat First</h2>
              <p className="mt-2 text-xs text-[#6E5A5C] leading-relaxed">
                Always communicate inside ROOMMATE before sharing personal phone numbers or
                committing to a flat. Clarify WFH hours, guests, cooking expectations, and security
                deposit splits early.
              </p>
              <Link
                to="/chats"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#B8325D] hover:underline"
              >
                Open your conversations →
              </Link>
            </div>

            <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFE8C4] text-[#9C4221]">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-[#1F1718]">
                D. Safety & Privacy Controls
              </h2>
              <p className="mt-2 text-xs text-[#6E5A5C] leading-relaxed">
                You can block or report any account from Discovery or Chat, hide your exact budget
                or online status, or permanently delete your account from Profile settings.
              </p>
              <Link
                to="/profile"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1F1718] hover:underline"
              >
                Manage privacy & blocks →
              </Link>
            </div>
          </div>
        </div>

        {/* C. Meet First Interactive Checklist */}
        <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFCED8] text-[#B8325D]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#1F1718]">
                C. Meet First Checklist
              </h2>
              <p className="text-xs text-[#6E5A5C]">
                Complete these five steps with every potential flatmate before signing any lease.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              {
                key: 'publicPlace',
                title: 'Meet in a public place',
                desc: 'Have coffee in a busy café before visiting any apartment.',
              },
              {
                key: 'rentAndDeposit',
                title: 'Discuss rent & deposits',
                desc: 'Confirm exact rent split, utilities, Wi-Fi, and deposit terms.',
              },
              {
                key: 'visitProperty',
                title: 'Visit the property',
                desc: 'Inspect the rooms, water, natural light, and neighborhood safety.',
              },
              {
                key: 'responsibilities',
                title: 'Household responsibilities',
                desc: 'Agree on cleaning schedules, maid split, and guest rules.',
              },
              {
                key: 'rentalAgreement',
                title: 'Rental agreement details',
                desc: 'Verify landlord ownership, lock-in period, and notice terms.',
              },
            ].map((item) => {
              const k = item.key as keyof typeof meetChecks;
              const checked = meetChecks[k];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMeetChecks((prev) => ({ ...prev, [k]: !prev[k] }))}
                  className={`rounded-2xl border p-4 text-left transition ${
                    checked
                      ? 'border-[#EFA8B8] bg-[#FFCED8]/60'
                      : 'border-[#EBD0C8] bg-[#FFF4DE] hover:bg-[#FFE8C4]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`h-5 w-5 rounded-md border flex items-center justify-center text-xs ${
                        checked
                          ? 'border-[#1F1718] bg-[#1F1718] text-[#FFF4DE] font-bold'
                          : 'border-[#EBD0C8] bg-[#FFFBF2]'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-bold text-[#1F1718]">{item.title}</p>
                  <p className="mt-1 text-[11px] text-[#6E5A5C] leading-relaxed">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
