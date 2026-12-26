export interface MapStop {
  cityName: string;
  nights: number;
  lat?: number;
  lng?: number;
}

const CITY_COORDS: Record<string, [number, number]> = {
  dubai: [25.2048, 55.2708],
  "abu dhabi": [24.4539, 54.3773],
  phuket: [7.8804, 98.3923],
  krabi: [8.0863, 98.9063],
  bangkok: [13.7563, 100.5018],
  pattaya: [12.9236, 100.8825],
  paris: [48.8566, 2.3522],
  london: [51.5072, -0.1276],
  singapore: [1.3521, 103.8198],
  turkey: [38.9637, 35.2433],
  istanbul: [41.0082, 28.9784],
  cappadocia: [38.6431, 34.8289],
  norway: [60.472, 8.4689],
  oslo: [59.9139, 10.7522],
  bergen: [60.3913, 5.3221],
  flam: [60.8638, 7.114],
  bali: [-8.3405, 115.092],
  maldives: [3.2028, 73.2207],
  tokyo: [35.6762, 139.6503],
  melbourne: [-37.8136, 144.9631],
  sydney: [-33.8688, 151.2093],
  "new york": [40.7128, -74.006],
  "st. louis": [38.627, -90.1994],
  "las vegas": [36.1699, -115.1398],
  "san diego": [32.7157, -117.1611],
  "los angeles": [34.0522, -118.2437],
  switzerland: [46.8182, 8.2275],
  zurich: [47.3769, 8.5417],
  rome: [41.9028, 12.4964],
  venice: [45.4408, 12.3155],
  barcelona: [41.3874, 2.1686],
  delhi: [28.6139, 77.209],
  mumbai: [19.076, 72.8777],
  goa: [15.2993, 74.124],
  jaipur: [26.9124, 75.7873],
  kerala: [10.8505, 76.2711],
};

export function resolveCityCoords(stop: MapStop, fallbackIndex = 0): [number, number] {
  if (typeof stop?.lat === "number" && typeof stop?.lng === "number" && (stop.lat !== 0 || stop.lng !== 0)) {
    return [stop.lat, stop.lng];
  }
  const key = (stop?.cityName ?? "").trim().toLowerCase();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  const partial = Object.entries(CITY_COORDS).find(([k]) => key.includes(k) || k.includes(key));
  if (partial) return partial[1];
  return [25.2 + fallbackIndex * 0.8, 55.2 + fallbackIndex * 1.1];
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}
