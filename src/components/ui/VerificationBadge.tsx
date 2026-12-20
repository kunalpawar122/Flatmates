import { Clock, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import type { VerificationStatus } from '../../types';

export function VerificationBadge({
  status,
  compact = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
}) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
        <ShieldCheck className="h-3.5 w-3.5" />
        {!compact && 'Verified ID'}
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F0C896] bg-[#FFE8C4] px-2.5 py-0.5 text-xs font-semibold text-[#7A4B12]">
        <Clock className="h-3.5 w-3.5" />
        {!compact && 'Verification Pending'}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-2.5 py-0.5 text-xs font-semibold text-[#9F1239]">
        <ShieldX className="h-3.5 w-3.5" />
        {!compact && 'Action Needed'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#EBD0C8] bg-[#FFF4DE] px-2.5 py-0.5 text-xs font-medium text-[#6E5A5C]">
      <ShieldAlert className="h-3.5 w-3.5" />
      {!compact && 'Unverified'}
    </span>
  );
}
