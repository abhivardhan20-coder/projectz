# P12-010 — Native reconstruction

Graphics retry holds the exact snapshot it just committed and rechecks its revision before teardown. It does not reload whatever a different tab wrote after saving. Recovery still uses the normal native startup path and safe collision validation.
