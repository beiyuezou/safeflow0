# SafeFlow safety checklist

- [x] Define the five-dimension checklist, grade bands and scoring with each item's basis type.
- [x] Show the checklist, grade and baseline comparison in every scene.
- [x] Verify grading rules by test and the panel in the browser at wide and narrow widths.
- [ ] Calibrate the assumed bands and weights — waits on real station data or expert review from the user.

# Retrofit proposal

- [x] Proposal panel in the old-platform retrofit scene: diagnosis, measures, improvement percentages, staged route.
- [x] Compare attack friction, help-reach lower bound and the resulting crime window across the baseline and staged retrofits.
- [ ] Replace assumed cost and works levels with real figures — waits on quotes or engineering input from the user.
- [ ] Calibrate the push-action time and response model with expert review or observed data; SOS reach is only a spatial lower bound on intervention, never a guarantee of being stopped.

# 3D detail

- [x] Rope-type lifting gate as a retrofit option (lowered while waiting, lifts once the train has stopped), flashing beacons with call panel and AED box on emergency posts, convex column mirrors with brackets.
- [ ] Model rope-gate gaps and impact strength, and the alarm/train-stop linkage behind the beacons — both are visual or assumed today; waits on engineering input from the user.

# Languages

- [x] English/Chinese switch in the top view bar, opening in English and remembering the choice; all ten scenes, the checklist and the retrofit proposal are translated.
- [ ] Have a transit-safety English speaker review the terminology (e.g. "push-fall exposure", "attack window", "stand-back line") — waits on the user.

# Embedding in ATLAS

- [x] SafeFlow as an embeddable module: `SafeFlowTwin` (host-set scene, flow, settings, language, view; live report and scene callbacks), a calculation-only `stationReport()`, styles scoped to the module, an `/embed` preview page and `docs/ATLAS_INTEGRATION.md`.
- [x] Verified in a throwaway React 18 + R3F 8 + three 0.167 host (ATLAS's declared versions) across all ten scenes.
- [ ] Try it inside the real ATLAS app (next to Cesium and its Tailwind build) — waits on the teammate copying `src/safeflow` into ATLAS.
- [ ] Decide with the teammate how ATLAS map markers map to SafeFlow scenes; SafeFlow has no real-station data, so any link is illustrative.


# Independent macro drill-down demo

- [x] Add a bilingual entry and schematic station overview, clearly marked fictional/simulated and independent of ATLAS.
- [x] Drill into existing station scenes and bring a simulated comparison back to the overview.
- [x] Verify zoom, scene selection, comparison and both languages at desktop and narrow widths (1280 and 638 px); 59 tests passed.

# Community spatial risk reports

- [x] Enable Cloud and create moderated public-read/pending-submit reports with bounded fields and submission throttling.
- [x] Add bilingual 3D pick, location/time/severity form, consent and public list outside the copyable module.
- [x] Verified 3D pick, pending cloud submission, blocked self-publication/editing, bilingual narrow panel, two-visitor live publication, panel-closed marker updates, preserved drafts, and React 18/R3F 8 pick callback. All 86 tests passed.
- [x] Owner confirmed review before publication.

# Roadshow video

- [x] Generate a short soundtrack preview and 107-second English narration.
- [x] Owner approved the gentle soundtrack; music must not overpower narration or change speech content.
- [x] Prepare real moving SafeFlow scenes and English narration; film has 39 timed subtitle cues.
- [x] Render and verify the 116-second 1080p film with clear narration, ducked gentle music, synchronized captions, moving 3D shots and unobstructed community consent text.

# Partner integrations

- [x] Add bilingual AI/agents panel, Nebius server review, simulated public tool and Fetch.ai chat-protocol agent source.
- [x] Add Luxor SDK batch-audit runner; never display local runs as sandbox evidence.
- [x] Securely configure Nebius and exercise a real review in the browser: returned Qwen model, 1.05 s, 1052 input and 67 output tokens.
- [ ] Verify the matching usage record in the owner's Token Factory account — waits on owner dashboard confirmation.
- [x] Verify the owner-provided Fetch.ai address against Agentverse public profile and add its profile link and registration-check control.
- [ ] Obtain the ASI:One share link and verify agent-to-SafeFlow assessment end to end — waits on owner link, hosted agent connection and publishing the public endpoint.
- [ ] Connect Fetch.ai user counter — waits on owner access to the relevant analytics.
- [x] Run ten-scene audit in a real Luxor Linux sandbox and save returned session evidence (3.97 s); session closed.
- [ ] Publish the verified partner changes — waits on owner publish choice.
- [x] Verified the English panel, actual tool query, missing-key message and 605 px layout in the browser; all 95 tests passed.
