// Type declarations for the Spirit Workplay npm entry (src/index.js).
// These mirror the repository files; they do not add behaviour.

export interface ProviderModel {
  id: string;
  role: string;
}

// A spirit-provider/v1 implementation. See provider/interface.js for the
// full contract and provider/PROVIDER_INTERFACE.md for how to add one.
export interface ProviderDefinition {
  id: string;
  displayName: string;
  api: string;
  baseUrl: string;
  auth: string;
  capabilities: string[];
  defaultModelAlias: string;
  models: ProviderModel[];
  modelNote?: string;
  interface: string;
  resolveModel(model: string): string;
  complete(options: {
    input: string;
    model: string;
    settings?: SpiritSettings | null;
  }): Promise<{ text: string }>;
  stream?(options: {
    input: string;
    model: string;
    settings?: SpiritSettings | null;
    signal?: AbortSignal;
  }): AsyncGenerator<string, { status: string; provider: string; model: string; text: string }, unknown>;
}

export interface ProviderValidation {
  valid: boolean;
  errors: string[];
}

export interface ProviderRegistry {
  interface: string;
  law: string;
  providers: ProviderDefinition[];
  [key: string]: any;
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
  constructor(settings?: SpiritSettings | null, registry?: ProviderRegistry);
  readonly settings: SpiritSettings | null;
  readonly registry: ProviderRegistry;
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
export declare const builtinRegistry: ProviderRegistry;
export declare const builtinProviders: ProviderDefinition[];
export declare const exampleProvider: ProviderDefinition;

export interface LiveAuthorizationRequest {
  application_id: 'standalone' | 'ashshow';
  provider: string;
  scope: 'provider.live-call';
}

export interface LiveOptions {
  apiKey: string;
  /** OpenAI only: the concrete model bound to the account (the alias is not a wire model). */
  model?: string;
  /** Called before every live turn; persist an attributable host audit receipt before returning true. */
  authorize: (request: LiveAuthorizationRequest) => boolean;
  /** Optional fetch implementation; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

export declare function defineProvider(def: ProviderDefinition): ProviderDefinition;
export declare function validateProvider(def: any): ProviderValidation;
export declare function registerProvider(registry: ProviderRegistry, def: ProviderDefinition): ProviderRegistry;
export declare function replaceProvider(registry: ProviderRegistry, def: ProviderDefinition): ProviderRegistry;
export declare function providerSummary(def: ProviderDefinition): ProviderSummary;

export declare function defineLiveProvider(def: ProviderDefinition, options: LiveOptions): ProviderDefinition;
export declare function createLiveRuntime(app: 'standalone' | 'ashshow', options: LiveOptions & { provider: string; settings?: SpiritSettings }): SpiritRuntime;
export declare const spiritSettingsSchema: any;
export declare const standaloneSettings: SpiritSettings;
export declare const ashshowSettings: SpiritSettings;
export declare const taskEnvelopeSchema: any;

export declare function listProviders(): ProviderSummary[];
export declare function getProvider(id: string): ProviderDefinition;
export declare function loadSettings(app: 'standalone' | 'ashshow'): SpiritSettings;
export declare function createRuntime(app: 'standalone' | 'ashshow', registry?: ProviderRegistry): SpiritRuntime;
