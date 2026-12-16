import { createFileRoute } from "@tanstack/react-router";
import SafeFlowApp from "../safeflow/app.jsx";
import "../safeflow/style.css";
import "../safeflow/standalone.css";

const description =
  "A 3D metro station risk sandbox: ten simulated scenes showing crowd density, weak points in spatial defence and before/after retrofit comparisons. Available in English and Chinese.";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SafeFlow · 3D Metro Spatial Risk Simulator" },
      { name: "description", content: description },
      { property: "og:title", content: "SafeFlow · 3D Metro Spatial Risk Simulator" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <SafeFlowApp />;
}
