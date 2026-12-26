import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Sparkles, Menu, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import { cn } from '../../utils/cn';
import { getAuthToken, logoutSession } from '../../utils/api';

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authToken, setAuthToken] = useState(() => getAuthToken());

  const isSignedIn = Boolean(authToken);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const syncAuthState = () => {
      setAuthToken(getAuthToken());
    };

    window.addEventListener('storage', syncAuthState);
    window.addEventListener('focus', syncAuthState);

    return () => {
      window.removeEventListener('storage', syncAuthState);
      window.removeEventListener('focus', syncAuthState);
    };
  }, []);

  const handleLogout = async () => {
    await logoutSession();
    setAuthToken(null);
    setMobileMenuOpen(false);
  };

  return (
    <nav className={cn(
      'fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-6 py-4',
      scrolled ? 'bg-surface/80 backdrop-blur-lg shadow-sm py-3' : 'bg-transparent'
    )}>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/30 group-hover:scale-110 transition-transform">
            <Sparkles size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight text-dark-bg">
            SmartPlace <span className="text-primary">AI</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <a href="/#features" className="nav-link">Features</a>
          <Link to="/pricing" className="nav-link">Pricing</Link>
          <Link to="/contact" className="nav-link">Contact</Link>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isSignedIn ? (
            <>
              <Link to="/dashboard">
                <Button variant="primary">Go to Dashboard</Button>
              </Link>
              <Button variant="ghost" onClick={handleLogout}>
                <LogOut size={16} /> Log out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Login</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden text-dark-bg p-2"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-surface border-t border-slate-100 p-6 shadow-xl animate-in fade-in slide-in-from-top-4">
          <div className="flex flex-col gap-4">
            <a href="/#features" className="nav-link py-2" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <Link to="/pricing" className="nav-link py-2" onClick={() => setMobileMenuOpen(false)}>Pricing</Link>
            <Link to="/contact" className="nav-link py-2" onClick={() => setMobileMenuOpen(false)}>Contact</Link>
            {isSignedIn ? (
              <>
                <Link to="/dashboard" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" className="w-full">Go to Dashboard</Button>
                </Link>
                <Button variant="secondary" className="w-full" onClick={handleLogout}>
                  <LogOut size={16} /> Log out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="w-full">
                  <Button variant="secondary" className="w-full">Login</Button>
                </Link>
                <Link to="/register" className="w-full">
                  <Button variant="primary" className="w-full">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
