// Partner integrations: public identifiers only. Keys live in project secrets, never here.
export const NEBIUS = {
  baseUrl: 'https://api.tokenfactory.nebius.com/v1',
  // Model ID and list prices as published in the Token Factory catalogue (checked 2026-12-20).
  model: 'Qwen/Qwen3-30B-A3B-Instruct-2507',
  inputUsdPerMillion: 0.1,
  outputUsdPerMillion: 0.3,
  maxTokens: 420,
} as const;

// Registered on Agentverse by the owner and checked against its public profile endpoint on 2026-12-22.
// asiOneUrl stays empty on purpose: no verifiable direct ASI:One URL was found, so the card tells the
// visitor to @mention the address instead of inventing a link.
const ADDRESS = 'agent1qgsnltgjd8f2nu0wgrfke448mxku3x62eg3u97ds2vxuru93gpgkqtt8und';

export const FETCH_AGENT = {
  address: ADDRESS,
  profileUrl: `https://agentverse.ai/agents/details/${ADDRESS}/profile`,
  asiOneUrl: '',
  sampleRequest: 'Check push-fall risk at the old platform with half-height screen doors',
} as const;

export const TOOL_PATH = '/api/public/safeflow/report';
