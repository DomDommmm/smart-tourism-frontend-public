import { motion } from 'framer-motion';
import { 
  Navigation, 
  VolumeX, 
  Wifi, 
  Umbrella, 
  Clock, 
  ShieldCheck, 
  Heart, 
  Star 
} from 'lucide-react';

const features = [
  {
    icon: <Navigation className="text-blue-500" />,
    title: "Nearby Filtering",
    desc: "Smart hyper-local detection that finds places within your walking radius."
  },
  {
    icon: <VolumeX className="text-purple-500" />,
    title: "Quiet Cafe Detection",
    desc: "AI analysis of historical noise levels to find the perfect study spot."
  },
  {
    icon: <Wifi className="text-secondary" />,
    title: "Strong Wifi Scoring",
    desc: "Verified speed tests and stability ratings for remote workers."
  },
  {
    icon: <Umbrella className="text-accent" />,
    title: "Rain Shelter Suggestions",
    desc: "Instantly reroutes you to the nearest dry spot when weather turns."
  },
  {
    icon: <Clock className="text-orange-500" />,
    title: "Open Now Detection",
    desc: "Real-time status tracking so you never arrive at a closed door."
  },
  {
    icon: <ShieldCheck className="text-green-500" />,
    title: "Safety Alerts",
    desc: "Community-driven safety ratings and real-time area incidents."
  },
  {
    icon: <Heart className="text-danger" />,
    title: "Heartbeat Emergency",
    desc: "A one-tap system to share location with emergency contacts."
  },
  {
    icon: <Star className="text-yellow-500" />,
    title: "Favorites System",
    desc: "Save your go-to spots and get AI alerts when they are less crowded."
  }
];

const Features = () => {
  return (
    <section id="features" className="py-24 px-6 bg-slate-50/50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-sm font-bold text-primary uppercase tracking-[0.2em]">Features</h2>
          <p className="text-4xl font-bold text-dark-bg">Everything You Need To Explore Smarter</p>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Our AI engine processes millions of data points to give you the most relevant, context-aware place recommendations.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group p-8 bg-surface rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-dark-bg mb-3">{feature.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
