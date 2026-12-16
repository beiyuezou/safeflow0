import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LANGS, SafeFlowTwin, sceneList, setLang, useLang, type StationReport } from "../safeflow/index.js";
import { t } from "../safeflow/i18n.js";

const description =
  "A mock host page showing SafeFlow embedded as a module: the host picks the scene and receives the live safety assessment.";

export const Route = createFileRoute("/embed")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SafeFlow · Embedding preview" },
      { name: "description", content: description },
      { property: "og:title", content: "SafeFlow · Embedding preview" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmbedPreview,
});

const HOST_SCENES = ["retrofit", "island", "corridor"];
const pick = "rounded-md border border-border px-3 py-1.5 text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";

function EmbedPreview() {
  const lang = useLang();
  const [scene, setScene] = useState("retrofit");
  const [report, setReport] = useState<StationReport | null>(null);
  const scenes = sceneList().filter((s) => HOST_SCENES.includes(s.id));

  return (
    <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] bg-background text-foreground lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-1">
      <aside className="max-h-[42dvh] overflow-auto border-b border-border p-5 lg:max-h-none lg:border-r lg:border-b-0">
        <h1 className="text-lg font-semibold">{t("嵌入预览")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("这是一个示意的宿主页面：右侧面板里是作为模块嵌入的 SafeFlow，这一栏是宿主页面自己的内容。")}
        </p>

        <h2 className="mt-5 text-sm font-medium">{t("宿主指定场景")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {scenes.map((s) => (
            <button key={s.id} type="button" className={pick} aria-pressed={scene === s.id} onClick={() => setScene(s.id)}>
              {s.name[lang]}
            </button>
          ))}
        </div>

        <h2 className="mt-5 text-sm font-medium">{t("宿主指定语言")}</h2>
        <div className="mt-2 flex gap-2">
          {LANGS.map(([k, , full]) => (
            <button key={k} type="button" className={pick} aria-pressed={lang === k} onClick={() => setLang(k)}>
              {full}
            </button>
          ))}
        </div>

        <h2 className="mt-5 text-sm font-medium">{t("宿主收到的评估结果")}</h2>
        {report ? (
          <div className="mt-2 text-sm" data-testid="host-report">
            <p>
              {report.name[lang]} · {t("评级")} <b data-testid="host-grade">{report.grade}</b> · {t("得分")}{" "}
              <b data-testid="host-score">{report.score}</b>
            </p>
            {report.capped && <p className="mt-1 text-destructive">{t("关键项落到最差档，总评封顶为 D")}</p>}
            <ul className="mt-2 divide-y divide-border">
              {report.metrics.map((m) => (
                <li key={m.key} className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 py-1.5">
                  <span className="min-w-0 truncate">{m.label[lang]}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {m.value ?? "—"} {m.unit[lang]}
                  </span>
                  <b>{m.grade}</b>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t("等待评估结果…")}</p>
        )}
        <p className="mt-4 text-xs text-muted-foreground">{t("模拟比较值，不是实测客流，也不含真实个人信息。")}</p>
      </aside>

      <main className="min-h-0 min-w-0 p-4">
        <div className="h-full overflow-hidden rounded-xl border border-border" data-testid="twin-host">
          <SafeFlowTwin scene={scene} onSceneChange={setScene} onReport={setReport} />
        </div>
      </main>
    </div>
  );
}
