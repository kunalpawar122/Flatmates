import { AnimatePresence, motion } from 'framer-motion';
import { Heart, MessageCircle, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { MatchRecord, UserProfile } from '../types';

interface MatchCelebrationModalProps {
  open: boolean;
  currentUser: UserProfile | null;
  matchedUser: UserProfile | null;
  match: MatchRecord | null;
  onClose: () => void;
}

export function MatchCelebrationModal({
  open,
  currentUser,
  matchedUser,
  match,
  onClose,
}: MatchCelebrationModalProps) {
  const navigate = useNavigate();

  if (!open || !currentUser || !matchedUser || !match) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#1F1718]/50 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 16 }}
          className="relative w-full max-w-md rounded-[32px] border border-[#EFA8B8] bg-gradient-to-b from-[#FFDDDD] via-[#FFF4DE] to-[#FFE8C4] p-8 text-center shadow-2xl glow-rose"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 rounded-xl p-1.5 text-[#6E5A5C] hover:text-[#1F1718]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFCED8] border border-[#EFA8B8] px-3 py-1 text-xs font-bold text-[#1F1718]">
            <Sparkles className="h-3.5 w-3.5 text-[#B8325D]" />
            MUTUAL FLATMATE MATCH
          </div>

          <h2 className="mt-4 font-display text-3xl font-extrabold text-[#1F1718]">
            It&apos;s a Vibe Match!
          </h2>
          <p className="mt-1.5 text-sm text-[#6E5A5C]">
            You and <strong className="text-[#1F1718]">{matchedUser.name}</strong> both want to
            explore sharing a flat.
          </p>

          <div className="my-7 flex items-center justify-center">
            <img
              src={currentUser.profileImage}
              alt={currentUser.name}
              className="h-20 w-20 rounded-full object-cover border-2 border-[#FFFBF2] -mr-3 shadow-lg"
            />
            <div className="z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#B8325D] text-white shadow-xl">
              <Heart className="h-5 w-5 fill-current" />
            </div>
            <img
              src={matchedUser.profileImage}
              alt={matchedUser.name}
              className="h-20 w-20 rounded-full object-cover border-2 border-[#FFFBF2] -ml-3 shadow-lg"
            />
          </div>

          <div className="rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] py-3 px-4 mb-6">
            <p className="font-mono text-2xl font-extrabold text-[#B8325D]">
              {match.compatibilityScore}% COMPATIBLE
            </p>
            <p className="text-xs font-medium text-[#6E5A5C]">{match.vibeTag}</p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/chats?matchId=${match.id}`);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F1718] py-3.5 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition"
            >
              <MessageCircle className="h-4 w-4" />
              Message {matchedUser.name.split(' ')[0]}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] py-3 text-sm font-medium text-[#6E5A5C] hover:text-[#1F1718] transition"
            >
              Keep Discovering
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
