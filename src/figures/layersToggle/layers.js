export const BASE_MS = 2.844;

export const LAYERS = [
  { name: "L1", adds: "TLS 1.3 in nginx", ms: 0.011 },
  { name: "L2", adds: "pg_tde: tde_heap tables, WAL encryption", ms: 0.029 },
  { name: "L3-GBDT", adds: "inline LightGBM score on POST /orders", ms: 0.725 },
  { name: "L4", adds: "hashed order_submitted audit entry", ms: 0.328 },
  { name: "L4.7", adds: "security header middlewares", ms: 0.068 },
  { name: "L4.8", adds: "CSRF middleware", ms: 0.225 },
  { name: "L4.9", adds: "JWT verify, no revocation lookup", ms: 0.042 },
  { name: "L5", adds: "JTI revocation lookup (full system)", ms: 0.186 },
];

export const MAX_MS = BASE_MS + LAYERS.reduce((sum, layer) => sum + layer.ms, 0);

export function latencyWith(on) {
  return BASE_MS + LAYERS.slice(0, on).reduce((sum, layer) => sum + layer.ms, 0);
}

export function newestLayer(on) {
  return on > 0 ? LAYERS[on - 1] : null;
}

export function meterSegments(on) {
  const segments = [{ key: "L0", ms: BASE_MS, shown: true, accent: false }];
  LAYERS.forEach((layer, index) => segments.push({ key: layer.name, ms: layer.ms, shown: index < on, accent: index === on - 1 }));
  return segments;
}
