# ABI 1

The browser module exports memory, abi(), capacity(), address() and execute(op, inputLength). It imports nothing. Capacity is 100,000 little-endian f64 slots at an aligned byte address. A nonzero return gives the exact output length in slots, immediately following the input. Zero declines the request. The Rust binding splits a checked slice at inputLength. Rust denies nonfinite input, magnitudes above 1e9 and invalid shapes. The JS bridge checks safe integer lengths, the sum, memory bounds, return length and all results before a consumer runs. A generation change, exception or trap discards pending work. There are no JS views in save data.

| Op | Input in order | Output |
|---|---|---|
|1|local x,y,z, radius, height, reserved zero, then 1–4096 box rows|one overlap flag|
|2|two local eye endpoints, then the same box rows|one obstruction flag|
|3|w,h,n,m, w X cuts, h Z cuts, w×h node heights, n target Xs, m target Zs|row-major triples of height, dx, dz|
|4|same grid, target axes at caller resolution|row-major heights|
|5|added, infiltrated, rainfall increment, capacity, 4225 depths, 4225 blocked flags, 4225 pervious flags|4225 candidate depths, added and infiltrated|

Each box row is center XYZ, half extents XYZ, cos yaw and sin yaw. Trigonometry stays in JS. Row order and contact constants match the existing JS loops. Terrain axes are strictly increasing, bounded to 0–300 m, 2–512 elements. The grid includes a halo for the 0.03 m differences. Results use the same diagonal and expression order, followed by JS Math.hypot and the existing Float32 conversion. JS verifies rain bounds and counter monotonicity before committing a complete grid. Active sediment bypasses this kernel.

An ABI change requires a new version and a reviewed allowlist hash. The module memory starts at 29 pages, with a linker maximum of 64 pages. Scratch is never resized. The bridge refreshes the view before packing and after execution if the underlying buffer changes. Pack and consume callbacks are synchronous internal adapters and must never retain views.
