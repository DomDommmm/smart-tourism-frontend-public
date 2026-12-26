import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  Lock,
  Map,
  Save,
  Shield,
  User
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { cn } from '../../utils/cn';
import { apiRequest, getStoredUser, setAuthSession } from '../../utils/api';

const tabs = [
  { key: 'profile', icon: User, label: 'Profile' },
  { key: 'billing', icon: CreditCard, label: 'Billing & Plan' },
  { key: 'notifications', icon: Bell, label: 'Notifications' },
  { key: 'security', icon: Shield, label: 'Security' },
  { key: 'privacy', icon: Map, label: 'AI & Privacy' },
];

const defaultNotificationPreferences = {
  groupLocationUpdates: true,
  weatherSensitiveRecommendations: true,
  weeklyTripSummary: false
};

const defaultPrivacySettings = {
  useIntentText: true,
  sharePreciseLocation: true,
  keepGpsTimeline: true
};

const notificationOptions = [
  { key: 'groupLocationUpdates', title: 'Group location updates', copy: 'Notify when a group member changes area.' },
  { key: 'weatherSensitiveRecommendations', title: 'Weather-sensitive recommendations', copy: 'Notify when weather changes alter nearby picks.' },
  { key: 'weeklyTripSummary', title: 'Weekly trip summary', copy: 'Receive a short digest of saved places and movement history.' },
];

const privacyOptions = [
  { key: 'useIntentText', title: 'Use intent text for recommendations', copy: 'Send dashboard intent text to the recommendation API.' },
  { key: 'sharePreciseLocation', title: 'Share precise location with groups', copy: 'Allow selected travel groups to see current coordinates.' },
  { key: 'keepGpsTimeline', title: 'Keep GPS timeline', copy: 'Store recent location sync points for safety review.' },
];

const normalizePreferences = (preferences = {}) => ({
  ...preferences,
  notificationPreferences: {
    ...defaultNotificationPreferences,
    ...(preferences.notificationPreferences || {})
  },
  privacySettings: {
    ...defaultPrivacySettings,
    ...(preferences.privacySettings || {})
  }
});

const Toggle = ({ enabled = false, disabled = false, onClick, label }) => (
  <button
    type="button"
    className={cn(
      'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60',
      enabled ? 'bg-primary' : 'bg-slate-200'
    )}
    aria-label={label}
    aria-pressed={enabled}
    disabled={disabled}
    onClick={onClick}
  >
    <span className={cn(
      'absolute top-1 h-4 w-4 rounded-full bg-surface transition-transform',
      enabled ? 'translate-x-6' : 'translate-x-1'
    )} />
  </button>
);

