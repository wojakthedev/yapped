export const GATE_ERRORS = ["denied", "state", "rate_limited", "not_configured", "capacity", "oauth", "x_error", "reconnect"] as const;
export type GateError = (typeof GATE_ERRORS)[number];

/** Cookie set by the follow wall once the visitor has opened the follow page (honour step; the server re-checks on sign in). */
export const UNLOCK_COOKIE = "yp_follow";
