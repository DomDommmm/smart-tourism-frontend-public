const relativeTimeFormatter = new Intl.RelativeTimeFormat([], {
  numeric: 'auto'
});

const UNITS = [
  { unit: 'year', seconds: 31536000 },
  { unit: 'month', seconds: 2592000 },
  { unit: 'week', seconds: 604800 },
  { unit: 'day', seconds: 86400 },
  { unit: 'hour', seconds: 3600 },
  { unit: 'minute', seconds: 60 },
  { unit: 'second', seconds: 1 }
];

export const formatRelativeTime = (value) => {
  if (!value) return '';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';

  const elapsedSeconds = Math.round((timestamp - Date.now()) / 1000);
  const absoluteSeconds = Math.abs(elapsedSeconds);

  if (absoluteSeconds < 10) return 'just now';

  const match = UNITS.find((item) => absoluteSeconds >= item.seconds) || UNITS[UNITS.length - 1];
  return relativeTimeFormatter.format(Math.round(elapsedSeconds / match.seconds), match.unit);
};
