<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## SafeFlow
- Keep the imported simulator in `src/safeflow` and the home route browser-rendered (`ssr: false`), because Three.js rendering requires a browser.
- Keep scene simulation classes separate from their Three.js views and camera settings centralized in `views/camcfg.js`, so simulation state and spatial presentation remain independently maintainable.
- Consume `TunnelSim.smoke()` as the flat `{ x0, x1, thick }` object used by simulation measurements; the view must not assume a nested smoke property.
- Keep defensible-space measures (emergency point reach, column blind spots, push-fall exposure) as pure functions in `src/safeflow/defense.js`; scenes expose them through `sim.defense` and `views/Defense.jsx` draws them, so every platform scene scores them the same way.
- In split comparison, render the left view with the scene's `worst` parameters as well as the baseline simulation, so visible barriers, markings and fixtures match the baseline metrics.
- Keep the safety checklist (dimensions, per-scene items, grade bands, scoring) as pure data and functions in `src/safeflow/standard.js`, with every item tagged 规范/文献/假设, so the rating basis stays auditable and separate from the UI in `Checklist.jsx`.
- Keep retrofit proposal logic (per-scene measures, staged packages, worst-of-cycle sampling, improvement maths) as pure data and functions in `src/safeflow/proposal.js`, graded through `standard.js`; `ProposalPanel.jsx` only renders it, so every figure in the proposal is traceable to a simulation run and cost/works levels stay labelled as assumptions.
- Keep crime-window timings in `proposal.js` explicit and labelled as assumptions: SOS walking time is only the spatial lower bound on intervention, not a promised stopping time, and screen doors are reported as blocking the direct push path rather than assigned an infinite or guaranteed prevention time.
- Name edge barriers through `barrierName()` in `defense.js` (a lowered rope gate counts as blocking the push path, labelled as an assumption) and expose train-cycle state to views via the scene's `signal()`, so views never re-derive timing or protection rules.
- Animate warning lights by mutating shared emissive/additive materials in `useFrame` (no per-fixture real-time lights), keep flashes at or below about 2 per second, and hold them steady under `prefers-reduced-motion`, for performance and photosensitivity safety.
- Keep language switching in the presentation layer only: simulation, checklist and proposal modules always emit the Chinese source text, and screens translate it at render time with `t()`/`tc()` from `src/safeflow/i18n.js` against `i18n-en.js` (keys are the Chinese source; `{placeholder}` keys double as templates for composed sentences), so scoring logic and its tests stay language-independent. Add an `i18n-en.js` entry with every new user-facing string; `safeflow-i18n.test.ts` fails on any text left without English.
- Keep `src/safeflow` a self-contained, copyable module: hosts import only `index.js` (UI, `SafeFlowTwin`) or `headless.js` (calculations, no three.js or CSS), and it must not import from outside its folder or need packages beyond `react`, `three` and `@react-three/fiber`, because the teammate project ATLAS embeds it by copying the folder.
- Write module code that also runs on React 18 and React Three Fiber 8 (no React 19-only or R3F 9-only APIs), since that is what ATLAS uses; re-check in a React 18 host after changing views or `app.jsx`.
- Scope every rule in `style.css` under `.safeflow`, use `@container safeflow` instead of viewport-width media queries, and never use `position: fixed` or viewport units; page-level rules belong in `standalone.css`. Embedded mode must not touch the URL hash, document title or `<html lang>`. `safeflow-embed.test.ts` enforces the stylesheet part.
- Host-facing data goes through `report.js` (`stationReport`/`liveReport`): plain JSON, bilingual labels, always flagged `simulated` with its `sampling` basis, so a host cannot mistake simulation output for measured or live warnings.
- Keep the independent macro demonstration in `src/macro`, outside the copyable SafeFlow module; use fictional nodes and `report.js` cycle sampling for returned comparisons, so it never masquerades as ATLAS integration or real dispatch.

- Keep Cloud community reporting in `src/community`, passing only optional pick callbacks and marker data into SafeFlow; the copyable module must remain Cloud-independent and community severity must never enter simulation scoring.
- Keep partner integrations in `src/partners` and server calls in `src/lib`; never add provider dependencies to the copyable SafeFlow module, so ATLAS embedding stays independent.
- Run the Luxor SDK from the developer-side script (not Workers); display only SDK-returned session evidence, because its Node runtime is not the published app runtime.
