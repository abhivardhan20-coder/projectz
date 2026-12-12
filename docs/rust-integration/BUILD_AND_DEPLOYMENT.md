# Trusted release path

Use Node from .node-version, npm ci --ignore-scripts, rustup 1.92.0 with wasm32-unknown-unknown, Clippy and rustfmt, and wasm-bindgen-cli 0.2.106. The Main release evaluation Rust job downloads the Linux musl CLI by verified archive digest. Cargo.lock fixes the crate graph. In rust/ run cargo fmt --check, cargo clippy --locked --all-targets -- -D warnings and cargo test --locked.

At the root run `npm run build:wasm -- --check` to compare the generated module and ES binding with committed bytes. To regenerate them run `npm run build:wasm`, inspect import/export and ABI changes and review both hashes in tools/wasm/policy.mjs separately. The generator invokes the pinned wasm-bindgen web target and writes a session-local ES instantiator for the import-free output. Registry paths in panic messages are remapped to /cargo. Rebuilding with two distinct checkout and Cargo registry locations produced identical files.

Then run npm run verify:wasm, npm run test:wasm, npm run bench:wasm, npm test, npm run build:public, npm run audit:public, node tools/validation/check-public-budget.mjs and node tools/wasm/browser.cjs. Repeat the public build and compare manifests. The workflow also runs every existing provenance and browser gate.

Vercel builds checked-in bytes with npm ci --omit=dev --ignore-scripts and the public Node build. No Cargo toolchain is needed there. Both build modes verify hashes, imports, exports, ABI and memory limits. Only the named WASM file is permitted. Regular-file checks cover parent symlinks. The public build compacts host ES modules with locked Terser, compression disabled and function names retained. Vendor code, assets and rights files are untouched.

CSP adds only 'wasm-unsafe-eval' to script-src. Both worker and binary are same-origin. The binary route explicitly serves application/wasm. Git auto-deploy remains disabled. Preview by immutable SHA only. Require successful CI, release evidence and manual approval before production. For rollback, redeploy the last approved artifact through the existing review process. Do not overwrite branch history.

For local development run npm run registry before npm run build:dev in a fresh checkout. The dev registry is generated from the verified native inventory. Use the audited public output for browser acceptance.
