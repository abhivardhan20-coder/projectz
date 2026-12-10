# Dumpster R05 integration checkpoint (pack 10)

## Source and ownership
- Input: Project_Z_HVR14_Urban_Dumpster_R05(1).html, original SHA-256 `4947be9e62b25d7246321d3d3419cbfdef1cc838c95a6402bc68df8565332786`.
- Existing native factory `game/src/assets/infrastructure/dumpster.mjs` was checked against the extracted source (SHA-256 `af36b8430348528c4270bdf628b09cfa06c16a3091f7c9ef203597c093c1f1b5`). It is not a replacement standalone demo.
- Original upload archived separately, not included in this commit. The extraction verifier accepts the original input.
- Four site-qualified fixtures: D01:waste:R05 (80.5, 5.521739130434783, 195.94999980926514), E01:waste:DUMPSTER_LOOT (203.18, 2.5847826086956522, 190.59), B:shared:waste:R05 (172.05499990463258, 2.758695652173913, 87.19), C01:waste:R05 (206, 1.8695652173913047, 123.72500009536743). E01 retains the existing waste-body socket and loot identity; B uses shared exterior ownership; C uses non-clinical rear waste.
- Utility R02 host extension and selected-source checksum updated; the underlying source verification still passes.

## Validation
- 220/220 automated tests passed, zero failures.
- Asset catalog initially detected the changed utility source checksum. The registry was corrected, then catalog validation passed (29 packages, 53 entries, 87 native IDs).
- Utility R02 exact source/host extension verifier passed.
- Public-source build passed (87 cleared converted assets, 210 native payloads).
- Actual WebGL2 browser checks: D01 opened, loot taken, saved; E01 opened; B01 opened, with C01 fixture mounted in the streamed world. No reported page errors or failed requests in those runs.
- Initial matched-camera browser run sampled six intervals at D01: baseline startup 12,528 ms, median interval 900 ms; candidate startup 16,358 ms, median interval 1,066.65 ms. This constrained test environment does not establish a hardware performance improvement. Candidate snapshot reported 196 total calls vs baseline 180; an R05 fixture reported 21 draws. Both capture cameras were initially facing away; QA camera yaw was corrected afterward. Do not compare the corrected facing-camera snapshot against the initial facing-away baseline.
- Focused corrected-camera D01 rerun: WebGL2 start 15,586 ms, lid opened, no page errors or failed requests. See [actual game screenshot](evidence/dumpster-r05/dumpster-candidate-D01-open.jpg).

## Remaining acceptance work
The temporary browser sandbox expired before transfer of the second corrected capture or completion of the wider alley-view inspection. The corrected QA script is retained; the full browser suite has not been rerun at the corrected orientation. C01 mounting was verified, but not a dedicated C01 interaction tour. GPU/hardware acceptance, wider path clearance and final combined 19-pack audit remain open. This is a tested candidate checkpoint, not final release approval. No deployment or modification of pz was performed.
