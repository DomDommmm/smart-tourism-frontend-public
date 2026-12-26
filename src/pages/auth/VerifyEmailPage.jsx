import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { apiRequest, setAuthSession } from '../../utils/api';

const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = useMemo(() => location.state?.email || '', [location.state?.email]);
  const initialMessage = useMemo(() => location.state?.message || '', [location.state?.message]);
  const [formData, setFormData] = useState({
    email: initialEmail,
    otp: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(initialMessage);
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

  const verifyEmail = async () => {
    setIsSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: {
          email: formData.email,
          otp: formData.otp
        },
        auth: false
      });

      setAuthSession(response.data);
      navigate('/dashboard', { replace: true });
    } catch (apiError) {
      setError(apiError.message || 'Could not verify email');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendOtp = async () => {
    setIsSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await apiRequest('/auth/resend-verification-otp', {
        method: 'POST',
        body: { email: formData.email },
        auth: false
      });

      setMessage(response.message || 'If this email needs verification, a new code has been sent.');
    } catch (apiError) {
      setError(apiError.message || 'Could not send verification code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await verifyEmail();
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
            One quick check <br /> before exploring.
          </h2>
          <p className="text-xl text-white/80 max-w-md">
            Confirm your email with the 6-digit code so your account is ready to use.
          </p>

          <div className="pt-8 grid grid-cols-2 gap-6">
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">OTP</div>
              <div className="text-sm text-white/60">Email code</div>
            </div>
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">5m</div>
              <div className="text-sm text-white/60">Code lifetime</div>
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
            <Link to="/register" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary">
              <ArrowLeft size={16} />
              Back to sign up
            </Link>
          </div>

          <div className="text-center lg:text-left">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck size={24} />
            </div>
            <h1 className="text-3xl font-bold text-dark-bg">Verify Email</h1>
            <p className="text-slate-500 mt-2">
              Enter the 6-digit code we sent to your email address.
            </p>
          </div>

          {message && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-danger">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="Email Address"
              type="email"
              placeholder="john@example.com"
              icon={Mail}
              value={formData.email}
              onChange={handleChange('email')}
              autoComplete="email"
              required
            />
            <Input
              label="Verification Code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              placeholder="123456"
              icon={ShieldCheck}
              value={formData.otp}
              onChange={handleChange('otp')}
              autoComplete="one-time-code"
              required
            />

            <Button type="submit" size="lg" className="w-full mt-4 group" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait...' : 'Verify Email'}
              <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                className="font-bold text-primary hover:underline disabled:opacity-50"
                onClick={resendOtp}
                disabled={isSubmitting}
              >
                Send a new code
              </button>
              <Link to="/login" state={{ email: formData.email }} className="font-bold text-slate-500 hover:text-primary">
                Sign in instead
              </Link>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
