import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  BarChart3,
  BellRing,
  CheckCircle2,
  Clock,
  Heart,
  History,
  Loader2,
  MapPin,
  PhoneCall,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import { reverseGeocodeLocation } from '../../utils/location';
import { useMonitor } from '../../contexts/MonitorContext';
import { apiRequest } from '../../utils/api';

const GUARDIAN_STORAGE_KEY = 'smartplace_guardians';

const defaultGuardians = [
  { name: 'Sarah Smith', rel: 'Sister', phone: '+1 234 567 890', channel: 'SMS alert' },
  { name: 'John Doe Sr.', rel: 'Father', phone: '+1 234 567 891', channel: 'Phone + SMS' },
];

const emptyGuardianForm = {
  name: '',
  rel: '',
  phone: '',
  channel: 'SMS alert'
};

const formatStatValue = (value, suffix = '') => {
  if (value === undefined || value === null || value === '') return `0${suffix}`;
  return `${value}${suffix}`;
};

const loadStoredGuardians = () => {
  const rawGuardians = localStorage.getItem(GUARDIAN_STORAGE_KEY);
  if (!rawGuardians) return defaultGuardians;

  try {
    const parsedGuardians = JSON.parse(rawGuardians);
    if (!Array.isArray(parsedGuardians)) return defaultGuardians;

    return parsedGuardians.filter((guardian) => (
      guardian &&
      typeof guardian.name === 'string' &&
      typeof guardian.phone === 'string'
    ));
  } catch {
    localStorage.removeItem(GUARDIAN_STORAGE_KEY);
    return defaultGuardians;
  }
};

