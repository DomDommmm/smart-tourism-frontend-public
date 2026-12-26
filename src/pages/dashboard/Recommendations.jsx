import { motion } from 'framer-motion';
import { MapPin, Star } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

const Recommendations = () => {
  const categories = ["All", "Cafes", "Workspaces", "Libraries", "Shelters", "Outdoor"];
  
  const places = [
    { name: "Tech Haven", cat: "Workspace", match: 99, rating: 4.9, dist: "200m", tags: ["Fast Wifi", "Silent"] },
    { name: "Brew & Bytes", cat: "Cafe", match: 92, rating: 4.7, dist: "500m", tags: ["Power Outlets", "Vibrant"] },
    { name: "The Quiet Corner", cat: "Library", match: 88, rating: 4.5, dist: "1.2km", tags: ["Silent", "Books"] },
    { name: "Sky Garden", cat: "Outdoor", match: 75, rating: 4.8, dist: "2km", tags: ["Great View", "Fresh Air"] },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-dark-bg">Recommendations</h1>
          <p className="text-slate-500">Discover places tailored to your current context and mood.</p>
        </div>
        <div className="flex gap-2 bg-surface p-1 rounded-2xl shadow-sm border border-slate-100">
          {categories.map((cat, i) => (
            <button key={cat} className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${i === 0 ? 'bg-primary text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {places.map((place, i) => (
          <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }}>
            <Card className="hover:border-primary/50 cursor-pointer transition-all h-full">
              <div className="h-40 bg-slate-100 relative">
                <div className="absolute top-3 left-3 bg-surface/90 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-bold text-primary shadow-sm border border-primary/10">
                  {place.match}% AI Match
                </div>
              </div>
              <CardBody className="space-y-3">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold">{place.name}</h3>
                  <Badge variant="slate" className="text-[10px]">{place.cat}</Badge>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1"><Star size={12} fill="currentColor" className="text-yellow-400" /> {place.rating}</span>
                  <span className="flex items-center gap-1"><MapPin size={12} /> {place.dist}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-2">
                  {place.tags.map(tag => (
                    <span key={tag} className="text-[9px] px-2 py-0.5 bg-slate-50 text-slate-500 rounded-md border border-slate-100">{tag}</span>
                  ))}
                </div>
                <Button variant="secondary" className="w-full mt-4 text-xs py-2">View Details</Button>
              </CardBody>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Recommendations;
