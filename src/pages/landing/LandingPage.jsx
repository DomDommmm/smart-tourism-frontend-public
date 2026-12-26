import Navbar from './Navbar';
import Hero from './Hero';
import Features from './Features';
import { motion } from 'framer-motion';
import { MapPin, Search, Star } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-surface">
      <Navbar />
      <main>
        <Hero />

        <Features />

        {/* How It Works */}
        <section className="py-24 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-dark-bg mb-4">How It Works</h2>
              <p className="text-slate-500">Discover your perfect spot in three simple steps.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-12 relative">
              {/* Connector Line */}
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2 -z-10" />
              
              {[
                { icon: <MapPin />, title: "1. Share Location", desc: "Allow access to your GPS to see what's nearby." },
                { icon: <Search />, title: "2. AI Analyze", desc: "Our engine checks weather, vibe, and wifi levels." },
                { icon: <Star />, title: "3. Smart Choice", desc: "Receive ranked suggestions tailored to you." },
              ].map((step, i) => (
                <div key={i} className="bg-surface p-8 rounded-3xl border border-slate-100 text-center space-y-4 shadow-soft">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold">{step.title}</h3>
                  <p className="text-slate-500 text-sm">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 px-6">
          <motion.div 
            whileInView={{ scale: [0.95, 1], opacity: [0, 1] }}
            className="max-w-5xl mx-auto animated-gradient p-12 md:p-20 rounded-[3rem] text-center text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative z-10 space-y-8">
              <h2 className="text-4xl md:text-6xl font-bold">Ready to discover <br/> smarter places?</h2>
              <p className="text-lg text-white/80 max-w-xl mx-auto">
                Join thousands of users who are already exploring their cities with the power of AI.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link to="/register">
                  <Button size="lg" className="bg-surface text-primary hover:bg-slate-50">
                    Create Free Account
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-surface/10">
                    Contact Sales
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
