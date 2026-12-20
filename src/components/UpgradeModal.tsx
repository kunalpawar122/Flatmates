import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Crown, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { paymentService } from '../services/paymentService';
import { PRO_PLAN_PRICE_INR } from '../utils/subscription';

interface UpgradeModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UpgradeModal({ open, reason, onClose, onSuccess }: UpgradeModalProps) {
  const { user, refreshUserData } = useAuth();
  const { showToast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [testFallbackInfo, setTestFallbackInfo] = useState<string | null>(null);

  if (!open || !user) return null;

  const handlePayWithRazorpay = async () => {
    setProcessing(true);
    setTestFallbackInfo(null);
    try {
      const order = await paymentService.createProOrder(user);
      if (order.mode === 'unconfigured') {
        setTestFallbackInfo(
          order.message ||
            'Razorpay keys are not configured yet. Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Vercel for live ₹200 UPI/Card payments, or use Test Checkout below.'
        );
        return;
      }

      await paymentService.startRazorpayCheckout(user, order);
      await refreshUserData();
      showToast('Welcome to ROOMMATE Pro!', 'Unlimited Likes & Real-Time Chat unlocked for 30 days.', 'success');
      onSuccess?.();
      onClose();
    } catch (err) {
      showToast('Payment not completed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleTestCheckout = async () => {
    setProcessing(true);
    try {
      await paymentService.completeTestCheckout(user);
      await refreshUserData();
      showToast(
        'Test Subscription Activated',
        'ROOMMATE Pro (₹200/30 days) unlocked in Test Mode.',
        'success'
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      showToast('Test checkout failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#1F1718]/50 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative w-full max-w-md rounded-[32px] border border-[#EFA8B8] bg-gradient-to-b from-[#FFDDDD] via-[#FFF4DE] to-[#FFFBF2] p-6 sm:p-8 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-5 top-5 rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] p-1.5 text-[#6E5A5C] hover:text-[#1F1718]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-3 py-1 text-xs font-bold text-[#1F1718]">
            <Crown className="h-3.5 w-3.5 text-[#B8325D]" />
            ROOMMATE PRO
          </div>

          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#1F1718]">
            Unlock Likes & Real-Time Chat
          </h2>
          {reason ? (
            <p className="mt-1.5 text-xs font-medium text-[#B8325D]">{reason}</p>
          ) : (
            <p className="mt-1.5 text-xs text-[#6E5A5C]">
              Browsing & compatibility scores are always free. Upgrade to connect directly.
            </p>
          )}

          {/* Price Box */}
          <div className="mt-5 rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] p-5">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-display text-3xl font-extrabold text-[#1F1718]">
                  ₹{PRO_PLAN_PRICE_INR}
                </span>
                <span className="text-xs text-[#6E5A5C]"> / 30 days</span>
              </div>
              <span className="rounded-full bg-[#FFE8C4] px-2.5 py-1 text-[11px] font-bold text-[#1F1718]">
                UPI • Cards • Netbanking
              </span>
            </div>

            <ul className="mt-4 space-y-2 text-xs text-[#1F1718]">
              {[
                'Send unlimited Likes & get instant Mutual Matches',
                'Unlimited 1-to-1 Real-Time Chat with your matches',
                'Pro Member badge across Discovery & Chats',
                'Full 10-dimension compatibility & conflict insights',
              ].map((perk) => (
                <li key={perk} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B8325D] mt-0.5" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          {testFallbackInfo && (
            <div className="mt-4 rounded-2xl border border-[#F0C896] bg-[#FFE8C4]/85 p-3.5 text-xs text-[#1F1718] space-y-2.5">
              <p className="leading-relaxed">{testFallbackInfo}</p>
              <button
                type="button"
                onClick={handleTestCheckout}
                disabled={processing}
                className="w-full rounded-xl bg-[#FFCED8] border border-[#EFA8B8] py-2.5 text-xs font-bold text-[#1F1718] hover:bg-[#ffbfcd] transition"
              >
                {processing ? 'Activating...' : 'Simulate ₹200 Payment (Test Mode)'}
              </button>
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={handlePayWithRazorpay}
              disabled={processing}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F1718] py-3.5 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#FFCED8]" />
              {processing ? 'Opening Checkout...' : `Pay ₹${PRO_PLAN_PRICE_INR} with Razorpay`}
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#6E5A5C]">
              <Lock className="h-3 w-3" />
              Verified server-side signature • Cancel anytime
            </p>
            <div className="flex items-center justify-center gap-1 text-[11px] text-[#6E5A5C]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              No auto-debit — pay only for 30 days when you need a flatmate
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
