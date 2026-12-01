// Type declarations for the Spirit Workplay npm entry (src/index.js).
// These mirror the repository files; they do not add behaviour.

export interface ProviderModel {
  id: string;
  role: string;
}

export interface ProviderSummary {
  id: string;
  display_name: string;
  api: string;
  base_url: string;
  default_model_alias: string;
  models: ProviderModel[];
}

export interface SpiritPersonality {
  voice: string;
  wisdom_mode: string;
  reflection: number;
  compassion: number;
  curiosity: number;
  directness: number;
  rituals: string[];
  boundaries: string[];
}

export interface SpiritSettings {
  application_id: string;
  owner_id: string;
  spirit_id: string;
  identity: { name: string; presence: string };
  personality: SpiritPersonality;
  default_provider: string;
  selected_model: string;
  memory_policy: string;
  permissions: { memory_consent: boolean; provider_consent: boolean };
  tool_allowlist: string[];
  runflow_policy: string;
  provider_connections: Array<{ provider: string; configured: boolean }>;
  audit_preferences: { receipts: boolean; retain_days: number };
  updated_at: string;
  law: string;
  namespace: string;
}

export interface Usage {
  turns: number;
  input_tokens: number;
  output_tokens: number;
}

export interface TurnResult {
  status: string;
  provider: string;
  model: string;
  text: string;
  usage: Usage;
}

export interface RunTurnOptions {
  provider: string;
  model: string;
  input: string;
  signal?: AbortSignal;
}

export declare class SpiritRuntime {
  constructor(settings?: SpiritSettings | null);
  readonly settings: SpiritSettings | null;
  readonly usage: Usage;
  selectModel(provider: string, model: string): string;
  resolveFromSettings(): { provider: string; model: string };
  runTurn(options: RunTurnOptions): AsyncGenerator<string, TurnResult, unknown>;
  getUsage(): Usage;
}

export declare function simulatedReply(options: {
  provider: string;
  model: string;
  input: string;
  settings?: SpiritSettings | null;
}): string;

export declare function usageFor(text: string): number;

export declare const version: string;
export declare const law: string;
export declare const providerInterface: string;
export declare const providerRegistry: any;
export declare const spiritSettingsSchema: any;
export declare const standaloneSettings: SpiritSettings;
export declare const ashshowSettings: SpiritSettings;
export declare const taskEnvelopeSchema: any;

export declare function listProviders(): ProviderSummary[];
export declare function getProvider(id: string): any;
export declare function loadSettings(app: 'standalone' | 'ashshow'): SpiritSettings;
export declare function createRuntime(app: 'standalone' | 'ashshow'): SpiritRuntime;
