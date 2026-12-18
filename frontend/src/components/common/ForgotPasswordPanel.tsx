import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, RotateCw } from 'lucide-react';
import { BackendApiService } from '../../services/api';

const inputClass =
  'w-full min-h-12 rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

/**
 * "Forgot password" in two steps: 1) email → a 6-digit code is emailed, 2) code + new password.
 * Works for every portal (student, company, staff/admin).
 */
export const ForgotPasswordPanel: React.FC<{
  initialEmail: string;
  /** Back to sign-in; `email` is set after a successful reset so it can be prefilled. */
  onBack: (result?: { email: string; changed: boolean }) => void;
}> = ({ initialEmail, onBack }) => {
  const [step, setStep] = useState<'EMAIL' | 'CODE'>('EMAIL');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await BackendApiService.requestPasswordReset(email.trim());
      setStep('CODE');
      setResendIn(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('The new password must have at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await BackendApiService.resetPassword(email.trim(), code.trim(), password);
      onBack({ email: email.trim(), changed: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset the password. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onBack()}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[#0C5A91] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </button>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-[#F3FAEC] p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#3E7D25]">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <p className="text-base font-black text-[#012B53]">Reset your password</p>
          <p className="mt-0.5 text-sm text-slate-600">
            {step === 'EMAIL'
              ? "Enter your account email. We'll send you a 6-digit code."
              : <>We sent a 6-digit code to <strong className="text-[#012B53]">{email}</strong> if it has an account. It is valid for 10 minutes.</>}
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {step === 'EMAIL' ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Account email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold disabled:opacity-60 cursor-pointer"
            style={{ background: '#012B53', color: '#FFFFFF' }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            {busy ? 'Sending code...' : 'Email me a code'}
          </button>
        </form>
      ) : (
        <form onSubmit={resetPassword} className="space-y-4">
          <div>
            <label htmlFor="reset-code" className="mb-1.5 block text-sm font-semibold text-slate-700">6-digit code</label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-code"
                required
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className={`${inputClass} font-mono text-lg tracking-[0.4em]`}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-sm">
              <span className="text-slate-500">Check your inbox and spam folder.</span>
              <button
                type="button"
                disabled={resendIn > 0 || busy}
                onClick={() => void sendCode()}
                className="inline-flex min-h-9 items-center gap-1 font-bold text-[#0C5A91] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer disabled:cursor-default"
              >
                <RotateCw className="h-3.5 w-3.5" /> {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-password" className="mb-1.5 block text-sm font-semibold text-slate-700">New password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm new password</label>
            <div className="relative">
              <CheckCircle2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Type it again"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold disabled:opacity-60 cursor-pointer"
            style={{ background: '#012B53', color: '#FFFFFF' }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {busy ? 'Saving...' : 'Set new password'}
          </button>
          <button
            type="button"
            onClick={() => { setStep('EMAIL'); setCode(''); setError(null); }}
            className="w-full text-center text-sm font-semibold text-slate-500 hover:text-[#012B53] cursor-pointer"
          >
            Use a different email
          </button>
        </form>
      )}
    </div>
  );
};
