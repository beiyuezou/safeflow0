# SafeFlow

### 3D Spatial Intelligence for Safer Metro Spaces
### 用空间智能，提前发现地铁空间风险

**See the risk. Compare the intervention. Design for prevention.**

**看见风险 · 比较对策 · 为预防而设计**

[**Explore the live demo / 体验在线演示 →**](https://safeflow0.lovable.app)

[**Watch the demo video / 观看路演视频 →**](https://youtu.be/AqBExqM34Po)

[English](#english) · [中文](#中文) · [Development / 本地开发](#development--本地开发)

---

## English

### Why SafeFlow?

Can the layout of a metro station make harm easier — and can better design reduce that opportunity?

SafeFlow explores this question through interactive 3D simulations. Motivated by random attacks and platform push-fall incidents, it focuses on **spatial vulnerabilities rather than profiling people**: unprotected platform edges, obstructed sightlines, crowd bottlenecks, and long distances to emergency assistance.

The goal is not to predict crime or guarantee prevention. It is to make risk points visible and help teams compare preventive design options before implementation.

### What you can explore

| Capability | What it shows |
| --- | --- |
| **10 interactive metro scenarios** | Platform waiting, boarding/alighting, island platforms, old-platform retrofit, entrances, vertical circulation, fare gates, transfer corridors, tunnel evacuation, and train interiors. |
| **Spatial defense diagnostics** | Simulated push-fall exposure, column-related CCTV blind spots, and distance/walking time to the nearest SOS/AED point in platform scenes. |
| **Configurable interventions** | Compare screen doors, a lifting rope gate in the retrofit scene, stand-back markings, convex column mirrors, and emergency-point spacing. |
| **Detailed 3D presentation** | Animated rope-gate lifting, emergency beacons, mirror fixtures, crowd movement, and risk overlays. |
| **Split comparison** | View the scene's worst-case baseline alongside the selected configuration, with matching facilities and comparative metrics. |
| **Safety checklist** | An A–E rating and 0–100 score across the applicable safety dimensions, with item-level values, grading bands, and evidence labels. |
| **Retrofit proposal** | In the old-platform scene, generate an illustrated panel with diagnosis, improvement percentages, individual measures, staged packages, and residual risks. Apply a package directly to the scene. |
| **Attack-window comparison** | Compare assumed action time, the spatial lower bound on help access, and a simplified opportunity window across retrofit stages. |
| **English / Chinese** | Switch languages in the top controls. First-time visitors start in English. |

### A short demo walkthrough

1. Open the [live demo](https://safeflow0.lovable.app) and select **Old platform retrofit** from the scene menu.
2. Switch between **Orbit**, **Top**, and **Close-up** views to inspect edges, columns, emergency points, and crowds.
3. Compare no barrier, a rope gate, and screen doors; adjust markings, mirrors, and emergency-point spacing.
4. Enable split comparison to examine the baseline and intervention side by side.
5. Open the safety checklist, then the retrofit proposal to review diagnosis, simulated improvements, and staged recommendations.
6. Apply a proposed stage and inspect the updated scene. Use **中 / EN** for bilingual demonstrations.

### Method and interpretation

SafeFlow separates simulation calculations from 3D presentation. The retrofit proposal samples a complete 90-second train-arrival cycle and compares each metric's worst value; these peaks need not occur at the same instant.

The checklist draws on concepts from **CPTED, defensible space, situational crime prevention, and crowd science**. Items distinguish standards, literature, and project assumptions. It is an exploratory comparison framework, **not a certified compliance assessment**; references, thresholds, and provisional weights need independent review before academic or engineering use. Only dimensions covered by a scene contribute to its rating.

### Important limitations

- Crowds and risk metrics are generated simulations, not observed passenger records or calibrated operational forecasts. SafeFlow does not collect or store real passenger personal information.
- Improvement percentages compare model configurations; they do **not** represent measured reductions in crime probability, guaranteed safety, or financial ROI.
- Attack timings are explicit assumptions. SOS walking time excludes detection, reporting, staff arrival, and train braking; it is **not a promised time to stop an assault**.
- Barriers are treated as blocking the direct push path in the simplified model. Rope gaps, impact resistance, and real-world barrier failure are not modeled.
- Convex mirrors use simplified visibility compensation. Flashing beacons identify emergency points; alarm and emergency train-stop linkage are not modeled.
- Cost levels and construction descriptions are provisional assumptions, not quotations or approved engineering designs.

### Next research priorities

Calibrate parameters with measured station data and expert review; verify cited guidance and grading thresholds; evaluate barrier mechanics, alarm-response chains, and additional crowd-routing options. These are research priorities, not completed capabilities.

---

## 中文

### 为什么做 SafeFlow？

地铁空间的布局，会不会让伤害更容易发生？能否通过提前改造，减少这样的机会？

SafeFlow 通过交互式三维模拟探索这个问题。项目受到地铁随机伤害与推落站台事件的启发，关注的是**空间弱点，而不是对人的画像**：无防护的站台边缘、被立柱遮挡的视线、拥挤瓶颈，以及过远的求助点。

我们的目标不是预测犯罪或承诺阻止犯罪，而是让风险点可见，让团队在实施前比较预防方案。

### 核心功能

- **10 个地铁场景**：站台等车、上下车、岛式站台、老旧站台改造、出入口、垂直交通、站厅闸机、换乘通道、区间隧道疏散、车厢内部。
- **空间防卫诊断**：站台场景展示模拟推落暴露、立柱监控盲区，以及最近 SOS/AED 点的距离与步行时间。
- **可调整的预防设施**：屏蔽门、老旧站台升降绳索门、候车后移线、立柱凸面镜和应急点间距。
- **细腻三维表达**：绳索门升降、应急爆闪灯、凸面镜、人群运动与风险叠加显示。
- **原状与改造分屏**：最不利原状与当前方案并排展示，设施与指标对应。
- **空间安全检查表**：适用维度的 A–E 评级与百分制得分，逐项展示数值、分档及依据类型。
- **智能改造建议书**：老旧站台场景提供图文诊断、模拟改善百分比、单项对策、分步路线和剩余风险，可直接套用阶段方案。
- **作案窗口时间对比**：比较假设动作时间、求助触达空间下限与简化机会窗口。
- **中英文切换**：顶部「中 / EN」一键切换，首次打开默认英文。

### 推荐演示流程

打开[在线演示](https://safeflow0.lovable.app)，选择「老旧站台改造」；依次使用环绕、俯视和特写观察空间。切换无门、绳索门和屏蔽门，调整后移线、凸面镜与应急点间距，再打开分屏对比、空间安全检查表和改造建议书。套用一个阶段方案，观察画面与指标变化。

### 方法与边界

改造建议书对一个完整的 **90 秒进站周期**进行采样，取各指标的最不利值；这些峰值不一定同时发生。检查体系借鉴 CPTED、防卫空间、情境犯罪预防与人群科学，区分规范、文献和假设；只对场景已覆盖的维度计分。它是方案比较工具，**不是规范合规认证**，引用、分档和暂定权重仍需独立核对。

所有人群和风险数值均为生成模拟，不是真实乘客记录或校准后的运营预测；不采集或存储真实乘客个人信息。改善百分比不是犯罪概率降幅、安全保证或投资回报。

作案时间为显式假设；SOS 步行时间不包括发现、报警、站务到场和列车制动，不能解读为承诺的制止时间。简化模型把防护门视为阻隔直接推落路径，但未模拟绳索间隙、抗冲击能力和实际失效。凸面镜视线补偿也为简化处理；爆闪灯仅标识应急点，未模拟报警与紧急停车联动。造价量级和施工描述为暂定假设，不是报价或获批工程方案。

后续研究重点：实测与专家校准、引用和评级依据核验、防护设施力学、报警响应链，以及更多人流分流方案；这些尚未完成。

---

## AI & agent integrations / AI 与智能体接入

The **AI & agents** button opens Nebius review, Fetch.ai agent-tool testing and Luxor audit evidence. The current code includes a Nebius Token Factory adapter (`Qwen/Qwen3-30B-A3B-Instruct-2507`), an ASI:One chat-protocol agent and a Luxor SDK batch-audit runner. **Nebius has returned a real review in the preview:** the returned Qwen model took 1.05 s with 1,052 input and 67 output tokens. Provider-account usage still needs owner confirmation. Fetch.ai registration has been verified against the owner-provided Agentverse public profile; its ASI:One share link and agent-to-simulation connection remain unverified; Luxor completed a real ten-scene sandbox audit in 3.97 s; its session evidence is shown in the panel. No fake address, token usage or sandbox evidence is shown.

顶部 **AI 与智能体** 入口提供 Nebius 点评、Fetch.ai 评估工具测试与 Luxor 审计证据。三家的代码已经准备好，但不等于真实接入已完成：Nebius 已在预览完成真实点评，耗时 1.05 秒，输入 1,052、输出 67 个 Token；账户用量仍需持有者核对。Fetch.ai 已核验公开注册资料；仍等待 ASI:One 分享链接与智能体调用模拟评估的端到端验证，Luxor 已完成真实十场景沙箱审计（3.97 秒），面板展示运行证据。界面不会展示虚构的地址、Token 用量或沙箱成果。

See [Partner integration guide / 接入说明](docs/PARTNER_INTEGRATIONS.md) for the exact API, scripts, model ID, costs and outstanding proof requirements.

## Development / 本地开发

### Stack / 技术栈

React 19 · TanStack Start / Router · Three.js · React Three Fiber · Vite · Tailwind CSS v4 · Vitest

The simulator renders in the browser and needs a WebGL-capable browser. Its simulation features need no database, external AI service, or API keys.

模拟器在浏览器中运行，需要支持 WebGL；模拟功能无需数据库、外部 AI 服务或接口密钥。

### Run locally / 本地运行

Install [Bun](https://bun.sh), open a local copy of this repository, and run:

安装 [Bun](https://bun.sh)，进入本仓库的本地副本后运行：

```sh
bun install
bun run dev
```

Open the local URL printed by Vite. / 打开 Vite 输出的本地地址。

```sh
# Tests / 测试
bun run test --maxWorkers=2

# Production build / 生产构建
bun run build
```

### Embed in another app / 嵌入其他应用

SafeFlow can also run as a module inside another React app: `SafeFlowTwin` fills the panel it is given, takes its scene and settings from the host, and reports the live assessment back; `stationReport()` returns the same assessment without rendering anything. The `/embed` page shows it inside a mock host page, and [docs/ATLAS_INTEGRATION.md](docs/ATLAS_INTEGRATION.md) is the step-by-step guide.

SafeFlow 也可以作为模块嵌入其他 React 应用：`SafeFlowTwin` 铺满宿主给它的面板，由宿主指定场景与参数，并把实时评估结果回传；`stationReport()` 不渲染画面也能给出同样的评估。`/embed` 页面演示了它放在示意宿主页面里的样子，接入步骤见 [docs/ATLAS_INTEGRATION.md](docs/ATLAS_INTEGRATION.md)。

```tsx
import { SafeFlowTwin } from "./safeflow";

<div style={{ height: 640 }}>
  <SafeFlowTwin scene="retrofit" lang="en" onReport={(r) => console.log(r.grade, r.score)} />
</div>
```

### Project map / 项目结构

| Path | Responsibility / 职责 |
| --- | --- |
| `src/routes/index.tsx` | Browser-rendered simulator entry / 浏览器渲染入口 |
| `src/safeflow/app.jsx` | Main interface and controls / 主界面与操作 |
| `src/safeflow/scenes/` | Scene simulation models / 场景模拟模型 |
| `src/safeflow/views/` | 3D views and centralized camera settings / 三维视图与集中相机配置 |
| `src/safeflow/defense.js` | Shared spatial defense calculations / 共用空间防卫计算 |
| `src/safeflow/standard.js` | Checklist, evidence labels, and grading / 检查项、依据与评级 |
| `src/safeflow/proposal.js` | Retrofit comparisons and timing assumptions / 改造比较与时间假设 |
| `src/safeflow/index.js`, `SafeFlowTwin.jsx` | Module entry and embeddable twin / 模块入口与可嵌入组件 |
| `src/safeflow/report.js`, `headless.js` | Assessment reports for a host app, without rendering / 面向宿主的评估结果（不渲染画面） |
| `src/routes/embed.tsx` | Mock host page showing the embedded twin / 嵌入预览页 |
| `src/safeflow/i18n.js`, `i18n-en.js` | Chinese/English presentation translation / 中英文展示翻译 |
| `src/test/` | Simulation, defense, grading, proposal, routing, and translation tests / 模拟、防卫、评级、建议书、页面与翻译测试 |

Built and maintained with [Lovable](https://lovable.dev). / 使用 [Lovable](https://lovable.dev) 开发与维护。



# MIT License

Copyright (c) 2026 beiyuezou

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## Demo video
[**Watch on YouTube / 在 YouTube 观看 →**](https://youtu.be/AqBExqM34Po)