const SafetyPage = () => {
  const {
    monitorEnabled,
    currentLocation,
    locationNotice,
    lastHeartbeat,
    heartbeatError,
    locationTimeline,
    heartbeatStats,
    historyPagination,
    isHeartbeatDataLoading,
    isHeartbeatMoreLoading,
    clearHeartbeatHistory,
    loadHeartbeatData,
    loadMoreHeartbeatData,
    refreshLocation,
    sendHeartbeatNow,
    toggleMonitor
  } = useMonitor();
  const [currentAddress, setCurrentAddress] = useState('');
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const [trustedGuardians, setTrustedGuardians] = useState(loadStoredGuardians);
  const [isGuardianFormOpen, setIsGuardianFormOpen] = useState(false);
  const [guardianForm, setGuardianForm] = useState(emptyGuardianForm);
  const [guardianError, setGuardianError] = useState('');
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [isTestingAlert, setIsTestingAlert] = useState(false);
  const [testAlertMessage, setTestAlertMessage] = useState('');
  const [testAlertError, setTestAlertError] = useState('');

  useEffect(() => {
    localStorage.setItem(GUARDIAN_STORAGE_KEY, JSON.stringify(trustedGuardians));
  }, [trustedGuardians]);

  useEffect(() => {
    refreshLocation();
    loadHeartbeatData();
  }, [loadHeartbeatData, refreshLocation]);

  useEffect(() => {
    if (!currentLocation) {
      return undefined;
    }

    const controller = new AbortController();

    const loadAddress = async () => {
      setIsAddressLoading(true);

      try {
        const address = await reverseGeocodeLocation(currentLocation, controller.signal);
        setCurrentAddress(address || 'Address unavailable');
      } catch (addressError) {
        if (addressError.name !== 'AbortError') {
          setCurrentAddress('Address unavailable');
        }
      } finally {
        setIsAddressLoading(false);
      }
    };

    loadAddress();
    return () => controller.abort();
  }, [currentLocation]);

  const updateGuardianForm = (field, value) => {
    setGuardianForm((current) => ({
      ...current,
      [field]: value
    }));
    setGuardianError('');
  };

  const submitGuardian = (event) => {
    event.preventDefault();

    const nextGuardian = {
      name: guardianForm.name.trim(),
      rel: guardianForm.rel.trim() || 'Trusted contact',
      phone: guardianForm.phone.trim(),
      channel: guardianForm.channel.trim() || 'SMS alert'
    };

    if (!nextGuardian.name || !nextGuardian.phone) {
      setGuardianError('Name and phone are required.');
      return;
    }

    const phoneExists = trustedGuardians.some((guardian) => guardian.phone === nextGuardian.phone);
    if (phoneExists) {
      setGuardianError('This phone number is already in your guardians.');
      return;
    }

    setTrustedGuardians((current) => [nextGuardian, ...current]);
    setGuardianForm(emptyGuardianForm);
    setGuardianError('');
    setIsGuardianFormOpen(false);
  };

  const removeGuardian = (phone) => {
    setTrustedGuardians((current) => current.filter((guardian) => guardian.phone !== phone));
  };

  const handleTestAlert = async () => {
    setIsTestingAlert(true);
    setTestAlertMessage('');
    setTestAlertError('');

    try {
      await apiRequest('/notifications/test', {
        method: 'POST',
        body: {
          title: 'Guardian alert demo',
          message: `Demo alert prepared for ${trustedGuardians.length} trusted guardian${trustedGuardians.length === 1 ? '' : 's'}.`,
          source: 'safety-center-test-alert'
        }
      });
      const detail = {
        title: 'Guardian alert demo',
        message: 'A demo guardian alert notification was created.'
      };
      window.dispatchEvent(new CustomEvent('smartplace:notifications-updated', { detail }));
      setTestAlertMessage('Test alert created. Open the bell popup to view it.');
    } catch (error) {
      setTestAlertError(error.message || 'Could not create test alert.');
    } finally {
      setIsTestingAlert(false);
    }
  };

  const handleTimelineScroll = (event) => {
    const target = event.currentTarget;
    const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
    if (
      distanceFromBottom < 80 &&
      historyPagination?.hasMore &&
      !isHeartbeatMoreLoading &&
      !isHeartbeatDataLoading
    ) {
      loadMoreHeartbeatData();
    }
  };

  const handleClearLocationHistory = async () => {
    const confirmed = window.confirm('Delete all saved location timeline records?');
    if (!confirmed) return;

    setIsClearingHistory(true);
    setHistoryError('');
    try {
      await clearHeartbeatHistory();
    } catch (error) {
      setHistoryError(error.message || 'Could not delete location history.');
    } finally {
      setIsClearingHistory(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-dark-bg">Safety Center</h1>
          <p className="text-slate-500">Trusted guardian alerts and recent GPS history.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {currentLocation && (
              <Badge variant="slate" className="flex items-center gap-1 normal-case tracking-normal">
                <MapPin size={12} /> {isAddressLoading ? 'Resolving address...' : currentAddress || 'Address unavailable'}
              </Badge>
            )}
            {locationNotice && (
              <Badge variant="warning" className="flex items-center gap-1 normal-case tracking-normal">
                <AlertCircle size={12} /> {locationNotice}
              </Badge>
            )}
          </div>
        </div>
        <Badge variant="secondary" className="border border-green-500/20 bg-green-500/10 px-4 py-2 text-sm text-green-500">
          <span className="flex items-center gap-2">
            <div className={`h-2 w-2 rounded-full bg-green-500 ${monitorEnabled ? 'animate-ping' : ''}`} />
            {monitorEnabled ? 'Monitor Active' : 'Monitor Ready'}
          </span>
        </Badge>
      </div>

      <div className="grid gap-8">
        <Card className="overflow-hidden border-none shadow-premium dark:shadow-none dark:border dark:border-slate-800">
          <div className="flex flex-col justify-between gap-8 bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-surface p-8 md:flex-row md:items-center">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Heart size={32} className={monitorEnabled ? 'animate-pulse' : ''} />
                <h3 className="text-2xl font-bold">Heartbeat Monitor</h3>
              </div>
              <p className="max-w-md text-slate-600">
                Automatically stores your current GPS coordinates with the backend every minute while active.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={toggleMonitor}>
                  {monitorEnabled ? 'Disable Monitor' : 'Enable Monitor'}
                </Button>
                <Button variant="secondary" onClick={sendHeartbeatNow}>
                  <RefreshCw size={18} /> Send Now
                </Button>
              </div>
              {lastHeartbeat && (
                <div className="rounded-xl border border-slate-100 bg-surface p-4 text-sm text-slate-600">
                  Last sync: {new Date(lastHeartbeat.timestamp || lastHeartbeat.recordedAt).toLocaleTimeString()} · Risk: {lastHeartbeat.riskLevel}
                </div>
              )}
              {heartbeatError && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-danger">
                  {heartbeatError}
                </div>
              )}
            </div>
            <div className="relative hidden h-48 w-48 md:block">
              <Activity className="absolute left-0 top-0 h-full w-full text-primary/10" />
              <motion.div
                animate={monitorEnabled ? { scale: [1, 1.1, 1] } : { scale: 1 }}
                transition={{ repeat: monitorEnabled ? Infinity : 0, duration: 1.5 }}
                className="mx-auto mt-8 flex h-32 w-32 items-center justify-center rounded-full bg-primary/20"
              >
                <Heart size={48} className="text-primary" />
              </motion.div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <BarChart3 size={24} />
              </div>
              <div>
                <h4 className="font-bold">Heartbeat Stats</h4>
                <p className="text-sm text-slate-500">
                  {historyPagination?.totalRecords || heartbeatStats?.totalHeartbeats || 0} saved location syncs.
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => loadHeartbeatData()} disabled={isHeartbeatDataLoading}>
              <RefreshCw size={18} className={isHeartbeatDataLoading ? 'animate-spin' : ''} /> Refresh
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Total</div>
              <div className="mt-2 text-2xl font-bold text-dark-bg">{heartbeatStats?.totalHeartbeats || 0}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Average Speed</div>
              <div className="mt-2 text-2xl font-bold text-dark-bg">{formatStatValue(heartbeatStats?.stats?.averageSpeed, ' km/h')}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Max Speed</div>
              <div className="mt-2 text-2xl font-bold text-dark-bg">{formatStatValue(heartbeatStats?.stats?.maxSpeed, ' km/h')}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Moving</div>
              <div className="mt-2 text-2xl font-bold text-dark-bg">{heartbeatStats?.stats?.movingPercentage || '0%'}</div>
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-8 lg:grid-cols-[minmax(280px,1fr)_minmax(0,2fr)]">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-primary">
              <Users size={24} />
            </div>
            <div>
              <h4 className="font-bold">Trusted Guardians</h4>
              <p className="text-sm text-slate-500">People who receive safety alerts when monitoring detects abnormal behavior.</p>
            </div>
            {isGuardianFormOpen && (
              <form onSubmit={submitGuardian} className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <Input
                  label="Name"
                  value={guardianForm.name}
                  onChange={(event) => updateGuardianForm('name', event.target.value)}
                  placeholder="Guardian name"
                />
                <Input
                  label="Relationship"
                  value={guardianForm.rel}
                  onChange={(event) => updateGuardianForm('rel', event.target.value)}
                  placeholder="Friend, parent, partner"
                />
                <Input
                  label="Phone"
                  value={guardianForm.phone}
                  onChange={(event) => updateGuardianForm('phone', event.target.value)}
                  placeholder="+84..."
                />
                <Input
                  label="Alert Channel"
                  value={guardianForm.channel}
                  onChange={(event) => updateGuardianForm('channel', event.target.value)}
                  placeholder="SMS alert"
                />
                {guardianError && (
                  <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-danger">
                    {guardianError}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button type="submit" size="sm" className="flex-1">
                    <Plus size={16} /> Save
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setIsGuardianFormOpen(false);
                      setGuardianForm(emptyGuardianForm);
                      setGuardianError('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
            {(testAlertMessage || testAlertError) && (
              <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                testAlertError
                  ? 'border-red-100 bg-red-50 text-danger'
                  : 'border-green-100 bg-green-50 text-secondary'
              }`}>
                {testAlertError ? <AlertCircle size={15} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0" />}
                {testAlertError || testAlertMessage}
              </div>
            )}

            <div className="max-h-[400px] space-y-3 overflow-y-auto pr-1">
              {trustedGuardians.map((contact) => (
                <div key={contact.phone} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                  <div>
                    <div className="text-sm font-bold">{contact.name}</div>
                    <div className="text-xs text-slate-500">{contact.rel} · {contact.channel}</div>
                    <div className="mt-1 text-xs text-slate-400">{contact.phone}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PhoneCall size={16} className="text-primary" />
                    <button
                      type="button"
                      className="rounded-lg p-2 text-slate-300 transition-colors hover:bg-surface hover:text-danger"
                      aria-label={`Remove ${contact.name}`}
                      onClick={() => removeGuardian(contact.phone)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="secondary"
                className="py-2 text-xs"
                onClick={handleTestAlert}
                disabled={isTestingAlert}
              >
                {isTestingAlert ? <Loader2 size={16} className="animate-spin" /> : <BellRing size={16} />}
                Test Alert
              </Button>
              <Button
                type="button"
                variant="outline"
                className="py-2 text-xs"
                onClick={() => setIsGuardianFormOpen((current) => !current)}
              >
                <UserPlus size={16} /> Add Guardian
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                  <History size={24} />
                </div>
                <div>
                  <h4 className="font-bold">Location Timeline</h4>
                  <p className="text-sm text-slate-500">GPS coordinates saved every minute while monitor is active.</p>
                </div>
              </div>
              <button
                type="button"
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                onClick={handleClearLocationHistory}
                disabled={isClearingHistory || locationTimeline.length === 0}
                aria-label="Delete location history"
              >
                <Trash2 size={18} className={isClearingHistory ? 'animate-pulse' : ''} />
              </button>
            </div>

            {historyError && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
                {historyError}
              </div>
            )}

            {isHeartbeatDataLoading ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">
                Loading saved coordinates...
              </div>
            ) : locationTimeline.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">
                No coordinates saved yet.
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto pr-2" onScroll={handleTimelineScroll}>
                <div className="space-y-4">
                  {locationTimeline.map((item) => (
                    <div key={item.id} className="relative border-l-2 border-slate-100 pb-2 pl-6">
                      <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full border-2 border-primary bg-surface" />
                      <div className="text-sm font-bold">{item.address || `${item.lat.toFixed(5)}, ${item.lng.toFixed(5)}`}</div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Clock size={12} /> {new Date(item.timestamp).toLocaleTimeString()}</span>
                        <span>Accuracy: {Math.round(item.accuracy || 0)}m</span>
                        <span>Speed: {item.speed || 0} km/h</span>
                        <span>Risk: {item.riskLevel}</span>
                      </div>
                    </div>
                  ))}
                  {(historyPagination?.hasMore || isHeartbeatMoreLoading) && (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 p-3 text-xs font-semibold text-slate-500">
                      {isHeartbeatMoreLoading ? (
                        <>
                          <Loader2 size={15} className="animate-spin text-primary" /> Loading more locations
                        </>
                      ) : (
                        'Scroll for more locations'
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default SafetyPage;
