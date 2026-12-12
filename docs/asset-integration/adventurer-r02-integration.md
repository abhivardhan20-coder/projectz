# Adventurer R02 native conversion — initial implementation
The exact source is archived under `authoring/characters/adventurer-r02/source/`. The offline extractor emits the existing PZ-native-v1 descriptor and typed buffer, with all 64 primitives, 19 source material definitions, 5 original skins, 62 shared joint identities and all 24 original clips (965 channels). No runtime GLB parsing, CDN, preview lights or independent renderer is introduced.

The source's inverse bind matrices already incorporate each section's mesh transform, including the separately scaled backpack. The native adapter explicitly rebinds to identity to reproduce that convention instead of applying the generic world bind a second time. It uses the original procedural material function with scale-sensitive shader cache keys, keeps immutable geometry/material sharing, and owns independent bones, skeletons and animation mixers. Eight named bone-origin sockets are exposed; offsets for actual equipment and garment fitting are not yet certified.

The local player adapter consumes accepted player motion and existing combat events only; it does not modify position, collision, survival rules or saves. First-person mode exposes only legs and feet until arm/head clipping is validated. The authored pack is removable and hidden by default; it is not an inventory grant or a substitute for existing bag variants. Dedicated crouch, swim, climbing and fitting are not authored in the source and remain open. Lower LODs, full visual comparison, dynamic appearance, physical GPU profiling, and public rights and budget approval are outstanding. The lossless typed buffer is approximately 2.45 MB before metadata, above the existing public artifact headroom; no public allowlist, rights manifest or release thresholds have been relaxed.

Run `node tools/conversion/extract-adventurer-r02.mjs` to produce deterministic isolated native outputs in qa-artifacts. Run `node --test tests/adventurer-r02.test.mjs` for the native pose, skinning, material and animation regressions. No claim of browser or physical hardware acceptance until those tests actually pass.

## Local gameplay integration

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build:dev -- --adventurer
node tools/qa/adventurer-r02-browser.cjs
```

Use the explicit development build only on loopback with `?adventurer=on&envDiagnostics=1`. The existing host now owns one optional native character for the session, after checking the authoritative spawn. It feeds actual accepted displacement, sprint, health and melee cooldown changes into the presentation. The original camera, player rules and saved plain data remain untouched; the existing session cleanup retires the character. The public builder removes the dev loader with a strict anchor and never adds the source, native payload or character modules to its allowlist. No public deployment can activate this QA character. The full-body character can be instantiated separately for future visual comparison. Missing crouch and swim animations deliberately suppress the local body in those modes, rather than misrepresent an unrelated source clip as a validated fit. The source pack remains hidden because no existing wearable has been certified as exactly that reconstructed bag. No cosmetic change grants inventory capacity. Browser and hardware results remain pending.
