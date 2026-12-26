import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudRain,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
  Zap
} from 'lucide-react';
import { cn } from '../utils/cn';
import { apiRequest, buildQueryString, getStoredUser, logoutSession } from '../utils/api';
import { useTheme } from '../contexts/ThemeContext';

const HCMC_FALLBACK_LOCATION = {
  lat: 10.762622,
  lng: 106.660172
};

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Shield, label: 'Safety Center', path: '/safety' },
  { icon: Users, label: 'Group', path: '/group' },
  { icon: MessageCircle, label: 'Community', path: '/community' },
];

const formatCondition = (condition) => {
  if (!condition) return 'Checking';
  return condition.charAt(0).toUpperCase() + condition.slice(1);
};

const WeatherStatusIcon = ({ condition }) => {
  if (condition === 'rainy') return <CloudRain className="text-primary" size={20} />;
  if (condition === 'stormy') return <Zap className="text-primary" size={20} />;
  if (condition === 'clear') return <Sun className="text-primary" size={20} />;
  return <Cloud className="text-primary" size={20} />;
};

const DashboardLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const notificationPanelRef = useRef(null);
  const { isDark, toggleTheme } = useTheme();
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState('');
  const [isNotificationLoading, setIsNotificationLoading] = useState(false);
  const [notificationToast, setNotificationToast] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [isWeatherLoading, setIsWeatherLoading] = useState(true);

  const initials = useMemo(() => (
    (currentUser?.name || 'Guest User')
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  ), [currentUser?.name]);

  const unreadCount = useMemo(() => (
    notifications.filter((notification) => !notification.isRead).length
  ), [notifications]);

  const loadNotifications = useCallback(async () => {
    setIsNotificationLoading(true);
    setNotificationError('');

    try {
      const response = await apiRequest('/notifications?limit=10&offset=0');
      const nextNotifications = response.data?.notifications || response.data || [];
      setNotifications(Array.isArray(nextNotifications) ? nextNotifications : []);
    } catch (error) {
      setNotificationError(error.message || 'Notifications unavailable');
      setNotifications([]);
    } finally {
      setIsNotificationLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadNotifications, 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const handleUserUpdated = (event) => {
      const nextUser = event.detail || getStoredUser();
      setCurrentUser(nextUser);
    };
    const handleNotificationsUpdated = (event) => {
      loadNotifications();
      if (event.detail?.title || event.detail?.message) {
        setNotificationToast({
          title: event.detail.title || 'Notification',
          message: event.detail.message || 'Notification updated.'
        });
      }
    };

    window.addEventListener('smartplace:user-updated', handleUserUpdated);
    window.addEventListener('smartplace:notifications-updated', handleNotificationsUpdated);

    return () => {
      window.removeEventListener('smartplace:user-updated', handleUserUpdated);
      window.removeEventListener('smartplace:notifications-updated', handleNotificationsUpdated);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!notificationToast) return undefined;

    const timer = window.setTimeout(() => {
      setNotificationToast(null);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [notificationToast]);

  useEffect(() => {
    const closeMenuTimer = window.setTimeout(() => {
      setMobileMenuOpen(false);
    }, 0);

    return () => {
      window.clearTimeout(closeMenuTimer);
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }

      const clickedNotificationToggle = event.target.closest?.('[data-notification-toggle="true"]');
      if (
        isNotificationOpen &&
        notificationPanelRef.current &&
        !notificationPanelRef.current.contains(event.target) &&
        !clickedNotificationToggle
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotificationOpen]);

  useEffect(() => {
    const controller = new AbortController();

    const loadWeather = async (coords) => {
      setIsWeatherLoading(true);
      setWeatherError('');

      try {
        const query = buildQueryString({
          lat: coords.lat,
          lng: coords.lng
        });
        const response = await apiRequest(`/weather/current?${query}`, {
          signal: controller.signal,
          auth: false
        });

        setWeather(response.data || null);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setWeather(null);
          setWeatherError('Weather unavailable');
        }
      } finally {
        setIsWeatherLoading(false);
      }
    };

    if (!navigator.geolocation) {
      loadWeather(HCMC_FALLBACK_LOCATION);
      return () => controller.abort();
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        loadWeather({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      () => loadWeather(HCMC_FALLBACK_LOCATION),
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 300000
      }
    );

    return () => controller.abort();
  }, []);

  const handleLogout = async () => {
    await logoutSession();
    setMenuOpen(false);
    navigate('/login');
  };

  const handleNotificationToggle = () => {
    if (!isNotificationOpen) {
      loadNotifications();
    }
    setIsNotificationOpen((current) => !current);
  };

  const markNotificationRead = async (notification) => {
    const notificationId = notification.id || notification._id;
    if (!notificationId || notification.isRead) return;

    setNotifications((current) => current.map((item) => (
      (item.id || item._id) === notificationId ? { ...item, isRead: true } : item
    )));

    try {
      await apiRequest(`/notifications/${notificationId}/read`, { method: 'PUT' });
    } catch {
      setNotifications((current) => current.map((item) => (
        (item.id || item._id) === notificationId ? { ...item, isRead: false } : item
      )));
    }
  };

  const markAllNotificationsRead = async () => {
    const previousNotifications = notifications;
    setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));

    try {
      await apiRequest('/notifications/read-all', { method: 'PUT' });
    } catch (error) {
      setNotifications(previousNotifications);
      setNotificationError(error.message || 'Could not mark notifications as read');
    }
  };

  const deleteAllNotifications = async () => {
    const previousNotifications = notifications;
    setNotifications([]);

    try {
      await apiRequest('/notifications', { method: 'DELETE' });
    } catch (error) {
      setNotifications(previousNotifications);
      setNotificationError(error.message || 'Could not delete notifications');
    }
  };

  return (
    <div className="min-h-screen bg-light-bg relative overflow-x-hidden">
      {/* Mobile Navigation Drawer */}
      <div
        className={cn(
          "fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 lg:hidden",
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setMobileMenuOpen(false)}
      >
        <div
          className={cn(
            "fixed top-0 right-0 bottom-0 z-50 w-72 max-w-[80vw] bg-surface p-6 shadow-2xl transition-transform duration-300 ease-in-out lg:hidden flex flex-col gap-6",
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <span className="font-bold text-lg text-dark-bg">Menu</span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 focus:outline-none"
              type="button"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex flex-col gap-1.5 flex-1">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-dark-bg'
                  )}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
            <Link
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              <Settings size={16} />
              Settings
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold text-danger hover:bg-red-50 text-left w-full"
            >
              <LogOut size={16} />
              Log out
            </button>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                <Sparkles size={20} />
              </div>
              <span className="text-lg font-bold tracking-tight text-dark-bg">
                SmartPlace <span className="text-primary">AI</span>
              </span>
            </Link>

            <div className="flex items-center gap-3 lg:hidden">
              <button
                className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-50"
                type="button"
                data-notification-toggle="true"
                onClick={handleNotificationToggle}
                aria-label="Open notifications"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-danger px-1 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setMobileMenuOpen((current) => !current)}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-50 focus:outline-none"
                type="button"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          <nav className="hidden lg:flex gap-2 overflow-x-auto rounded-xl bg-slate-100 p-1 lg:mx-6">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex min-w-fit items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all',
                    active
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-slate-500 hover:bg-surface/70 hover:text-dark-bg'
                  )}
                >
                  <Icon size={17} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <div className="flex min-h-[48px] items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 dark:border-blue-900/30 dark:bg-blue-900/20">
              {isWeatherLoading ? (
                <Loader2 className="animate-spin text-primary" size={20} />
              ) : (
                <WeatherStatusIcon condition={weather?.condition} />
              )}
              <div>
                <div className="text-[10px] font-bold uppercase leading-none tracking-wider text-blue-600">
                  {weatherError || formatCondition(weather?.condition)}
                </div>
                <div className="text-sm font-bold text-dark-bg">
                  {weather?.temperature !== undefined
                    ? `${Math.round(weather.temperature)}°C, Live local`
                    : 'Waiting for data'}
                </div>
              </div>
            </div>

            <button
              className="relative hidden rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-50 lg:block"
              type="button"
              data-notification-toggle="true"
              onClick={handleNotificationToggle}
              aria-label="Open notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-danger px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotificationOpen && (
              <div
                ref={notificationPanelRef}
                className="fixed right-4 top-20 z-50 w-[min(calc(100vw-2rem),24rem)] rounded-xl border border-slate-100 bg-surface p-3 shadow-premium"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-1 pb-3">
                  <div>
                    <div className="text-sm font-bold text-dark-bg">Notifications</div>
                    <div className="text-xs text-slate-500">{unreadCount} unread</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-primary disabled:opacity-40"
                      onClick={markAllNotificationsRead}
                      disabled={notifications.length === 0 || unreadCount === 0}
                      aria-label="Mark all notifications as read"
                    >
                      <CheckCheck size={16} />
                    </button>
                    <button
                      type="button"
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-danger disabled:opacity-40"
                      onClick={deleteAllNotifications}
                      disabled={notifications.length === 0}
                      aria-label="Delete all notifications"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="max-h-96 space-y-2 overflow-y-auto pt-3">
                  {isNotificationLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 p-6 text-sm text-slate-500">
                      <Loader2 size={16} className="animate-spin" /> Loading
                    </div>
                  ) : notificationError ? (
                    <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
                      {notificationError}
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const notificationId = notification.id || notification._id || `${notification.title}-${notification.createdAt}`;

                      return (
                        <button
                          key={notificationId}
                          type="button"
                          className="flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:bg-slate-50"
                          onClick={() => markNotificationRead(notification)}
                        >
                          <span className={cn(
                            'mt-1 h-2.5 w-2.5 shrink-0 rounded-full',
                            notification.isRead ? 'bg-slate-300' : 'bg-primary'
                          )} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-dark-bg">{notification.title}</span>
                            <span className="mt-1 block text-xs leading-relaxed text-slate-500">{notification.message}</span>
                            <span className="mt-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : 'Just now'}
                            </span>
                          </span>
                          {notification.isRead && <CheckCircle2 size={16} className="mt-1 shrink-0 text-secondary" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div className="relative hidden lg:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-surface p-1 pr-3 transition-colors hover:bg-slate-50"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt=""
                    className="h-9 w-9 rounded-lg object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-sm font-black text-primary">
                    {initials}
                  </div>
                )}
                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-surface p-2 shadow-premium" role="menu">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"
                    onClick={toggleTheme}
                  >
                    <span>Dark mode</span>
                    <span className={cn(
                      'relative inline-flex h-5 w-9 rounded-full transition-colors',
                      isDark ? 'bg-primary' : 'bg-slate-200'
                    )}>
                      <span className={cn(
                        'absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-transform',
                        isDark ? 'translate-x-4' : 'translate-x-0.5'
                      )} />
                    </span>
                  </button>
                  {/* <label className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-bold text-slate-600">
                    <span>Language</span>
                    <span className="relative min-w-28">
                      <select
                        value={currentLanguage}
                        onChange={handleLanguageChange}
                        className="h-9 w-full appearance-none rounded-lg bg-slate-50 px-3 pr-8 text-xs font-bold text-dark-bg outline-none transition focus:bg-surface focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="en">English</option>
                        <option value="vi">Tiếng Việt</option>
                      </select>
                      <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    </span>
                  </label> */}
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/settings');
                    }}
                  >
                    <Settings size={16} />
                    Settings
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold text-danger hover:bg-red-50"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      {notificationToast && (
        <div className="fixed right-4 top-24 z-50 w-[min(calc(100vw-2rem),22rem)] rounded-xl border border-slate-100 bg-surface p-4 shadow-premium">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-secondary" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-dark-bg">{notificationToast.title}</div>
              <div className="mt-1 text-xs leading-relaxed text-slate-500">{notificationToast.message}</div>
            </div>
            <button
              type="button"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-50 hover:text-dark-bg"
              onClick={() => setNotificationToast(null)}
              aria-label="Dismiss notification"
              title="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;
