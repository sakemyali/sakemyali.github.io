export const ENTRIES = [
  {
    actor_type: "user", actor_id: "7", action: "register", resource_type: "user", resource_id: "7", details: null,
    timestamp: "2026-03-02T09:14:05.118402+00:00",
    edit: { field: "actor_id", value: "8" },
  },
  {
    actor_type: "user", actor_id: "7", action: "login", resource_type: "user", resource_id: "7", details: null,
    timestamp: "2026-03-02T09:15:41.502117+00:00",
    edit: { field: "resource_id", value: "3" },
  },
  {
    actor_type: "system", actor_id: "matching_engine", action: "trade_executed", resource_type: "trade", resource_id: "1",
    details: '{"buyer_id":"7","price":187.5,"quantity":10,"seller_id":"3","symbol":"AAPL"}',
    timestamp: "2026-03-02T09:21:07.630954+00:00",
    edit: { field: "details", value: '{"buyer_id":"7","price":187.5,"quantity":1000,"seller_id":"3","symbol":"AAPL"}' },
  },
  {
    actor_type: "system", actor_id: "1", action: "data_export", resource_type: "user", resource_id: "7",
    details: '{"exported_tables":["users","orders","trades","portfolio","holdings"]}',
    timestamp: "2026-03-02T10:02:33.008761+00:00",
    edit: { field: "resource_id", value: "9" },
  },
  {
    actor_type: "system", actor_id: "retention_scheduler", action: "retention_purge", resource_type: "database", resource_id: "all",
    details: '{"cutoff":"2025-03-02T10:30:00+00:00","deleted":0}',
    timestamp: "2026-03-02T10:30:00.000412+00:00",
    edit: { field: "details", value: '{"cutoff":"2025-03-02T10:30:00+00:00","deleted":412}' },
  },
];

export const HASHED = ["action", "actor_id", "actor_type", "details", "prev_hash", "resource_id", "resource_type", "timestamp"];
export const SHOWN = ["actor_type", "actor_id", "action", "resource_type", "resource_id", "details", "timestamp"];
