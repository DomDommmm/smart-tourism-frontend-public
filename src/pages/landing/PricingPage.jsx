import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Sparkles, HelpCircle, ShieldCheck, Loader2, AlertTriangle } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from './Navbar';
import Button from '../../components/ui/Button';
import { apiRequest, getStoredUser } from '../../utils/api';

const PricingPage = () => {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [billingPeriod, setBillingPeriod] = useState('monthly'); // 'monthly' or 'annually'
  const [upgradingPlan, setUpgradingPlan] = useState(null);

  const planLevels = { normal: 0, plus: 1, premium: 2 };
  const userLevel = planLevels[user?.role || 'normal'];
  const [showModal, setShowModal] = useState(false);
  const [pendingPlan, setPendingPlan] = useState(null);

  const handleUpgradeClick = (planName) => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role === 'plus' && planName.toLowerCase() === 'premium') {
      setPendingPlan(planName);
      setShowModal(true);
    } else {
      executeUpgrade(planName);
    }
  };

  const executeUpgrade = async (planName) => {
    setShowModal(false);
    if (!user || planName.toLowerCase() === 'normal') return;

    setUpgradingPlan(planName);
    try {
      const response = await apiRequest('/payments/vnpay/create-url', {
        method: 'POST',
        body: {
          plan: planName.toLowerCase(),
          billingPeriod
        }
      });
      
      if (response?.data?.paymentUrl) {
        window.location.assign(response.data.paymentUrl);
      } else {
        throw new Error('Failed to initiate payment');
      }
    } catch (err) {
      console.error('Upgrade failed:', err);
      alert(err.message || 'Failed to upgrade plan. Please try again.');
    } finally {
      setUpgradingPlan(null);
    }
  };

  // Pricing details exactly as requested: 0 VND, 20k VND, 100k VND
  const plans = [
    {
      name: 'Normal',
      priceMonthly: 0,
      priceAnnually: 0,
      desc: 'Perfect for casual explorers getting started.',
      features: [
        { text: 'Basic place recommendations', included: true },
        { text: 'Standard search speed', included: true },
        { text: 'Ad-supported experience', included: true },
        { text: 'Max 3 favorites saved', included: true },
        { text: 'Weather sync routing', included: false },
        { text: 'SOS safety platform access', included: false },
        { text: 'Group travel planning', included: false },
      ],
      ctaText: 'Get Started',
      variant: 'secondary',
      popular: false,
    },
    {
      name: 'Plus',
      priceMonthly: 20000,
      priceAnnually: 16000, // 20% discount on annually: 16k VND / month
      desc: 'Great for active travelers seeking more options.',
      features: [
        { text: 'Advanced place recommendations', included: true },
        { text: 'Priority search speed', included: true },
        { text: 'Ad-free experience', included: true },
        { text: 'Max 20 favorites saved', included: true },
        { text: 'Basic weather sync routing', included: true },
        { text: 'SOS safety platform access', included: false },
        { text: 'Group travel planning', included: false },
      ],
      ctaText: 'Choose Plus',
      variant: 'primary',
      popular: true,
    },
    {
      name: 'Premium',
      priceMonthly: 100000,
      priceAnnually: 80000, // 20% discount on annually: 80k VND / month
      desc: 'The ultimate tool for groups and power users.',
      features: [
        { text: 'Ultra-fast search speed (<500ms)', included: true },
        { text: 'Unlimited favorites saved', included: true },
        { text: 'Real-time weather rerouting', included: true },
        { text: 'Full SOS safety platform access', included: true },
        { text: 'Custom group travel planning', included: true },
        { text: 'Dedicated 24/7 priority support', included: true },
        { text: 'Full admin analytics dashboard', included: true },
      ],
      ctaText: 'Choose Premium',
      variant: 'secondary',
      popular: false,
    }
  ];

  const faqs = [
    {
      q: 'Can I cancel my subscription anytime?',
      a: 'Yes, absolutely. You can cancel your subscription at any time from your settings panel. You will retain access to your premium features until the end of your billing cycle.'
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept all major credit cards, local bank transfers, and popular e-wallets like MoMo, ZaloPay, and ShopeePay.'
    },
    {
      q: 'Is there a difference in features between monthly and annual plans?',
      a: 'No, the features are identical. Choosing an annual plan simply saves you 20% on the overall subscription cost.'
    },
    {
      q: 'How does the Group planning feature work?',
      a: 'Our Group features allow you to coordinate trips in real-time, share location pins, track group members safety statuses, and collectively decide on places based on unified preferences.'
    }
  ];

  const formatPrice = (price) => {
    if (price === 0) return '0đ';
    return `${price.toLocaleString('vi-VN')}đ`;
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 px-6 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold"
          >
            <Sparkles size={16} />
            <span>Pricing Plans</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-black tracking-tight text-dark-bg"
          >
            Simple, Transparent <span className="gradient-text">Pricing</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 text-lg max-w-xl mx-auto"
          >
            Find the plan that matches your travel style. Upgrade, downgrade, or cancel anytime.
          </motion.p>

          {/* Toggle Switch */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="pt-6 flex justify-center items-center gap-4"
          >
            <span className={`text-sm font-bold transition-colors ${billingPeriod === 'monthly' ? 'text-dark-bg' : 'text-slate-400'}`}>
              Billed Monthly
            </span>
            <button
              onClick={() => setBillingPeriod(billingPeriod === 'monthly' ? 'annually' : 'monthly')}
              className="w-16 h-9 bg-slate-200 hover:bg-slate-300 rounded-full p-1 transition-colors relative focus:outline-none"
              aria-label="Toggle billing cycle"
            >
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="w-7 h-7 bg-primary rounded-full shadow-md"
                style={{
                  float: billingPeriod === 'monthly' ? 'left' : 'right'
                }}
              />
            </button>
            <span className={`text-sm font-bold transition-colors ${billingPeriod === 'annually' ? 'text-dark-bg' : 'text-slate-400'} flex items-center gap-1.5`}>
              Billed Annually <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full font-extrabold font-mono">Save 20%</span>
            </span>
          </motion.div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
          {plans.map((plan, i) => {
            const price = billingPeriod === 'monthly' ? plan.priceMonthly : plan.priceAnnually;
            const isUpgrading = upgradingPlan === plan.name;
            const planLevel = planLevels[plan.name.toLowerCase()];
            
            let buttonText = plan.ctaText;
            let isDisabled = false;

            if (user) {
              if (planLevel < userLevel) {
                isDisabled = true;
                buttonText = 'Included in Current Plan';
              } else if (planLevel === userLevel) {
                isDisabled = true;
                buttonText = 'Current Plan';
              } else if (planLevel > userLevel) {
                buttonText = `Upgrade to ${plan.name}`;
                isDisabled = false;
              }
            }
            
            return (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                whileHover={{ y: -8 }}
                className={`rounded-[2.5rem] p-8 md:p-10 flex flex-col justify-between relative transition-all duration-300 ${
                  plan.popular
                    ? 'bg-surface border-2 border-primary shadow-xl shadow-primary/5'
                    : 'bg-surface border border-slate-100 shadow-lg shadow-slate-100/40'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full flex items-center gap-1 shadow-md shadow-primary/20">
                    <ShieldCheck size={14} /> Most Popular
                  </div>
                )}

                <div className="space-y-6">
                  {/* Title & Desc */}
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-dark-bg">{plan.name}</h3>
                    <p className="text-slate-400 text-sm">{plan.desc}</p>
                  </div>

                  {/* Pricing */}
                  <div className="pt-2 border-b border-slate-50 pb-6">
                    <div className="flex items-baseline">
                      <span className="text-4xl md:text-5xl font-black text-dark-bg tracking-tight">
                        {formatPrice(price)}
                      </span>
                      <span className="text-slate-400 text-sm ml-2 font-semibold">
                        / {billingPeriod === 'monthly' ? 'month' : 'month, billed annually'}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="space-y-4 pt-2">
                    {plan.features.map((feat, idx) => (
                      <div key={idx} className="flex gap-3 items-start text-sm">
                        {feat.included ? (
                          <div className="w-5 h-5 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={12} strokeWidth={3} />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 mt-0.5">
                            <X size={12} strokeWidth={3} />
                          </div>
                        )}
                        <span className={feat.included ? 'text-slate-600 font-semibold' : 'text-slate-400 line-through'}>
                          {feat.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8">
                  <Button
                    variant={plan.variant}
                    className="w-full py-4 text-sm font-bold shadow-soft hover:scale-[1.02]"
                    onClick={() => handleUpgradeClick(plan.name)}
                    disabled={upgradingPlan !== null || isDisabled}
                  >
                    {isUpgrading ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 size={16} className="animate-spin" /> Upgrading...
                      </span>
                    ) : (
                      buttonText
                    )}
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* FAQ Section */}
        <section className="mt-32 max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-black text-dark-bg flex items-center justify-center gap-2">
              <HelpCircle className="text-primary" size={28} /> Frequently Asked Questions
            </h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Everything you need to know about our plans, payments, and features.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-surface border border-slate-100 p-6 rounded-3xl shadow-soft space-y-3 hover:shadow-lg transition-shadow duration-300"
              >
                <h3 className="font-bold text-dark-bg text-base">{faq.q}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{faq.a}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Banner CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mt-24 bg-primary text-white p-8 md:p-12 rounded-[2.5rem] text-center max-w-5xl mx-auto shadow-xl shadow-primary/20 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-black/5" />
          <div className="absolute top-0 right-0 w-64 h-64 bg-surface/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
          <div className="relative z-10 space-y-6">
            <h3 className="text-2xl md:text-3xl font-black">Still have questions?</h3>
            <p className="text-white/80 max-w-lg mx-auto text-sm md:text-base">
              Need custom volume integration, custom database solutions or custom enterprise agreements? Talk to our travel experts.
            </p>
            <div className="pt-2">
              <Link to="/contact">
                <Button size="lg" className="bg-surface text-primary hover:bg-slate-50 mx-auto">
                  Contact Sales
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-surface rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8 space-y-6">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-dark-bg">Confirm Upgrade</h3>
                  <p className="text-slate-500 mt-2 leading-relaxed">
                    You are currently on the <span className="font-bold text-dark-bg">Plus</span> plan, which is active until <span className="font-bold text-dark-bg">{user?.subscriptionExpiresAt ? new Date(user.subscriptionExpiresAt).toLocaleDateString() : 'its expiration'}</span>.
                  </p>
                  <p className="text-slate-500 mt-2 leading-relaxed">
                    Upgrading to <span className="font-bold text-dark-bg">Premium</span> now will immediately cancel your current plan <span className="font-bold text-primary">without a refund</span> for the remaining time. 
                  </p>
                </div>
                
                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <Button variant="secondary" className="flex-1" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" className="flex-1" onClick={() => executeUpgrade(pendingPlan)}>
                    Confirm Upgrade
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PricingPage;
