export const EARTH_RADIUS_KM = 6371;

export function toRadians(degrees) {
  return (Number(degrees) * Math.PI) / 180;
}

export function hasCoordinates(point) {
  return (
    point &&
    Number.isFinite(Number(point.latitude)) &&
    Number.isFinite(Number(point.longitude))
  );
}

export function calculateDistanceKm(start, end) {
  if (!hasCoordinates(start) || !hasCoordinates(end)) {
    return Infinity;
  }

  const lat1 = toRadians(start.latitude);
  const lon1 = toRadians(start.longitude);
  const lat2 = toRadians(end.latitude);
  const lon2 = toRadians(end.longitude);
  const deltaLat = lat2 - lat1;
  const deltaLon = lon2 - lon1;

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

export function withinRadius(start, end, radiusKm = 5) {
  return calculateDistanceKm(start, end) <= radiusKm;
}

