# Main menu contract

Continue availability is a read-only status and now requires a finite positive-health candidate. It is not the actual save load, and lack of a current valid candidate is not permission to overwrite data. New Game confirmation, settings and retry stay functional.

## Revision 2

The initial probe uses a separate read-only store. Continue always re-reads the current record, verifies the revision and keeps the same loading region during the handoff. New Game still verifies consent and the observed revision before starting. A failed load leaves the previous records in place. The selected action uses a brass rail, with keyboard focus and pointer hover taking precedence. Settings reuse the existing panel, focus return and local preferences. See [browser evidence](../qa/presentation/r2/public-browser.json).
