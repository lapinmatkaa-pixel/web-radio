import type { Station } from 'radiobrowser-api-client';

export function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char: string) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function formatLanguage(value: string): string {
  const normalized = (value || 'en').toLowerCase().split('-')[0];
  const supported = ['en', 'tr', 'fi', 'pl'];
  return supported.includes(normalized) ? normalized : 'en';
}

export function sortStations(uuids: string[], stations: Station[]) {
  return [...stations].sort(
    (a: Station, b: Station) =>
      uuids.indexOf(a.stationUUID) - uuids.indexOf(b.stationUUID)
  );
}
