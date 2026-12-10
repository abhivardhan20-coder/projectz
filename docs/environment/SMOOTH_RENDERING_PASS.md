# Smooth rendering pass
- Prefer actual WebGL2 multisampled contexts; retain non-MSAA retries and 2D compatibility. Report actual context samples.
- Coverage-based anti-aliasing on opaque foliage/paint cutouts and mipmapped anisotropic surface filtering. No changes to non-mipmapped simulation textures.
- Camera position interpolates between fixed 60 Hz simulation states; vertical-only damping smooths curbs and crouch; mouse view applies each displayed frame. Infected transforms and skeletal phase interpolate between their existing 10 Hz AI states.
- Adaptive resolution responds to sustained slow frames earlier; independent detail budget reduces distant road detail and the existing interior visibility budget, without dropping road surfaces, gameplay actors or native asset ownership.
- Avoid repeated steady-state stream updates; yield a browser paint between terrain asset builds. Entry paths reuse concrete textures and meet the raised modular sidewalk.
- Browser benchmark uses wall-clock intervals and nearest-rank p95. This is not a claim of 60 FPS on arbitrary hardware. Explicit high retains its fixed pixel ratio and detail.
