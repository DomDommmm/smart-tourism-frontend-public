import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Map as MapIcon, 
  MessageCircle,
  Shield, 
  Settings, 
  LogOut, 
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { getStoredUser, logoutSession } from '../../utils/api';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredUser();
  const initials = (user?.name || 'Guest User')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: MapIcon, label: 'Recommendations', path: '/recommendations' },
    { icon: Shield, label: 'Safety Center', path: '/safety' },
    { icon: MessageCircle, label: 'Community', path: '/community' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  return (
    <aside className="w-72 bg-surface border-r border-slate-100 flex flex-col h-screen sticky top-0">
      <div className="p-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
            <Sparkles size={20} />
          </div>
          <span className="text-lg font-bold tracking-tight text-dark-bg">
            SmartPlace <span className="text-primary">AI</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
              location.pathname === item.path 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "text-slate-500 hover:bg-slate-50 hover:text-primary"
            )}
          >
            <div className="flex items-center gap-3">
              <item.icon size={20} />
              <span className="font-semibold">{item.label}</span>
            </div>
            <ChevronRight 
              size={16} 
              className={cn(
                "transition-transform",
                location.pathname === item.path ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )} 
            />
          </Link>
        ))}
      </nav>

      <div className="p-4 mt-auto">
        <div className="p-4 bg-slate-50 rounded-2xl mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-primary font-bold">
              {initials}
            </div>
            <div>
              <div className="text-sm font-bold text-dark-bg">{user?.name || 'Guest User'}</div>
              <div className="text-xs text-slate-500">{user?.email || 'Not signed in'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logoutSession();
              navigate('/login');
            }}
            className="flex items-center gap-2 text-sm text-danger font-bold hover:opacity-80"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
