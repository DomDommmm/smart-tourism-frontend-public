import { motion } from 'framer-motion';
import { CloudRain, Shield, Wifi, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getAuthToken } from '../../utils/api';

const Hero = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate(getAuthToken() ? '/dashboard' : '/register');
  };

  return (
    <section className="relative pt-32 pb-20 px-6 overflow-hidden">
      {/* Background Blobs */}
      <div className="absolute top-0 right-0 -z-10 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/4" />
      <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-3xl -translate-x-1/4 translate-y-1/4" />

      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
        {/* Left Content */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-primary text-sm font-bold animate-bounce-slow">
            <Shield size={16} />
            <span>AI-Powered Safety & Location Engine</span>
          </div>

          <h1 className="text-5xl lg:text-7xl font-bold leading-tight text-dark-bg">
            Find the <span className="gradient-text">Best Place</span> Around You Instantly
          </h1>

          <p className="text-lg text-slate-600 max-w-lg leading-relaxed">
            AI-powered recommendations based on real-time weather, safety, vibe, and your unique preferences. Discover workspaces, cafes, and shelters that match your mood.
          </p>

          <div className="flex flex-wrap gap-4">
            <Button type="button" size="lg" className="group" onClick={handleGetStarted}>
              Get Started <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </motion.div>

        {/* Right Visuals */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, rotateY: -20 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative perspective-1000"
        >
          {/* Main Mockup Card */}
          <Card className="p-2 bg-slate-50 border-4 border-white shadow-2xl relative z-10 overflow-hidden">
             <img 
               src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1000" 
               alt="Map Mockup" 
               className="rounded-xl w-full h-[450px] object-cover grayscale-[0.2] opacity-90"
             />
             
             {/* Floating UI Elements */}
             <motion.div 
               animate={{ y: [0, -10, 0] }}
               transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
               className="absolute top-8 right-8 glass p-4 rounded-2xl shadow-xl border border-white/40 w-48"
             >
               <div className="flex items-center gap-3 mb-3">
                 <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white">
                   <CloudRain size={20} />
                 </div>
                 <div>
                   <div className="text-xs text-slate-500 font-medium">Weather</div>
                   <div className="text-sm font-bold">Rainy, 18°C</div>
                 </div>
               </div>
               <div className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded-lg">
                 Suggestion: Indoor Only
               </div>
             </motion.div>

             <motion.div 
               animate={{ y: [0, 10, 0] }}
               transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
               className="absolute bottom-12 -left-8 glass p-4 rounded-2xl shadow-xl border border-white/40 w-64"
             >
               <div className="flex items-center gap-3 mb-3">
                 <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center text-white">
                   <Wifi size={20} />
                 </div>
                 <div className="flex-1">
                   <div className="text-sm font-bold">The Coffee House</div>
                   <div className="flex gap-1 mt-1">
                     <div className="w-full h-1 bg-secondary rounded-full" />
                     <div className="w-full h-1 bg-secondary rounded-full" />
                     <div className="w-full h-1 bg-secondary rounded-full" />
                     <div className="w-1/2 h-1 bg-slate-200 rounded-full" />
                   </div>
                 </div>
                 <div className="text-[10px] font-bold text-secondary">85% Wifi</div>
               </div>
               <div className="flex justify-between items-center text-[10px] text-slate-400">
                 <span>Quiet Zone</span>
                 <span>400m away</span>
               </div>
             </motion.div>
          </Card>
          
          {/* Decorative Elements */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-accent/20 rounded-full blur-2xl -z-10" />
          <div className="absolute -top-6 -left-6 w-24 h-24 bg-primary/20 rounded-full blur-2xl -z-10" />
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
