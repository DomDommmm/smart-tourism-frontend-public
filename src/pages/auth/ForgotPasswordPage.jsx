import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { apiRequest } from '../../utils/api';

const ForgotPasswordPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = useMemo(() => location.state?.email || '', [location.state?.email]);
  const [step, setStep] = useState('request');
  const [formData, setFormData] = useState({
    email: initialEmail,
    otp: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChange = (field) => (event) => {
    const value = field === 'otp'
      ? event.target.value.replace(/\D/g, '').slice(0, 6)
      : event.target.value;

    setFormData((current) => ({
      ...current,
      [field]: value
    }));
  };

  const requestOtp = async () => {
    setIsSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: formData.email },
        auth: false
      });

      setStep('reset');
      setMessage(response.message || 'If that email exists, a reset code has been sent.');
    } catch (apiError) {
      setError(apiError.message || 'Could not send reset code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPassword = async () => {
    setIsSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: {
          email: formData.email,
          otp: formData.otp,
          newPassword: formData.newPassword,
          confirmNewPassword: formData.confirmNewPassword
        },
        auth: false
      });

      setStep('done');
      setMessage(response.message || 'Password reset successfully.');
      setFormData((current) => ({
        ...current,
        otp: '',
        newPassword: '',
        confirmNewPassword: ''
      }));
    } catch (apiError) {
      setError(apiError.message || 'Could not reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (step === 'request') {
      await requestOtp();
      return;
    }

    if (step === 'reset') {
      await resetPassword();
    }
  };

  const handleResend = async () => {
    await requestOtp();
  };

  const goToLogin = () => {
    navigate('/login', { replace: true, state: { email: formData.email } });
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 animated-gradient relative items-center justify-center p-20 overflow-hidden">
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute top-0 left-0 w-full h-full opacity-30">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-surface rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-secondary rounded-full blur-3xl animate-pulse" />
        </div>

        <div className="relative z-10 text-white space-y-8">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="w-12 h-12 bg-surface rounded-2xl flex items-center justify-center text-primary shadow-xl">
              <Sparkles size={28} />
            </div>
            <span className="text-3xl font-bold tracking-tight">SmartPlace AI</span>
          </Link>

          <h2 className="text-5xl font-bold leading-tight">
            A fresh key for <br /> your next trip.
          </h2>
          <p className="text-xl text-white/80 max-w-md">
            Use your email code to set a new password and get back to your dashboard.
          </p>

          <div className="pt-8 grid grid-cols-2 gap-6">
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">OTP</div>
              <div className="text-sm text-white/60">5 minute code</div>
            </div>
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">15m</div>
              <div className="text-sm text-white/60">Access token</div>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-surface">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md space-y-8"
        >
          <div>
            <Link to="/login" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary">
              <ArrowLeft size={16} />
              Back to sign in
            </Link>
          </div>

          <div className="text-center lg:text-left">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {step === 'done' ? <CheckCircle2 size={24} /> : <KeyRound size={24} />}
            </div>
            <h1 className="text-3xl font-bold text-dark-bg">
              {step === 'done' ? 'Password Updated' : step === 'reset' ? 'Enter Reset Code' : 'Reset Password'}
            </h1>
            <p className="text-slate-500 mt-2">
              {step === 'done'
                ? 'Your password has been changed. You can sign in with the new password now.'
                : step === 'reset'
                  ? 'Check your email for the 6-digit code and choose a new password.'
                  : 'Enter your account email and we will send a reset code if the account exists.'}
            </p>
          </div>

          {message && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-danger">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'done' ? (
            <Button type="button" size="lg" className="w-full group" onClick={goToLogin}>
              Sign In
              <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Button>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Input
                label="Email Address"
                type="email"
                placeholder="john@example.com"
                icon={Mail}
                value={formData.email}
                onChange={handleChange('email')}
                autoComplete="email"
                disabled={step === 'reset'}
                required
              />

              {step === 'reset' && (
                <>
                  <Input
                    label="Reset Code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    placeholder="123456"
                    icon={ShieldCheck}
                    value={formData.otp}
                    onChange={handleChange('otp')}
                    autoComplete="one-time-code"
                    required
                  />
                  <Input
                    label="New Password"
                    type="password"
                    placeholder="New password"
                    icon={Lock}
                    value={formData.newPassword}
                    onChange={handleChange('newPassword')}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                  <Input
                    label="Confirm New Password"
                    type="password"
                    placeholder="Confirm new password"
                    icon={Lock}
                    value={formData.confirmNewPassword}
                    onChange={handleChange('confirmNewPassword')}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </>
              )}

              <Button type="submit" size="lg" className="w-full mt-4 group" disabled={isSubmitting}>
                {isSubmitting ? 'Please wait...' : step === 'reset' ? 'Reset Password' : 'Send Reset Code'}
                <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Button>

              {step === 'reset' && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <button
                    type="button"
                    className="font-bold text-primary hover:underline disabled:opacity-50"
                    onClick={handleResend}
                    disabled={isSubmitting}
                  >
                    Send a new code
                  </button>
                  <button
                    type="button"
                    className="font-bold text-slate-500 hover:text-primary"
                    onClick={() => {
                      setStep('request');
                      setMessage('');
                      setError('');
                    }}
                  >
                    Use another email
                  </button>
                </div>
              )}
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
