export const PLACE_TYPE_ENUM = [
  'restaurant',
  'cafe',
  'bar',
  'park',
  'beach',
  'mountain',
  'landmark',
  'museum',
  'shopping',
  'entertainment',
  'accommodation'
];

export const PLACE_ATTRIBUTE_ENUM = [
  'workspace',
  'outdoor-seating',
  'romantic',
  'kid-friendly',
  'pet-friendly',
  'live-music',
  'sightseeing',
  'adventure',
  'wellness',
  'workshop'
];

export const formatTypeLabel = (type = '') => String(type)
  .split('-')
  .filter(Boolean)
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ');

export const getPlaceTypes = (place) => {
  if (Array.isArray(place?.type)) return place.type.filter(Boolean);
  return place?.type ? [place.type] : [];
};

export const getAspectScores = (place) => place?.aspectScores || place?.aspects || {};

export const getPlaceLocation = (place) => {
  const coordinates = place?.location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const lng = Number(coordinates[0]);
  const lat = Number(coordinates[1]);

  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
};

export const formatHoursFromMinutes = (minutes) => {
  const value = Number(minutes);
  if (!Number.isFinite(value)) return null;

  const normalized = ((Math.trunc(value) % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

export const getPrimaryOperatingHours = (operatingHours) => (
  Array.isArray(operatingHours) && operatingHours.length > 0 ? operatingHours[0] : null
);

export const formatOperatingHours = (operatingHours) => {
  const firstSchedule = getPrimaryOperatingHours(operatingHours);
  if (!firstSchedule) return 'Hours unverified';

  const open = formatHoursFromMinutes(firstSchedule.open);
  const close = formatHoursFromMinutes(firstSchedule.close);

  return open && close ? `${open} - ${close}` : 'Hours unverified';
};

export const getOpenStatus = (operatingHours) => {
  const schedules = Array.isArray(operatingHours) ? operatingHours : [];
  if (schedules.length === 0) return null;

  const now = new Date();
  const dayOfWeek = now.getDay();
  const previousDayOfWeek = (dayOfWeek + 6) % 7;
  const currentTime = now.getHours() * 60 + now.getMinutes();
  let hasComparableSchedule = false;

  const isOpen = schedules.some((schedule) => {
    const scheduleDay = Number(schedule.dayOfWeek);
    const isToday = scheduleDay === dayOfWeek;
    const isYesterday = scheduleDay === previousDayOfWeek;

    if (!isToday && !isYesterday) return false;

    const openTime = Number(schedule.open);
    let closeTime = Number(schedule.close);
    let comparableCurrentTime = currentTime;

    if (!Number.isFinite(openTime) || !Number.isFinite(closeTime)) return false;

    hasComparableSchedule = true;
    if (closeTime <= openTime) closeTime += 24 * 60;

    if (isYesterday) {
      if (closeTime <= 24 * 60) return false;
      comparableCurrentTime += 24 * 60;
    }

    return comparableCurrentTime >= openTime && comparableCurrentTime < closeTime;
  });

  return hasComparableSchedule ? isOpen : false;
};

export const getEnvironmentLabel = (environmentType) => {
  const labels = {
    indoor: 'Indoor',
    outdoor: 'Outdoor',
    mixed: 'Indoor & Outdoor',
    unknown: 'Environment unknown'
  };

  return labels[environmentType] || labels.unknown;
};
