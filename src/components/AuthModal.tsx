import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { signInWithGoogle, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#12141A] border border-[#2B303E] p-6 sm:p-8 space-y-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-2 rounded-lg text-[#94A3B8] hover:text-[#F3F4F6] hover:bg-[#1B1F2A] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-6">
          <p className="text-xs font-mono text-[#E5A93C]">CineFrame Account</p>
          <h2
            id="auth-modal-title"
            className="text-2xl font-semibold text-[#F3F4F6]"
          >
            Sign in or register
          </h2>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Use Google sign-in for the optional account archive. You can also analyse frames and keep reports in this browser.
          </p>
        </div>

        {authError && (
          <div className="rounded-lg border border-[#7F1D1D] bg-[#241114] px-4 py-3 text-xs text-[#FECACA]">
            {authError}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 3l3.18 2.47c1.86-1.72 2.93-4.25 2.93-7.24 0-.39-.04-.77-.1-1.15z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 21c2.65 0 4.88-.88 6.51-2.38l-3.18-2.47c-.88.59-2.01.94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.38v2.55C5 18.81 8.33 21 12.17 21z"
                />
                <path
                  fill="currentColor"
                  d="M6.66 13.04a5.6 5.6 0 0 1 0-3.58V6.91H3.38a9.01 9.01 0 0 0 0 8.68l3.28-2.55z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 5.41c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.47 14.81 1.5 12.17 1.5 8.33 1.5 5 3.69 3.38 6.91l3.28 2.55c.78-2.32 2.95-4.05 5.51-4.05z"
                />
              </svg>
            )}
            {submitting ? 'Signing in...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-lg border border-[#232732] text-xs font-medium text-[#94A3B8] hover:text-[#F3F4F6] hover:bg-[#171A22] transition-colors cursor-pointer"
          >
            Continue as Guest
          </button>
        </div>

        <p className="text-[11px] text-[#64748B] leading-relaxed">
          You can delete saved reports from History.
        </p>
      </div>
    </div>
  );
}
