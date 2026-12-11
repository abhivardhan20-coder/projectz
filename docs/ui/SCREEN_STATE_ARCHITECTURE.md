# Screen state architecture

The title boot and session loading gates act before gameplay readiness. Existing host owns game and saves; panels own focus/inert state; the UI cannot unlock movement or commit inventory through rendering. Child overlays retain their existing semantics.
