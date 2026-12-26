import { Link } from 'react-router-dom';
import { Sparkles, Send, Ghost, Globe, Mail } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-surface border-t border-slate-100 pt-20 pb-10 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white">
                <Sparkles size={24} />
              </div>
              <span className="text-xl font-bold tracking-tight text-dark-bg">
                SmartPlace <span className="text-primary">AI</span>
              </span>
            </Link>
            <p className="text-slate-500 text-sm leading-relaxed">
              Making cities more accessible and enjoyable through context-aware AI location intelligence.
            </p>
            <div className="flex gap-4">
              {[Send, Ghost, Globe].map((Icon, i) => (
                <a key={i} href="#" className="w-10 h-10 rounded-full border border-slate-100 flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary transition-colors">
                  <Icon size={20} />
                </a>
              ))}
              <Link to="/contact" className="w-10 h-10 rounded-full border border-slate-100 flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary transition-colors">
                <Mail size={20} />
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-dark-bg mb-6">Product</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li><a href="/#features" className="hover:text-primary">Features</a></li>
              <li><a href="#" className="hover:text-primary">Integrations</a></li>
              <li><Link to="/pricing" className="hover:text-primary">Pricing</Link></li>
              <li><a href="#" className="hover:text-primary">Changelog</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-dark-bg mb-6">Company</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li><a href="#" className="hover:text-primary">About Us</a></li>
              <li><a href="#" className="hover:text-primary">Careers</a></li>
              <li><a href="#" className="hover:text-primary">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary">Terms of Service</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-dark-bg mb-6">Newsletter</h4>
            <p className="text-sm text-slate-500 mb-4">Stay updated with the latest AI features.</p>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="Email address" 
                className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-sm outline-none focus:border-primary flex-1"
              />
              <button className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold">
                Join
              </button>
            </div>
          </div>
        </div>

        <div className="pt-10 border-t border-slate-50 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-slate-400 text-sm">
            © 2026 SmartPlace AI. All rights reserved.
          </p>
          <div className="flex gap-8 text-sm text-slate-400">
            <a href="#" className="hover:text-primary">Security</a>
            <a href="#" className="hover:text-primary">Status</a>
            <Link to="/contact" className="hover:text-primary">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
