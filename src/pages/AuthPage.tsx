import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Chrome,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';

type AuthMode = 'login' | 'signup' | 'forgot';

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'Authentication failed.';
  if (msg.includes('auth/unauthorized-domain')) {
    return 'This website domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password.';
  }
  return msg;
}

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const { user, signIn, signUp, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  useEffect(() => {
    if (user) {
      if (!user.onboardingComplete && user.role !== 'admin') {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'forgot') {
        if (!email.trim()) throw new Error('Please enter your email address.');
        await dataService.sendPasswordReset(email);
        setResetSent(true);
        showToast(
          'Password reset sent',
          'Check your inbox for a password reset link.',
          'success'
        );
      } else if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter your full name.');
        if (!email.trim()) throw new Error('Please enter your email address.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await signUp(email, password, name);
        showToast('Account created!', 'Let’s set up your flatmate profile.', 'success');
        navigate('/onboarding', { replace: true });
      } else {
        const loggedIn = await signIn(email, password);
        showToast(`Welcome back, ${loggedIn.name.split(' ')[0]}!`, undefined, 'success');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google', undefined, 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#1F1718] flex flex-col">
      <div className="flex-1 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <BrandLogo to="/" />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5A5C] hover:text-[#1F1718]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back home
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-[#EBD0C8] bg-[#FFFBF2] p-6 sm:p-8 shadow-xl"
          >
            {/* Mode Tabs */}
            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 rounded-2xl bg-[#FFF4DE] p-1 border border-[#EBD0C8] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`rounded-xl py-2 text-sm font-semibold transition ${
                    mode === 'login'
                      ? 'bg-[#FFCED8] text-[#1F1718] shadow-sm'
                      : 'text-[#6E5A5C] hover:text-[#1F1718]'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`rounded-xl py-2 text-sm font-semibold transition ${
                    mode === 'signup'
                      ? 'bg-[#FFCED8] text-[#1F1718] shadow-sm'
                      : 'text-[#6E5A5C] hover:text-[#1F1718]'
                  }`}
                >
                  Sign up
                </button>
              </div>
            )}

            <h1 className="font-display text-2xl font-bold text-[#1F1718]">
              {mode === 'login' && 'Welcome back'}
              {mode === 'signup' && 'Create your ROOMMATE account'}
              {mode === 'forgot' && 'Reset your password'}
            </h1>
            <p className="mt-1.5 text-sm text-[#6E5A5C]">
              {mode === 'login' && 'Sign in with Google or your email to view matches & chats.'}
              {mode === 'signup' && 'Find compatible flatmates based on how you actually live.'}
              {mode === 'forgot' && 'Enter your account email and we will send reset instructions.'}
            </p>

            {error && (
              <div className="mt-4 rounded-2xl border border-[#EFA8B8] bg-[#FFDDDD] px-4 py-3 text-xs font-medium text-[#9F1239]">
                {error}
              </div>
            )}

            {resetSent && mode === 'forgot' && (
              <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                Reset email sent to <strong>{email}</strong>. Check your inbox.
              </div>
            )}

            {/* Primary Google Auth Option */}
            {mode !== 'forgot' && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#EFA8B8] bg-[#FFCED8] py-3 text-sm font-bold text-[#1F1718] hover:bg-[#ffbfcd] transition disabled:opacity-60 shadow-sm"
                >
                  <Chrome className="h-4.5 w-4.5 text-[#B8325D]" />
                  Continue with Google
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#EBD0C8]" />
                  <span className="text-[11px] uppercase tracking-wider text-[#6E5A5C]">
                    or with email
                  </span>
                  <div className="h-px flex-1 bg-[#EBD0C8]" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className={mode === 'forgot' ? 'mt-6 space-y-4' : 'space-y-4'}>
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E5A5C]" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Mehta"
                      required
                      className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] pl-10 pr-4 py-3 text-sm text-[#1F1718] placeholder-[#6E5A5C]/60 focus:border-[#B8325D] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#6E5A5C] mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E5A5C]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] pl-10 pr-4 py-3 text-sm text-[#1F1718] placeholder-[#6E5A5C]/60 focus:border-[#B8325D] focus:outline-none"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#6E5A5C]">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setResetSent(false);
                        }}
                        className="text-xs font-semibold text-[#B8325D] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E5A5C]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="w-full rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] pl-10 pr-4 py-3 text-sm text-[#1F1718] placeholder-[#6E5A5C]/60 focus:border-[#B8325D] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F1718] py-3 text-sm font-bold text-[#FFF4DE] hover:bg-[#332729] transition disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log in with Email'
                    : mode === 'signup'
                      ? 'Create Account with Email'
                      : 'Send Reset Link'}
                <ArrowRight className="h-4 w-4" />
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-center text-xs text-[#6E5A5C] hover:text-[#1F1718] pt-1"
                >
                  Back to Log in
                </button>
              )}
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
