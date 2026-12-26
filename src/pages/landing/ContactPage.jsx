import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageSquare, Sparkles } from 'lucide-react';
import Navbar from './Navbar';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email address format';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Message cannot be empty';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters long';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    setFormData({
      ...formData,
      [field]: e.target.value
    });
    if (errors[field]) {
      setErrors({
        ...errors,
        [field]: ''
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    // Simulate API delay
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 px-6 max-w-7xl mx-auto w-full">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold"
          >
            <Sparkles size={16} />
            <span>Support & Partnership</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-black tracking-tight text-dark-bg"
          >
            Get in Touch with <span className="gradient-text">SmartPlace AI</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 text-lg max-w-xl mx-auto"
          >
            Have a question, feedback, or want to collaborate? Fill out the form or reach us through our channels.
          </motion.p>
        </div>

        {/* Contact Content Grid */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 max-w-6xl mx-auto">
          {/* Contact Information */}
          <div className="lg:col-span-5 relative">
            <div className="bg-zinc-950 text-white p-8 md:p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden space-y-8">
              <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />

              <div className="space-y-3 relative z-10">
                <h2 className="text-2xl font-bold">Contact Information</h2>
                <p className="text-slate-300 text-sm leading-relaxed">
                  We value your feedback and are here to assist you with any questions about our AI locations recommendations.
                </p>
              </div>

              <div className="space-y-6 relative z-10 pt-4">
                {[
                  { icon: <Mail size={22} />, label: "Email Us", val: "smartplace@example.com", href: "mailto:smartplace@example.com" },
                  { icon: <Phone size={22} />, label: "Call Us", val: "+84 123456789", href: "tel:+84123456789" },
                  { icon: <MapPin size={22} />, label: "Our Office", val: "Ho Chi Minh University of Science, Linh Trung District, Thu ThuDuc City, Vietnam", href: "https://www.google.com/maps/place/Tr%C6%B0%E1%BB%9Dng+%C4%90%E1%BA%A1i+h%E1%BB%8Dc+Khoa+h%E1%BB%8Dc+T%E1%BB%B1+nhi%C3%AAn,+%C4%90HQG-HCM,+C%C6%A1+s%E1%BB%9F+Linh+Trung./@10.8752859,106.793308,17z/data=!3m1!4b1!4m6!3m5!1s0x3174d8a1768e1d03:0x38d3ea53e0581ae0!8m2!3d10.8752807!4d106.7981789!16s%2Fg%2F1tj5hn2m?entry=ttu&g_ep=EgoyMDI2MDYwMy4xIKXMDSoASAFQAw%3D%3D" },
                  { icon: <Clock size={22} />, label: "Working Hours", val: "Monday - Saturday: 8:00 AM - 5:00 PM" }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 items-start group">
                    <div className="w-12 h-12 rounded-2xl bg-surface/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300 shrink-0">
                      {item.icon}
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">{item.label}</div>
                      {item.href ? (
                        <a href={item.href} target="_blank" rel="noopener noreferrer" className="text-white hover:text-primary transition-colors text-sm font-semibold block leading-relaxed break-words">
                          {item.val}
                        </a>
                      ) : (
                        <div className="text-white text-sm font-semibold leading-relaxed">
                          {item.val}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Decorative design element */}
              <div className="pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                <span>© 2026 SmartPlace AI Project</span>
                <span className="flex items-center gap-1"><Sparkles size={12} className="text-primary animate-pulse" /> Premium Support</span>
              </div>
            </div>
          </div>

          {/* Form Card - Right */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 bg-surface border border-slate-100 rounded-[2.5rem] p-8 md:p-10 shadow-xl shadow-slate-100/50 min-h-[500px] flex flex-col justify-center"
          >
            <AnimatePresence mode="wait">
              {!isSubmitted ? (
                <motion.form
                  key="contact-form"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSubmit}
                  className="space-y-6"
                >
                  <h3 className="text-xl font-bold text-dark-bg flex items-center gap-2 mb-2">
                    <MessageSquare className="text-primary" size={22} /> Send a Message
                  </h3>

                  <div className="grid md:grid-cols-2 gap-6">
                    <Input
                      label="Full Name"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={handleChange('name')}
                      error={errors.name}
                      required
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={handleChange('email')}
                      error={errors.email}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">
                      Subject
                    </label>
                    <select
                      value={formData.subject}
                      onChange={handleChange('subject')}
                      className="w-full bg-surface border border-slate-200 rounded-xl px-4 py-3 outline-none transition-all duration-200 focus:border-primary focus:ring-4 focus:ring-primary/5 text-sm"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Bug Report">Bug Report</option>
                      <option value="Feature Request">Feature Request</option>
                      <option value="Collaboration">Collaboration / Partnership</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">
                      Message
                    </label>
                    <textarea
                      placeholder="Write your message here..."
                      rows={5}
                      value={formData.message}
                      onChange={handleChange('message')}
                      className={`w-full bg-surface border border-slate-200 rounded-xl px-4 py-3 outline-none transition-all duration-200 focus:border-primary focus:ring-4 focus:ring-primary/5 text-sm resize-none ${errors.message ? 'border-danger focus:border-danger focus:ring-danger/5' : ''}`}
                      required
                    />
                    {errors.message && <p className="text-xs text-danger ml-1">{errors.message}</p>}
                  </div>

                  <Button type="submit" size="lg" className="w-full mt-4 group relative overflow-hidden" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Sending Message...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Send Message <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                      </span>
                    )}
                  </Button>
                </motion.form>
              ) : (
                <motion.div
                  key="success-screen"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, type: 'spring' }}
                  className="text-center space-y-6 py-8"
                >
                  <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-500 shadow-lg shadow-green-100/50">
                    <CheckCircle2 size={48} className="animate-bounce-slow" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-dark-bg">Message Received!</h3>
                    <p className="text-slate-500 text-sm max-w-md mx-auto">
                      Thank you for contacting us, <span className="font-bold text-dark-bg">{formData.name}</span>. We've received your inquiry regarding <span className="font-bold text-primary">"{formData.subject}"</span> and our team will get back to you shortly at <span className="font-semibold text-slate-700">{formData.email}</span>.
                    </p>
                  </div>
                  <div className="pt-4">
                    <Button variant="secondary" onClick={() => {
                      setIsSubmitted(false);
                      setFormData({ name: '', email: '', subject: 'General Inquiry', message: '' });
                    }}>
                      Send Another Message
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

    </div>
  );
};

export default ContactPage;
