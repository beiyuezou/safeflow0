// Partner integrations: public identifiers only. Keys live in project secrets, never here.
export const NEBIUS = {
  baseUrl: 'https://api.tokenfactory.nebius.com/v1',
  // Model ID and list prices as published in the Token Factory catalogue (checked 2026-12-20).
  model: 'Qwen/Qwen3-30B-A3B-Instruct-2507',
  inputUsdPerMillion: 0.1,
  outputUsdPerMillion: 0.3,
  maxTokens: 420,
} as const;

// Filled in once the agent is registered on Agentverse; empty means "not registered yet".
export const FETCH_AGENT = {
  address: '',
  asiOneUrl: '',
  sampleRequest: 'Check push-fall risk at the old platform with half-height screen doors',
} as const;

export const TOOL_PATH = '/api/public/safeflow/report';
