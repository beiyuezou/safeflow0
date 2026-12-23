# SafeFlow partner integrations

The **AI & agents** button opens three proof cards. All assessments remain simulated, worst-of-cycle comparisons. AI review does not replace the checklist or change scores. No passenger records or community reports are sent to a partner.

## Nebius Token Factory

`src/lib/nebius.server.ts` calls the OpenAI-compatible chat completions endpoint with server-generated scene data, not user free text. The selected model is `Qwen/Qwen3-30B-A3B-Instruct-2507`. Catalogue prices checked 20 December 2026: $0.10/M input tokens, $0.30/M output tokens. Maximum output: 420 tokens per request. Costs are estimates, not the provider's invoice.

Set `NEBIUS_API_KEY` in Project Settings → Secrets, then **Analyse current scene**. The result shows the returned model ID, actual server response time, provider token counts and estimated cost. Verify usage separately in Token Factory. The app cannot verify the provider's billing dashboard. Calls incur Nebius charges; the RPC is public and has no account-level spend quota, so do not publish with a funded key until you have set provider-side limits appropriate for a public demo.

Source: https://docs.tokenfactory.nebius.com/api-reference/introduction
Catalogue: https://tokenfactory.nebius.com/api/public/models_info

## Fetch.ai / Agentverse / ASI:One

Exact public read-only tool:

```
https://safeflow0.lovable.app/api/public/safeflow/report?scene=retrofit&screen=half
```

Omit `scene` to list the ten scene IDs and allowed settings. `flow` is `peak` or `off`. The endpoint computes current/default and no-protection configurations; it never accesses stored reports or personal data. Invalid setting values return 400. Unknown keys are reported as ignored.

On an external Python 3.10+ host:

```
pip install -r agent/requirements.txt
# Set SAFEFLOW_AGENT_SEED privately for a stable identity.
python agent/safeflow_agent.py
```

The agent uses the official Chat Protocol, acknowledges requests, calls the SafeFlow tool and replies with its timing. Its limited English parser recognises the scene ID, full/half/rope doors, mirrors, SOS and stand-back lines. It is not a general natural-language reasoning agent.

Publish SafeFlow before using the production URL. Keep the Python process online, connect its mailbox in Agentverse, complete registration/discovery, and get the ASI:One direct link there. Put the real `agent1q…` address and direct link in `src/partners/config.ts` only after registration. The owner-provided address `agent1qgsnltgjd8f2nu0wgrfke448mxku3x62eg3u97ds2vxuru93gpgkqtt8und` returned the public profile **SafeFlow Subway Safety** on 22 December 2026. The card links to its Agentverse profile and can re-check registration. A profile response does not prove the agent is online or calling SafeFlow. Its current README describes conversational safety guidance, not the simulation tool connection. The ASI:One share link is still awaiting the owner; no direct chat link has been invented. The web card's tool timer is **not** ASI:One end-to-end timing; separately test the direct link and record whether it finishes under 20 seconds. The Fetch.ai user counter is not connected yet.

Source: https://innovationlab.fetch.ai/resources/docs/examples/chat-protocol/asi-compatible-uagents

## Luxor Sandbox

The Luxor SDK requires Node 22+ or Bun 1.3+. It runs from the developer terminal, not the app's Cloudflare Worker. No fake sandbox result is included.

```
# Set LUXOR_API_KEY privately (workspace key beginning lx_).
bun scripts/luxor-audit.mjs
```

This bundles the headless simulation, starts a Luxor Linux VM, copies the bundle, installs Node if necessary and runs all ten scenes inside the VM. The finally block closes the session. The run writes `src/partners/luxor-run.json`: real session ID, UTC time, command, output and scores. Commit that result and publish to show it on the Luxor card. This is a recorded sandbox run, not a live per-visitor job. Only the simulation bundle is transferred; no secrets or passenger data. SDK is a dev dependency and does not enter the app bundle.

Source: https://luxor.ai/docs/sandbox/quickstart

## 当前状态 / Current status

Nebius 密钥已安全配置，并在浏览器完成真实调用：模型 Qwen/Qwen3-30B-A3B-Instruct-2507，服务器响应 1.05 秒，输入 1,052、输出 67 个 Token。Token Factory 账户中的对应使用记录仍需账户持有者核对。Fetch.ai 已核验公开注册资料并填入地址；仍等待 ASI:One 分享链接、智能体调用模拟评估的端到端验证，以及用户计数器接入；Luxor 已完成真实十场景审计（3.97 秒），会话证据已保存，沙箱已关闭。没有把本地执行冒充 Luxor，也没有把网页接口计时冒充 ASI:One 计时。
