/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../utils/api';

const MonitorContext = createContext(null);

const HCMC_FALLBACK_LOCATION = {
  lat: 10.762622,
  lng: 106.660172,
  accuracy: 0,
  isFallback: true
};

const HEARTBEAT_SYNC_INTERVAL_SECONDS = 60;
const LOCATION_SYNC_INTERVAL_MS = HEARTBEAT_SYNC_INTERVAL_SECONDS * 1000;
const HEARTBEAT_HISTORY_PAGE_SIZE = 8;
const MAX_REASONABLE_SPEED_KMH = 160;

const toRadians = (value) => (value * Math.PI) / 180;

const distanceKm = (from, to) => {
  const earthRadiusKm = 6371;
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getHeartbeatCoordinates = (heartbeat) => {
  if (Number.isFinite(heartbeat?.lat) && Number.isFinite(heartbeat?.lng)) {
    return { lat: heartbeat.lat, lng: heartbeat.lng };
  }

  if (Array.isArray(heartbeat?.location?.coordinates) && heartbeat.location.coordinates.length === 2) {
    return {
      lat: heartbeat.location.coordinates[1],
      lng: heartbeat.location.coordinates[0]
    };
  }

  if (Number.isFinite(heartbeat?.location?.lat) && Number.isFinite(heartbeat?.location?.lng)) {
    return {
      lat: heartbeat.location.lat,
      lng: heartbeat.location.lng
    };
  }

  return null;
};

const formatTimelineItem = (heartbeat) => {
  const coordinates = getHeartbeatCoordinates(heartbeat);
  if (!coordinates) return null;

  const timestamp = heartbeat.recordedAt || heartbeat.timestamp || heartbeat.createdAt || new Date().toISOString();
  const rawSpeed = Number(heartbeat.speed || 0);
  const speed = rawSpeed > MAX_REASONABLE_SPEED_KMH ? 0 : rawSpeed;
  const riskLevel = rawSpeed > MAX_REASONABLE_SPEED_KMH ? 'normal' : heartbeat.riskLevel || 'normal';

  return {
    id: heartbeat.id || heartbeat._id || `${timestamp}-${coordinates.lat}-${coordinates.lng}`,
    lat: coordinates.lat,
    lng: coordinates.lng,
    speed,
    isMoving: Boolean(heartbeat.isMoving) && speed > 0,
    accuracy: heartbeat.accuracy || 0,
    riskLevel,
    timestamp,
    address: heartbeat.address || `${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`
  };
};

const appendUniqueTimelineItems = (currentItems, nextItems) => {
  const seen = new Set(currentItems.map((item) => item.id));
  const uniqueNextItems = nextItems.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return [...currentItems, ...uniqueNextItems];
};

export const MonitorProvider = ({ children }) => {
  const [monitorEnabled, setMonitorEnabled] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationNotice, setLocationNotice] = useState('');
  const [lastHeartbeat, setLastHeartbeat] = useState(null);
  const [heartbeatError, setHeartbeatError] = useState('');
  const [locationTimeline, setLocationTimeline] = useState([]);
  const [heartbeatStats, setHeartbeatStats] = useState(null);
  const [historyPagination, setHistoryPagination] = useState(null);
  const [isHeartbeatDataLoading, setIsHeartbeatDataLoading] = useState(false);
  const [isHeartbeatMoreLoading, setIsHeartbeatMoreLoading] = useState(false);
  const previousLocationRef = useRef(null);
  const previousTimestampRef = useRef(null);

  const resolveLocation = useCallback(() => (
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        setLocationNotice('GPS unavailable. Using Ho Chi Minh City as the default location.');
        setCurrentLocation(HCMC_FALLBACK_LOCATION);
        resolve(HCMC_FALLBACK_LOCATION);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const nextLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy || 0,
            deviceSpeedKmh: Number.isFinite(position.coords.speed) && position.coords.speed >= 0
              ? position.coords.speed * 3.6
              : null,
            isFallback: false
          };
          setLocationNotice('');
          setCurrentLocation(nextLocation);
          resolve(nextLocation);
        },
        () => {
          setLocationNotice('Location permission denied. Using Ho Chi Minh City as the default location.');
          setCurrentLocation(HCMC_FALLBACK_LOCATION);
          resolve(HCMC_FALLBACK_LOCATION);
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 30000
        }
      );
    })
  ), []);

  const loadHeartbeatData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsHeartbeatDataLoading(true);

    try {
      const [historyResponse, statsResponse] = await Promise.all([
        apiRequest(`/heartbeat/history?limit=${HEARTBEAT_HISTORY_PAGE_SIZE}&offset=0`),
        apiRequest('/heartbeat/stats')
      ]);

      const history = historyResponse.data?.history || [];
      const timeline = history
        .map(formatTimelineItem)
        .filter(Boolean);

      setLocationTimeline(timeline);
      setHistoryPagination(historyResponse.data?.pagination || null);
      setHeartbeatStats(statsResponse.data || null);
      setLastHeartbeat(statsResponse.data?.lastHeartbeat || timeline[0] || null);
      setHeartbeatError('');
    } catch (error) {
      setHeartbeatError(error.message || 'Unable to load heartbeat data');
    } finally {
      if (!silent) setIsHeartbeatDataLoading(false);
    }
  }, []);

  const loadMoreHeartbeatData = useCallback(async () => {
    if (isHeartbeatMoreLoading || !historyPagination?.hasMore) return;

    setIsHeartbeatMoreLoading(true);

    try {
      const offset = locationTimeline.length;
      const historyResponse = await apiRequest(`/heartbeat/history?limit=${HEARTBEAT_HISTORY_PAGE_SIZE}&offset=${offset}`);
      const history = historyResponse.data?.history || [];
      const nextTimeline = history
        .map(formatTimelineItem)
        .filter(Boolean);

      setLocationTimeline((current) => appendUniqueTimelineItems(current, nextTimeline));
      setHistoryPagination(historyResponse.data?.pagination || null);
      setHeartbeatError('');
    } catch (error) {
      setHeartbeatError(error.message || 'Unable to load more heartbeat data');
    } finally {
      setIsHeartbeatMoreLoading(false);
    }
  }, [historyPagination?.hasMore, isHeartbeatMoreLoading, locationTimeline.length]);

  const sendHeartbeat = useCallback(async () => {
    const nextLocation = await resolveLocation();
    const now = Date.now();
    const previousLocation = previousLocationRef.current;
    const previousTimestamp = previousTimestampRef.current;
    const movedKm = previousLocation ? distanceKm(previousLocation, nextLocation) : 0;
    const elapsedHours = previousTimestamp ? (now - previousTimestamp) / 3600000 : 0;
    const calculatedSpeed = elapsedHours > 0 ? movedKm / elapsedHours : 0;
    const deviceSpeed = Number.isFinite(nextLocation.deviceSpeedKmh) ? nextLocation.deviceSpeedKmh : null;
    const rawSpeed = deviceSpeed ?? calculatedSpeed;
    const hasReliablePreviousPoint = previousLocation && !previousLocation.isFallback && !nextLocation.isFallback;
    const speedIsReasonable = rawSpeed <= MAX_REASONABLE_SPEED_KMH;
    const speed = hasReliablePreviousPoint && speedIsReasonable ? rawSpeed : 0;
    const isMoving = speed > 0 && movedKm > 0.02;

    const response = await apiRequest('/safety/heartbeat', {
      method: 'POST',
      body: {
        lat: nextLocation.lat,
        lng: nextLocation.lng,
        speed: Number(speed.toFixed(2)),
        isMoving,
        accuracy: nextLocation.accuracy,
        clientRecordedAt: new Date(now).toISOString()
      }
    });

    const heartbeatRecord = response.data?.heartbeat || {
      ...response.data,
      lat: nextLocation.lat,
      lng: nextLocation.lng,
      accuracy: nextLocation.accuracy,
      speed: Number(speed.toFixed(2)),
      isMoving,
      recordedAt: response.data?.timestamp || new Date(now).toISOString()
    };
    const timelineItem = formatTimelineItem(heartbeatRecord);

    previousLocationRef.current = nextLocation;
    previousTimestampRef.current = now;
    setLastHeartbeat(response.data?.heartbeat || response.data);
    if (timelineItem) {
      setLocationTimeline((current) => [
        timelineItem,
        ...current.filter((item) => item.id !== timelineItem.id)
      ].slice(0, Math.max(HEARTBEAT_HISTORY_PAGE_SIZE, current.length)));
    }
    loadHeartbeatData({ silent: true });
    setHeartbeatError('');
  }, [loadHeartbeatData, resolveLocation]);

  const toggleMonitor = useCallback(async () => {
    if (!monitorEnabled) {
      setHeartbeatError('');
      await resolveLocation();
    }
    setMonitorEnabled((current) => !current);
  }, [monitorEnabled, resolveLocation]);

  const sendHeartbeatNow = useCallback(async () => {
    try {
      await sendHeartbeat();
    } catch (error) {
      setHeartbeatError(error.message || 'Location sync failed');
    }
  }, [sendHeartbeat]);

  const clearHeartbeatHistory = useCallback(async () => {
    await apiRequest('/heartbeat/clear', { method: 'POST' });
    setLocationTimeline([]);
    setHeartbeatStats((current) => ({
      ...(current || {}),
      totalHeartbeats: 0,
      lastHeartbeat: null,
      stats: {
        averageSpeed: 0,
        maxSpeed: 0,
        minSpeed: 0,
        movingCount: 0,
        stationaryCount: 0,
        movingPercentage: '0%'
      }
    }));
    setHistoryPagination((current) => current ? {
      ...current,
      totalRecords: 0,
      hasMore: false
    } : null);
    setLastHeartbeat(null);
    setHeartbeatError('');
  }, []);

  useEffect(() => {
    if (!monitorEnabled) return undefined;

    let stopped = false;

    const run = async () => {
      try {
        if (!stopped) await sendHeartbeat();
      } catch (error) {
        if (!stopped) setHeartbeatError(error.message || 'Location sync failed');
      }
    };

    run();
    const intervalId = window.setInterval(run, LOCATION_SYNC_INTERVAL_MS);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
    };
  }, [monitorEnabled, sendHeartbeat]);

  const value = useMemo(() => ({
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
    refreshLocation: resolveLocation,
    sendHeartbeatNow,
    toggleMonitor
  }), [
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
    resolveLocation,
    sendHeartbeatNow,
    toggleMonitor
  ]);

  return (
    <MonitorContext.Provider value={value}>
      {children}
    </MonitorContext.Provider>
  );
};

export const useMonitor = () => {
  const context = useContext(MonitorContext);

  if (!context) {
    throw new Error('useMonitor must be used inside MonitorProvider');
  }

  return context;
};
