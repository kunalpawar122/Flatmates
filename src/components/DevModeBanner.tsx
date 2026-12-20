import { useState } from 'react';
import { Database, Info, RotateCcw, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resetDevDatabase } from '../services/devDataService';
import { useToast } from '../context/ToastContext';

export function DevModeBanner() {
  const { isDevMode } = useAuth();
  const { showToast } = useToast();
  const [showInfo, setShowInfo] = useState(false);

  if (!isDevMode) return null;

  return (
    <div className="border-b border-[#EBD0C8] bg-[#FFE8C4]/80 px-4 py-2 text-xs text-[#6E5A5C]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9A9B8] bg-[#FFCED8] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1F1718]">
            <Database className="h-3 w-3 text-[#B8325D]" />
            DEV MODE
          </span>
          <span className="text-[#4A3B3D]">
            Running with local browser persistence & cross-tab sync (Firebase env vars not set).
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowInfo((s) => !s)}
            className="inline-flex items-center gap-1 font-medium text-[#1F1718] hover:text-[#B8325D] transition"
          >
            <Info className="h-3.5 w-3.5" />
            Firebase setup
          </button>
          <button
            type="button"
            onClick={() => {
              resetDevDatabase();
              showToast('Dev database reset', 'Seeded sample accounts and matches restored.', 'info');
            }}
            className="inline-flex items-center gap-1 text-[#6E5A5C] hover:text-[#1F1718] transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset dev data
          </button>
        </div>
      </div>

      {showInfo && (
        <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-[#EBD0C8] bg-[#FFFBF2] p-3 text-xs text-[#6E5A5C] shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[#1F1718]">
                How to switch to Production Firebase Mode:
              </p>
              <p className="mt-1">
                Copy <code className="text-[#B8325D] font-semibold">.env.example</code> to{' '}
                <code className="text-[#B8325D] font-semibold">.env</code> and provide{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_API_KEY</code>,{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_AUTH_DOMAIN</code>,{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_PROJECT_ID</code>,{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_STORAGE_BUCKET</code>,{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_MESSAGING_SENDER_ID</code>, and{' '}
                <code className="text-[#1F1718]">VITE_FIREBASE_APP_ID</code>. In Firebase mode, all seeded dev accounts are disabled and Google Auth + Cloud Firestore + Storage run live.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              className="rounded-lg p-1 text-[#6E5A5C] hover:text-[#1F1718]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
