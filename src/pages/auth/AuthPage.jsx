import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Mail, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { apiRequest, setAuthSession } from '../../utils/api';

const AuthPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.pathname !== '/register';
  const [formData, setFormData] = useState({
    name: '',
    email: location.state?.email || '',
    password: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (event) => {
    setFormData((current) => ({
      ...current,
      [field]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : { name: formData.name, email: formData.email, password: formData.password };

      const response = await apiRequest(isLogin ? '/auth/login' : '/auth/register', {
        method: 'POST',
        body: payload,
        auth: false
      });

      if (!isLogin && response.data?.requiresEmailVerification) {
        navigate('/verify-email', {
          replace: true,
          state: {
            email: formData.email,
            message: response.message
          }
        });
        return;
      }

      setAuthSession(response.data);
      navigate('/dashboard', { replace: true });
    } catch (apiError) {
      if (isLogin && apiError.status === 403 && apiError.message?.includes('Email chưa được xác minh')) {
        navigate('/verify-email', {
          state: {
            email: formData.email,
            message: apiError.message
          }
        });
        return;
      }

      setError(apiError.message || 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMode = () => {
    setError('');
    navigate(isLogin ? '/register' : '/login');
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
            The future of <br/> location intelligence.
          </h2>
          <p className="text-xl text-white/80 max-w-md">
            Join explorers who use context-aware recommendations to find better places in real time.
          </p>

          <div className="pt-8 grid grid-cols-2 gap-6">
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">GPS</div>
              <div className="text-sm text-white/60">Location aware</div>
            </div>
            <div className="glass p-6 rounded-2xl border-white/20">
              <div className="text-3xl font-bold mb-1">24/7</div>
              <div className="text-sm text-white/60">Safety monitor</div>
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
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold text-dark-bg">{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
            <p className="text-slate-500 mt-2">
              {isLogin ? 'Enter your details to access your dashboard.' : 'Start your journey with us today.'}
            </p>
          </div>



          <form className="space-y-4" onSubmit={handleSubmit}>
            {!isLogin && (
              <Input
                label="Full Name"
                placeholder="John Doe"
                icon={User}
                value={formData.name}
                onChange={handleChange('name')}
                autoComplete="name"
                required
              />
            )}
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
              label="Password"
              type="password"
              placeholder="Password"
              icon={Lock}
              value={formData.password}
              onChange={handleChange('password')}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
            />

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-danger">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {isLogin && (
              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  state={{ email: formData.email }}
                  className="text-sm font-bold text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full mt-4 group" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
              <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button 
              type="button"
              onClick={toggleMode}
              className="ml-2 font-bold text-primary hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;
