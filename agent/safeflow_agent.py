"""ASI:One chat-protocol agent; run on a Python host, not a web Worker."""
import os
import re
import time
import httpx
from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent, chat_protocol_spec
seed = os.environ.get('SAFEFLOW_AGENT_SEED')
if not seed:
    raise RuntimeError('Set SAFEFLOW_AGENT_SEED privately for a stable agent identity.')
agent = Agent(name='safeflow-spatial-risk-agent', seed=seed, port=8001, mailbox=True, publish_agent_details=True)
protocol = Protocol(spec=chat_protocol_spec)
endpoint = os.environ.get('SAFEFLOW_TOOL_URL', 'https://safeflow0.lovable.app/api/public/safeflow/report')
SCENES = ['retrofit', 'island', 'wait', 'board', 'entrance', 'vertical', 'gates', 'corridor', 'tunnel', 'carinside']

@protocol.on_message(ChatMessage)
async def handle_message(ctx: Context, sender: str, msg: ChatMessage):
    await ctx.send(sender, ChatAcknowledgement(acknowledged_msg_id=msg.msg_id))
    text = ' '.join(c.text for c in msg.content if isinstance(c, TextContent)).lower()
    scene = next((s for s in SCENES if re.search(r'\b' + s + r'\b', text)), 'retrofit')
    params = {'scene': scene, 'flow': 'off' if 'off-peak' in text else 'peak'}
    if 'full' in text: params['screen'] = 'full'
    elif 'half' in text: params['screen'] = 'half'
    elif 'rope' in text: params['screen'] = 'rope'
    elif 'no door' in text: params['screen'] = 'none'
    if 'mirror' in text: params['mirror'] = 'true'
    if 'sos' in text: params['sos'] = 'last'
    if 'stand-back' in text: params['guide'] = 'true'
    started = time.monotonic()
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.get(endpoint, params=params)
            res.raise_for_status()
            report = res.json()
        current, base = report['current'], report['baseline']
        metrics = '; '.join(f"{m['label']['en']}: {m['value']} {m['unit']['en']}" for m in current['metrics'])
        answer = (f"{report['name']['en']} ({report['flow']}): no-protection baseline {base['grade']} {base['score']}/100 → "
                  f"requested/default setup {current['grade']} {current['score']}/100. {metrics}. Settings: {current['params']}. "
                  f"Tool response in {time.monotonic()-started:.2f}s. "
                  "Simulated, worst-of-cycle comparison — not measured data or a real-station warning. "
                  "If you did not name a scene, I used Old platform retrofit. Unspecified settings use the scene defaults.")
        if report.get('ignored'): answer += f" Not applicable to this scene: {report['ignored']}."
    except Exception:
        answer = 'SafeFlow returned no assessment. Try: Check retrofit with half-height screen doors.'
    await ctx.send(sender, ChatMessage(content=[TextContent(type='text', text=answer), EndSessionContent(type='end-session')]))

@protocol.on_message(ChatAcknowledgement)
async def handle_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
    pass
agent.include(protocol, publish_manifest=True)
if __name__ == '__main__':
    agent.run()
