import { createFileRoute } from "@tanstack/react-router";
import SafeFlowApp from "../safeflow/app.jsx";
import "../safeflow/style.css";

const description =
  "地铁站三维空间风险沙盘：模拟十个场景的客流密度、空间防卫弱点与改造前后对比。";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SafeFlow · 地铁站 3D 空间风险模拟器" },
      { name: "description", content: description },
      { property: "og:title", content: "SafeFlow · 地铁站 3D 空间风险模拟器" },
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
