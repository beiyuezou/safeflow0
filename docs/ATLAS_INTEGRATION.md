# Embedding SafeFlow in ATLAS

SafeFlow can now run inside another React app as a module: a station twin that fills whatever panel you give it, takes its scene and settings from the host, and reports its safety assessment back. This guide is written for the [ATLAS](https://github.com/IMAGINE-ENGINE-STUDIOS/ATLAS-COMPASS) codebase.

A working example lives in this repository at `src/routes/embed.tsx` (the `/embed` page): a mock host page with SafeFlow in a side panel.

## What was checked, and what was not

- Checked: the `src/safeflow` folder was copied unchanged into a throwaway host built with the versions ATLAS declares — React 18.3, React Three Fiber 8.18, three 0.167, Vite 5. It built, all ten scenes rendered, the checklist, retrofit proposal and split comparison opened, and the browser console stayed clean.
- Checked: SafeFlow's stylesheet does not restyle the host page, and ATLAS's `src/index.css` and `src/App.css` (as of this writing) define no class names that SafeFlow uses.
- Not checked: SafeFlow has not been run inside the real ATLAS app, next to Cesium, or with ATLAS's Tailwind build.

## 1. Copy the module

Copy `src/safeflow/` into ATLAS, for example to `src/components/safeflow/`. It needs only packages ATLAS already has: `react`, `three`, `@react-three/fiber`. No backend, keys or network calls.

Do not import `standalone.css`; it is only for showing SafeFlow as a full page.

The module is plain JavaScript with type declarations beside each file, so TypeScript imports are typed without `allowJs`.

## 2. Mount the twin

Give it a container with a definite width and height. Load it lazily so three.js scene code is fetched only when the panel opens.

```tsx
import { lazy, Suspense, useState } from "react";
import type { StationReport } from "@/components/safeflow";

const SafeFlowTwin = lazy(() =>
  import("@/components/safeflow").then((m) => ({ default: m.SafeFlowTwin })),
);

export function TransitTwinPanel({ scene }: { scene: string }) {
  const [report, setReport] = useState<StationReport | null>(null);
  return (
    <div style={{ height: 640 }}>
      <Suspense fallback={null}>
        <SafeFlowTwin scene={scene} lang="en" onReport={setReport} />
      </Suspense>
      {report && <p>Grade {report.grade} · {report.score}/100</p>}
    </div>
  );
}
```

### Props

| Prop | Type | Meaning |
| --- | --- | --- |
| `scene` | `string` | Scene id (see `sceneList()`), e.g. `"retrofit"`, `"island"`, `"wait"`. Change it to switch scenes. |
| `flow` | `"peak" \| "off"` | Passenger flow level. |
| `params` | object | Overrides for the scene's settings, e.g. `{ screen: "none", guide: false }`. Keys the scene does not have are ignored. Pass a stable object or the same values; they are re-applied when the values change. |
| `lang` | `"en" \| "zh"` | Interface language. |
| `view` | `"orbit" \| "top" \| "close" \| "first"` | Camera mode. |
| `showScenes` | `boolean` (default `true`) | Show the scene rail so people can switch scenes themselves. |
| `showBrand` | `boolean` (default `false`) | Show the SafeFlow title block. |
| `onReport` | `(report) => void` | Called when the live assessment changes, at most about three times a second. |
| `onSceneChange` | `(sceneId) => void` | Called when the scene changes, including from inside the twin. |
| `className`, `style` | | Applied to the root element. |

The host sets the starting point; people can still change settings inside the twin afterwards.

## 3. The report

`onReport` and `stationReport()` return the same plain JSON shape (`StationReport` in `report.d.ts`):

```jsonc
// stationReport("retrofit", { params: { screen: "none", guide: false } })
{
  "version": 1,
  "simulated": true,
  "sampling": "worst-of-cycle",  // or "live" from onReport
  "scene": "retrofit",
  "name": { "zh": "老旧站台改造", "en": "Old platform retrofit" },
  "flow": "peak",
  "params": { "screen": "none", "guide": false, "sos": 30, "mirror": true },
  "grade": "D", "score": 41,
  "capped": true,                // a critical item is in the worst band, so the grade cannot exceed D
  "cappedBy": ["push"],
  "assumedItems": 6,             // checklist items whose bands are our own assumptions
  "peakDensity": 7,
  "hotspot": null,               // { x, z, count, risk } in live reports
  "metrics": [
    { "key": "push", "label": { "zh": "推落暴露人数", "en": "People exposed to push-fall" },
      "unit": { "zh": "人", "en": "ppl" }, "value": 113, "grade": "E", "critical": true,
      "basis": { "zh": "假设", "en": "Assumption" } }
    // … one entry per checklist item
  ],
  // retrofit scene only; seconds, and assumptions rather than measurements
  "window": { "blocked": false, "barrier": null, "attack": 0.8, "response": 12.5, "window": 11.7, "blind": 0, "hidden": 0 }
}
```

`sampling` matters: `"live"` is the reading at this instant and moves as the crowd moves; `"worst-of-cycle"` is the least favourable value over one 90-second train cycle and is the steadier figure to store or compare.

## 4. Assess without rendering

For lists, map markers or stored audits, import the calculation-only entry. It loads no three.js and no styles.

```ts
import { stationReport, sceneList } from "@/components/safeflow/headless.js";

const asBuilt = stationReport("retrofit", { params: { screen: "none", guide: false, sos: 0, mirror: false } });
const withDoors = stationReport("retrofit", { params: { screen: "half" } });
```

One call simulates a full train cycle (about 0.1 s on our machine), so compute it once per station setup rather than on every render.

## Read this before wiring it to alerts

Every number SafeFlow produces is a **simulated comparison value**. The crowds are generated, the checklist bands and weights are provisional, and nothing is calibrated against a real station. A grade says "this layout compares worse than that layout under the same assumptions"; it does not say an incident is likely at a real place.

So: show SafeFlow results as design-stage diagnostics and keep the `simulated` flag visible. Do not feed them into ATLAS's hazard feed, SMS or email broadcasts as if they were live warnings, and do not attach them to a real station as a measured rating. SafeFlow has no mapping from real stations to scenes; if ATLAS links a map marker to a scene, that link is an illustrative choice ATLAS makes.

SafeFlow stores no passenger data and should not be given any.

## Things to know

- **Sizing.** SafeFlow fills its container and rearranges itself by the container's width, not the window's. A container without a height shows nothing.
- **Styles.** All rules are scoped under `.safeflow`. The class names inside are short (`.hud`, `.dock`, `.pill` …), so a global host rule for the same class name could still leak in.
- **Page state.** Embedded, it does not touch the URL hash, page title or `<html lang>`. It does remember the language in `localStorage` under `safeflow.lang`, and the language is shared by every twin on the page.
- **Keyboard.** It listens for `Esc` (closes its own panels) and, in first-person view, `W A S D`.
- **Graphics.** Each twin is its own WebGL canvas; split comparison uses two. Mount one twin at a time and unmount it when its panel closes.
- **Updating.** There is no package yet: to update, copy `src/safeflow/` again. Keep local edits out of the copied folder.
