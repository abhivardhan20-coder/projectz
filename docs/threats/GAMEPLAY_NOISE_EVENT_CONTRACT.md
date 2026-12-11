# Gameplay noise event

One transient fixed-step sample, with kind, copied world position and intensity, is generated from actual resolved displacement. Blocked input and vertical-only correction do not emit this signal; native animation and audio cannot emit duplicate gameplay signals. It does not persist or create a global event bus. Approved tool, impact and audio metadata wiring is still open.
