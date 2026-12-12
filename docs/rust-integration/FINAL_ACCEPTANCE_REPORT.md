# Hillview hybrid engine evaluation · 12 December 2026

**Preview only. Production remains blocked.** No automatic Git deployment, release tag, owner approval or production alias change is part of the implementation.

The reference is 84d56daeec715cf928ad346d992d486709ee2a8c. The [ledger](IMPLEMENTATION_LEDGER.md) records the implementation and follow-up to the first preview. The release identity for a preview is the full Git SHA plus the verified public manifest.

| Evidence | Result at report preparation |
|---|---|
|Rust|Four native tests, formatting and Clippy passed. The module rebuilt identically in a second checkout path with a different Cargo registry.|
|JavaScript|[First main run](https://github.com/abhivardhan20-coder/projectz/actions/runs/48926602312) passed provenance and the build job including 685 Node tests. Its independent Rust job correctly rejected a machine-specific panic path. d3c1112 corrected that path. The [next run](https://github.com/abhivardhan20-coder/projectz/actions/runs/48927380827) passed Rust, provenance and all 686 Node tests. The follow-up startup checks passed 47 focused tests. Consult the [main workflow](https://github.com/abhivardhan20-coder/projectz/actions/workflows/graphics-startup.yml) for the exact deployment commit.|
|Fault and replay tests|Eight runtime, parity and worker tests passed after remapping, plus a separate package tamper and symlink test.|
|Assets|Catalog, provenance, generated world verification and npm audit passed. All baseline asset hashes match. Only the civil-mesh source digest changed in the generated world data.|
|Build|Development registry and dev build verified. Two matching public audits, 434 files, 31,276,882 bytes against 31,292,043. Manifest SHA-256 1a041cec404fe9e15751503017428873291882a175963195c5c593cf1c23bf31.|
|WASM|9,939 bytes, SHA-256 e22ebcf3d408d723f833374949a05de59b3b19dfd4955613f8ddc5d91129d37d. Binding 241 bytes. Together with runtime and worker modules, 17,031 bytes.|
|Browser|Verified CSP, 1,000 terrain calls and ten worker transfers. Software WebGL2 reload timeouts recorded in [browser compatibility](BROWSER_COMPATIBILITY.md).|
|Performance|[Measured](BENCHMARK_RESULTS.md) 42.9% lower median warmed civil batch time across three uncontended Chromium trials. No claim of faster gameplay, better frame tails or certified FPS. No default WASM activation.|

The public JS path remains playable independently of WebAssembly. Optional kernels affect occupancy, infected sight, civil sampling and sediment-free rainfall only. The worker is experimental. No unsupported gameplay, content simplification or renderer changes were introduced.

A release still requires the existing hardware, scene, gameplay, audio, persistence, resource soak, performance, recovery and manual approval gates. A passing numeric comparison does not establish visual parity or satisfy these gates. See [release readiness](../qa/release-readiness.md).
