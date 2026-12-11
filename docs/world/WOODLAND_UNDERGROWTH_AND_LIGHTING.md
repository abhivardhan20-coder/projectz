# Woodland undergrowth and canopy light

The western woodland uses the existing native grass species in wider, variable-height patches. The low preset retains more of the already-planned instances within 16 metres of a western cell centre; it uses the same grass batches and geometry LODs. Outside that near range, the existing density policy still applies. Plant positions, collision, traversal and paved-surface exclusions did not change.

The forest floor has deterministic moss patches using the original terrain atlas. The moss is a render-only material blend and stops at separately classified regions such as the dirt trail. Nearby streamed woodland and conifer trunks now contribute to the existing contact-shade layers. The broader canopy patches follow the solar east-west angle; fine contact shade stays centred on each tree. There are still at most two contact-shade draws and no extra lights or shadow-map passes.

Matched software-WebGL2 captures at 1920 × 1080, noon, Low quality, after the current grass cell was resident, showed 94 → 119 grass instances in cell 0:4. Both frames submitted 186 draws; total triangles in those captured states were 125,908 and 126,110. The probe was added only to temporary browser artifacts. These are capture-time counters, not the full nine-scene release gate or a hardware FPS result.
