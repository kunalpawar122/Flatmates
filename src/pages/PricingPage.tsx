import { useEffect, useState } from 'react';
import { CheckCircle2, Crown, Receipt, Sparkles, Zap } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { UpgradeModal } from '../components/UpgradeModal';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { formatRelativeTime } from '../utils/formatters';
import {
  getSubscriptionDaysRemaining,
  hasActiveProSubscription,
  PRO_PLAN_PRICE_INR,
} from '../utils/subscription';
import type { PaymentRecord } from '../types';

export function PricingPage() {
  const { user } = useAuth();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const isPro = hasActiveProSubscription(user);
  const daysLeft = getSubscriptionDaysRemaining(user);

  useEffect(() => {
    if (!user) return;
    dataService.getUserPayments(user.id).then(setPayments);
  }, [user, isPro]);

  if (!user) return null;

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-3 py-1 text-xs font-bold text-[#1F1718]">
            <Crown className="h-3.5 w-3.5 text-[#B8325D]" />
            Plans & Billing
          </span>
          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#1F1718]">
            Simple, Transparent Flatmate Pass
          </h1>
          <p className="mt-1 text-sm text-[#6E5A5C]">
            Browse compatible flatmates for free. Pay ₹{PRO_PLAN_PRICE_INR}/month only when
            you&apos;re ready to like and chat.
          </p>
        </div>

        {/* Active Subscription Banner */}
        <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5A5C]">
              Current Plan
            </p>
            <div className="mt-1 flex items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#1F1718]">
                {user.role === 'admin'
                  ? 'Admin All-Access'
                  : isPro
                    ? 'ROOMMATE Pro (Active)'
                    : 'Free Explorer'}
              </h2>
              {isPro && (
                <span className="rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-2.5 py-0.5 text-xs font-bold text-[#1F1718]">
                  {user.role === 'admin' ? 'Unlimited' : `${daysLeft} days left`}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6E5A5C]">
              {isPro
                ? 'You can send unlimited Likes and chat with all your matches in real time.'
                : 'Upgrade for ₹200 (30 days) to unlock Likes and Real-Time Chat.'}
            </p>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-2xl bg-[#1F1718] px-5 py-3 text-xs font-bold text-[#FFF4DE] hover:bg-[#332729] transition"
            >
              <Sparkles className="h-4 w-4 text-[#FFCED8]" />
              Upgrade for ₹{PRO_PLAN_PRICE_INR}
            </button>
          )}
        </div>

        {/* Plan Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6E5A5C]">Free Plan</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#1F1718]">
                ₹0 <span className="text-sm font-normal text-[#6E5A5C]">/ forever</span>
              </p>
              <p className="mt-2 text-xs text-[#6E5A5C]">
                Great for exploring your compatibility scores before committing.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#1F1718]">
                {[
                  'Complete 5-step lifestyle onboarding',
                  'Browse Discovery cards & filters',
                  'See real 10-dimension compatibility scores',
                  'Shortlist profiles & use Trust/Safety tools',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-3xl border-2 border-[#EFA8B8] bg-gradient-to-b from-[#FFDDDD]/75 to-[#FFFBF2] p-6 sm:p-8 flex flex-col justify-between shadow-lg">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B8325D]">
                  ROOMMATE Pro
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFCED8] px-2.5 py-0.5 text-[11px] font-bold text-[#1F1718]">
                  <Zap className="h-3 w-3 text-[#B8325D]" />
                  Most Popular
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#1F1718]">
                ₹{PRO_PLAN_PRICE_INR}{' '}
                <span className="text-sm font-normal text-[#6E5A5C]">/ 30 days</span>
              </p>
              <p className="mt-2 text-xs text-[#6E5A5C]">
                One-time 30-day pass via UPI, Cards, or Netbanking — no forced auto-renewal.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#1F1718]">
                {[
                  'Everything in Free Explorer',
                  'Send unlimited Likes & create Mutual Matches',
                  'Full Real-Time 1-to-1 Chat & Meet-First Checklist',
                  'Pro Member badge to boost match trust',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B8325D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {!isPro && (
              <button
                type="button"
                onClick={() => setUpgradeOpen(true)}
                className="mt-6 w-full rounded-2xl bg-[#1F1718] py-3.5 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition"
              >
                Unlock Pro for ₹{PRO_PLAN_PRICE_INR}
              </button>
            )}
          </div>
        </div>

        {/* Payment Receipts */}
        <div className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6">
          <h2 className="font-display text-lg font-bold text-[#1F1718] flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#B8325D]" />
            Payment History
          </h2>
          {payments.length === 0 ? (
            <p className="mt-3 text-xs text-[#6E5A5C]">No payments recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1F1718]">
                      ROOMMATE Pro (30 Days) — ₹{p.amountInr}
                    </p>
                    <p className="text-[11px] text-[#6E5A5C]">
                      Payment ID: {p.paymentId} • {p.provider === 'razorpay' ? 'Razorpay' : 'Test Mode'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 capitalize">
                      {p.status}
                    </span>
                    <p className="text-[11px] text-[#6E5A5C] mt-0.5">
                      {formatRelativeTime(p.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </AppLayout>
  );
}
