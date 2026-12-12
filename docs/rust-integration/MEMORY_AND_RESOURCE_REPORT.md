# Resource accounting

JS-only sessions allocate no WebAssembly memory. The active instance starts at 1,900,544 bytes, including a single 800,000-byte scratch area. It cannot grow beyond 4 MiB. A separately requested terrain worker adds at most one instance plus worker runtime and a transferable field. The worker is not launched in default gameplay. Exports expose no allocation/free interface.

The browser civil workload recorded one scratch view and 15,984 bytes of peak used scratch across 1,000 calls. The paired Node fixture reached 135,248 scratch bytes with rain. The bridge counts refreshed views, completed batches, peak occupied bytes and current linear memory. These do not measure V8 heap or GPU memory.

The runtime test performs 50 initialization/query/disposal cycles, checks zero retained instance bytes after release, grows memory and verifies view replacement, and exercises the maximum. The worker test counts live workers and checks termination. These are ownership checks. Long-duration process RSS, browser GC after many menu cycles, context-loss reclamation and hardware GPU resource soaks remain unverified.

The browser profiler records V8 heap before and after its timed window, sampled GC, long tasks and renderer resource counts. Chromium reports JS heap separately from some ArrayBuffer backing stores. No heap delta alone proves a leak or its absence.
