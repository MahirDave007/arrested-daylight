import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/react';
import { Mail, Phone, ShieldCheck, ArrowLeft, KeyRound, AlertTriangle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAppAuth } from '../components/auth/ClerkAuthProvider';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const LocalOwnerOtpSignIn = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectUrl = params.get('redirect_url') || '/admin';
  const { isLoaded, isSignedIn, smtpConfigured, adminEmailHint, completeLocalLogin } = useAppAuth();

  const [step, setStep] = useState('request'); // 'request' | 'verify'
  const [email, setEmail] = useState(adminEmailHint || 'arresteddaylightsign@gmail.com');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [sentInfo, setSentInfo] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (isLoaded && isSignedIn) {
    return <Navigate to={redirectUrl} replace />;
  }

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setStatusError('');
    if (!email.trim() || !phone.trim()) {
      setStatusError('Please enter the owner Gmail and registered phone number.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${API}/local-auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), phone: phone.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Could not send OTP.');
      }
      setSentInfo(data);
      setStep('verify');
      setCooldown(30);
      toast.success(`6-digit OTP sent to ${data.email}`);
    } catch (err) {
      setStatusError(err.message || 'Failed to send OTP.');
      toast.error(err.message || 'Failed to send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setStatusError('');
    const cleanedOtp = otp.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setStatusError('Please enter the 6-digit OTP code sent to your Gmail.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${API}/local-auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          otp: cleanedOtp,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Invalid or expired OTP.');
      }
      completeLocalLogin(data.token, data.email);
      toast.success('Signed in to Inquiries Dashboard');
      navigate(redirectUrl, { replace: true });
    } catch (err) {
      setStatusError(err.message || 'OTP verification failed.');
      toast.error(err.message || 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden" data-testid="local-otp-signin-card">
      <div className="bg-slate-900 px-6 py-6 text-center">
        <img
          src="/arrested-daylight-logo.png"
          alt="Arrested Daylight"
          className="h-16 w-auto mx-auto mb-3"
        />
        <h1 className="text-xl font-bold text-white">Owner Dashboard Login</h1>
        <p className="text-slate-300 text-sm mt-1">
          Gmail + Phone Verification via 6-digit OTP
        </p>
      </div>

      <div className="p-6 sm:p-8 space-y-5">
        {!smtpConfigured && (
          <div
            className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-start gap-3"
            data-testid="smtp-setup-notice"
          >
            <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
            <div>
              <p className="font-semibold">Gmail SMTP App Password needed</p>
              <p className="mt-1 text-amber-800 leading-relaxed">
                Add <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs font-mono">GMAIL_APP_PASSWORD</code> to{' '}
                <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs font-mono">backend/.env</code> for{' '}
                <span className="font-medium">{adminEmailHint}</span> and restart the backend to receive OTP emails.
              </p>
            </div>
          </div>
        )}

        {statusError && (
          <div
            className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
            data-testid="auth-error-banner"
          >
            {statusError}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <Label htmlFor="owner-email">Owner Gmail Address</Label>
              <div className="relative mt-1">
                <Mail size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  id="owner-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="arresteddaylightsign@gmail.com"
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="owner-phone">Registered Phone Number</Label>
              <div className="relative mt-1">
                <Phone size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  id="owner-phone"
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9825026811"
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={busy}
              data-testid="request-otp-button"
              className="w-full bg-red-600 hover:bg-red-700 text-white py-5 text-base font-semibold gap-2"
            >
              <ShieldCheck size={18} />
              {busy ? 'Sending OTP...' : 'Send OTP to Gmail'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-800">
              <p className="font-semibold">OTP sent to {sentInfo?.email || email}</p>
              <p className="mt-0.5 text-xs text-green-700">
                Verified phone ending in {sentInfo?.phone_last4 || '6811'} • Expires in 5 minutes
              </p>
            </div>

            <div>
              <Label htmlFor="owner-otp">6-Digit OTP Code</Label>
              <div className="relative mt-1">
                <KeyRound size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  id="owner-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="pl-10 tracking-[0.4em] font-mono text-lg text-center"
                  autoFocus
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={busy}
              data-testid="verify-otp-button"
              className="w-full bg-red-600 hover:bg-red-700 text-white py-5 text-base font-semibold"
            >
              {busy ? 'Verifying...' : 'Verify & Open Dashboard'}
            </Button>

            <div className="flex items-center justify-between pt-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setOtp('');
                  setStatusError('');
                }}
                className="text-slate-600 hover:text-slate-900"
              >
                Change details
              </button>
              <button
                type="button"
                disabled={busy || cooldown > 0}
                onClick={() => handleRequestOtp()}
                className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 disabled:text-slate-400"
              >
                <RefreshCw size={14} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-slate-100 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600 transition-colors"
          >
            <ArrowLeft size={15} />
            Back to Arrested Daylight website
          </Link>
        </div>
      </div>
    </div>
  );
};

const AuthPage = ({ mode }) => {
  const { mode: authMode } = useAppAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" data-testid="auth-page">
      {authMode === 'clerk' ? (
        mode === 'sign-up' ? (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
        ) : (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
        )
      ) : (
        <LocalOwnerOtpSignIn />
      )}
    </div>
  );
};

export default AuthPage;