const ProfileTab = ({ profile, onProfileSaved }) => {
  const [profileForm, setProfileForm] = useState({
    name: profile?.name || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    avatarUrl: profile?.avatarUrl || ''
  });
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const updateProfileField = (field) => (event) => {
    setProfileForm((current) => ({
      ...current,
      [field]: event.target.value
    }));
    setProfileError('');
    setProfileSuccess('');
  };

  const resetProfileForm = () => {
    setProfileForm({
      name: profile?.name || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      avatarUrl: profile?.avatarUrl || ''
    });
    setProfileError('');
    setProfileSuccess('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const name = profileForm.name.trim();
    const phone = profileForm.phone.trim();
    const avatarUrl = profileForm.avatarUrl.trim();

    if (name.length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }

    setIsSavingProfile(true);

    try {
      const response = await apiRequest('/users/profile', {
        method: 'PUT',
        body: { name, phone, avatarUrl }
      });
      onProfileSaved(response.data);
      setProfileForm({
        name: response.data?.name || '',
        email: response.data?.email || '',
        phone: response.data?.phone || '',
        avatarUrl: response.data?.avatarUrl || ''
      });
      setProfileSuccess('Profile updated successfully.');
      setProfileError('');
    } catch (error) {
      setProfileError(error.message || 'Could not update profile.');
      setProfileSuccess('');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <form className="space-y-6" onSubmit={handleProfileSubmit}>
      <div className="flex items-center gap-6 border-b border-slate-50 pb-6">
        <div className="h-20 w-20 overflow-hidden rounded-full bg-slate-200">
          {profileForm.avatarUrl ? (
            <img src={profileForm.avatarUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xl font-black text-primary">
              {(profileForm.name || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div>
          <div className="text-sm font-bold text-dark-bg">{profileForm.name || 'User profile'}</div>
          <p className="mt-2 text-xs text-slate-400">{profileForm.email || 'Email unavailable'}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Display Name" value={profileForm.name} onChange={updateProfileField('name')} />
        <Input label="Email Address" value={profileForm.email} disabled className="cursor-not-allowed bg-slate-50" />
        <Input label="Phone Number" placeholder="+1 234 567 890" value={profileForm.phone} onChange={updateProfileField('phone')} />
        <Input label="Avatar URL" placeholder="https://example.com/avatar.jpg" value={profileForm.avatarUrl} onChange={updateProfileField('avatarUrl')} />
      </div>

      {profileError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
          {profileError}
        </div>
      )}
      {profileSuccess && (
        <div className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm font-semibold text-secondary">
          {profileSuccess}
        </div>
      )}

      <div className="flex justify-end gap-3 border-t border-slate-50 pt-4">
        <Button type="button" variant="secondary" onClick={resetProfileForm}>Cancel</Button>
        <Button className="gap-2" type="submit" disabled={isSavingProfile}>
          {isSavingProfile ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          Save Changes
        </Button>
      </div>
    </form>
  );
};

const PreferenceList = ({ section, options, preferences, savingKey, onToggle }) => (
  <div className="space-y-4">
    {options.map((item) => {
      const enabled = Boolean(preferences?.[item.key]);
      const key = `${section}.${item.key}`;

      return (
        <div key={item.key} className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
          <div>
            <div className="text-sm font-bold">{item.title}</div>
            <div className="text-xs text-slate-500">{item.copy}</div>
          </div>
          <Toggle
            label={item.title}
            enabled={enabled}
            disabled={savingKey === key}
            onClick={() => onToggle(section, item.key, !enabled)}
          />
        </div>
      );
    })}
  </div>
);

const NotificationsTab = ({ preferences, savingKey, onToggle }) => {
  const [testMessage, setTestMessage] = useState('');
  const [isTestingNotification, setIsTestingNotification] = useState(false);

  const sendTestNotification = async () => {
    setIsTestingNotification(true);
    setTestMessage('');

    try {
      await apiRequest('/notifications/test', { method: 'POST' });
      window.dispatchEvent(new CustomEvent('smartplace:notifications-updated'));
      setTestMessage('Test notification created. Open the bell popup to view it.');
    } catch (error) {
      setTestMessage(error.message || 'Could not create test notification.');
    } finally {
      setIsTestingNotification(false);
    }
  };

  return (
    <div className="space-y-6">
      <PreferenceList
        section="notificationPreferences"
        options={notificationOptions}
        preferences={preferences}
        savingKey={savingKey}
        onToggle={onToggle}
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold">Test push notification</div>
          <div className="text-xs text-slate-500">Create a sample notification for the bell popup.</div>
        </div>
        <Button type="button" size="sm" onClick={sendTestNotification} disabled={isTestingNotification}>
          {isTestingNotification && <Loader2 size={16} className="animate-spin" />}
          Test Push Notification
        </Button>
      </div>

      {testMessage && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-semibold text-primary">
          {testMessage}
        </div>
      )}
    </div>
  );
};

const BillingTab = ({ profile }) => {
  const storedUser = getStoredUser();
  const user = profile || storedUser;
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    let cancelled = false;

    const fetchInvoices = async () => {
      try {
        const res = await apiRequest('/users/invoices');
        if (!cancelled) setInvoices(res.data || []);
      } catch (err) {
        console.error('Failed to fetch invoices', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchInvoices();

    return () => {
      cancelled = true;
    };
  }, []);

  const planName = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Normal';
  const expirationText = user?.subscriptionExpiresAt
    ? `Expires on ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}`
    : 'Free forever';

  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentInvoices = invoices.slice(startIndex, startIndex + itemsPerPage);
  const totalPages = Math.ceil(invoices.length / itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-6">
        <div>
          <h3 className="text-lg font-bold text-dark-bg">Current Plan: {planName}</h3>
          <p className="mt-1 text-sm text-slate-500">{expirationText}</p>
        </div>
        {user?.role !== 'premium' && (
          <Button onClick={() => navigate('/pricing')}>
            Upgrade Plan
          </Button>
        )}
      </div>

      <div className="space-y-4">
        <h4 className="font-bold text-dark-bg">Payment History</h4>
        {loading ? (
          <div className="flex justify-center rounded-xl border border-slate-100 p-8 text-slate-400">
            <Loader2 className="animate-spin" size={24} />
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-xl border border-slate-100 p-8 text-center text-sm text-slate-400">
            No previous invoices found.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Invoice #</th>
                  <th className="px-4 py-3 font-bold">Date</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold">Plan</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentInvoices.map((inv) => (
                  <tr key={inv.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-dark-bg">Invoice #{inv.invoiceNumber || 'N/A'}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-400">{inv.txnRef}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{new Date(inv.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-slate-500">{inv.amount.toLocaleString('vi-VN')}d</td>
                    <td className="px-4 py-3 capitalize text-slate-500">{inv.plan}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'whitespace-nowrap rounded-md px-2 py-1 text-xs font-bold',
                        inv.status === 'Accepted' ? 'bg-green-100 text-secondary' :
                          inv.status === 'Cancelled' ? 'bg-red-100 text-danger' :
                            'bg-yellow-100 text-yellow-700'
                      )}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 p-4">
                <span className="text-sm text-slate-500">
                  Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, invoices.length)} of {invoices.length} invoices
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className="rounded-lg border border-slate-200 bg-surface p-2 text-slate-500 transition-colors hover:text-primary disabled:opacity-50 disabled:hover:text-slate-500"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-lg border border-slate-200 bg-surface p-2 text-slate-500 transition-colors hover:text-primary disabled:opacity-50 disabled:hover:text-slate-500"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const SecurityTab = () => {
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const updatePasswordField = (field) => (event) => {
    setPasswordForm((current) => ({
      ...current,
      [field]: event.target.value
    }));
    setPasswordError('');
    setPasswordSuccess('');
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmNewPassword) {
      setPasswordError('Please fill in all password fields.');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    if (passwordForm.newPassword === passwordForm.currentPassword) {
      setPasswordError('New password must be different from current password.');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setIsUpdatingPassword(true);

    try {
      await apiRequest('/auth/password', {
        method: 'PUT',
        body: passwordForm
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: ''
      });
      setPasswordSuccess('Password updated successfully.');
      setPasswordError('');
    } catch (error) {
      setPasswordError(error.message || 'Could not update password.');
      setPasswordSuccess('');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-4">
      <form className="rounded-xl border border-slate-100 p-4" onSubmit={handlePasswordSubmit}>
        <div className="flex items-center gap-3 text-dark-bg">
          <Lock size={18} className="text-primary" />
          <h3 className="font-bold">Password</h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Input
            label="Current Password"
            type="password"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={updatePasswordField('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="New password"
            value={passwordForm.newPassword}
            onChange={updatePasswordField('newPassword')}
          />
          <div className="md:col-span-2">
            <Input
              label="Confirm New Password"
              type="password"
              placeholder="Confirm new password"
              value={passwordForm.confirmNewPassword}
              onChange={updatePasswordField('confirmNewPassword')}
            />
          </div>
        </div>
        {passwordError && (
          <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
            {passwordError}
          </div>
        )}
        {passwordSuccess && (
          <div className="mt-4 rounded-xl border border-green-100 bg-green-50 p-3 text-sm font-semibold text-secondary">
            {passwordSuccess}
          </div>
        )}
        <Button className="mt-4" size="sm" type="submit" disabled={isUpdatingPassword}>
          {isUpdatingPassword && <Loader2 size={16} className="animate-spin" />}
          Update Password
        </Button>
      </form>

      <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
        <div>
          <div className="text-sm font-bold">Two-step verification</div>
          <div className="text-xs text-slate-500">Generate a short-lived personal code from the auth endpoint.</div>
        </div>
        <Toggle enabled={false} disabled label="Two-step verification" />
      </div>
    </div>
  );
};

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(normalizePreferences());
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [settingsError, setSettingsError] = useState('');
  const [savingKey, setSavingKey] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadSettings = async () => {
      setIsLoadingSettings(true);
      setSettingsError('');

      try {
        const response = await apiRequest('/users/profile');
        if (cancelled) return;

        setProfile(response.data || null);
        setPreferences(normalizePreferences(response.data?.preferences || {}));
        setAuthSession({ user: response.data });
      } catch (error) {
        if (!cancelled) {
          setSettingsError(error.message || 'Could not load settings.');
        }
      } finally {
        if (!cancelled) setIsLoadingSettings(false);
      }
    };

    loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleProfileSaved = useCallback((nextProfile) => {
    setProfile(nextProfile);
    setPreferences(normalizePreferences(nextProfile?.preferences || {}));
    setAuthSession({ user: nextProfile });
  }, []);

  const handlePreferenceToggle = useCallback(async (section, key, value) => {
    const patch = { [section]: { [key]: value } };
    const previousPreferences = preferences;
    const nextPreferences = normalizePreferences({
      ...preferences,
      [section]: {
        ...(preferences[section] || {}),
        [key]: value
      }
    });

    setSavingKey(`${section}.${key}`);
    setSettingsError('');
    setPreferences(nextPreferences);

    try {
      const response = await apiRequest('/users/preferences', {
        method: 'PUT',
        body: { preferences: patch }
      });
      const updatedPreferences = response.data?.preferences || response.data?.user?.preferences || nextPreferences;
      setPreferences(normalizePreferences(updatedPreferences));
      if (response.data?.user) {
        setProfile(response.data.user);
        setAuthSession({ user: response.data.user });
      }
    } catch (error) {
      setPreferences(previousPreferences);
      setSettingsError(error.message || 'Could not update preferences.');
    } finally {
      setSavingKey('');
    }
  }, [preferences]);

  const activeContent = useMemo(() => {
    if (isLoadingSettings) {
      return (
        <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
          <Loader2 size={20} className="animate-spin" /> Loading settings
        </div>
      );
    }

    if (activeTab === 'billing') return <BillingTab profile={profile} />;

    if (activeTab === 'notifications') {
      return (
        <NotificationsTab
          preferences={preferences.notificationPreferences}
          savingKey={savingKey}
          onToggle={handlePreferenceToggle}
        />
      );
    }

    if (activeTab === 'security') return <SecurityTab />;

    if (activeTab === 'privacy') {
      return (
        <PreferenceList
          section="privacySettings"
          options={privacyOptions}
          preferences={preferences.privacySettings}
          savingKey={savingKey}
          onToggle={handlePreferenceToggle}
        />
      );
    }

    return <ProfileTab profile={profile} onProfileSaved={handleProfileSaved} />;
  }, [activeTab, handlePreferenceToggle, handleProfileSaved, isLoadingSettings, preferences, profile, savingKey]);

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-dark-bg">Account Settings</h1>
        <p className="text-slate-500">Manage profile, notifications, security, and privacy controls.</p>
      </div>

      {settingsError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
          {settingsError}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = item.key === activeTab;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-bold transition-all',
                  active ? 'bg-primary text-white' : 'text-slate-500 hover:bg-surface hover:text-primary'
                )}
              >
                <Icon size={18} /> {item.label}
              </button>
            );
          })}
        </aside>

        <Card>
          <CardBody>
            {activeContent}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
