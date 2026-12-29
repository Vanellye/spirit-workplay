// Capacitor plugin interface for Spirit Workplay.
// Mirrors the npm entry (src/index.js) over the Capacitor bridge: the same
// provider registry, per-app Spirit settings, simulated reply, Runflow
// envelope validation, and runtime info — no live provider calls, no
// credentials. The native wrappers (ios/, android/) implement these
// methods; web.ts implements them for the web.
import type { ProviderSummary, SpiritSettings } from './index';

export interface TaskEnvelope {
  id: number;
  title: string;
  owner: 'PIEVE' | 'PAX' | 'PET' | 'WORK';
  risk: 0 | 1 | 2 | 3;
  scope: string;
  status: 'DRAFT' | 'READY' | 'AUTHORIZED' | 'REVIEW' | 'COMPLETE';
}

export interface SpiritWorkplayPlugin {
  /** The provider registry: id, display name, API, base URL, default model alias, models. */
  listProviders(): Promise<{ providers: ProviderSummary[] }>;
  /** The Spirit settings for one application ('standalone' or 'ashshow'). */
  getSettings(options: { app: 'standalone' | 'ashshow' }): Promise<{ settings: SpiritSettings }>;
  /**
   * A deterministic simulated reply, shaped by the selected provider/model
   * and the given app's settings (voice, wisdom mode, first ritual).
   * The reply is labelled as simulated; it is not a live provider call.
   */
  simulatedReply(options: {
    provider: string;
    model: string;
    input: string;
    app?: 'standalone' | 'ashshow';
  }): Promise<{ reply: string }>;
  /** Validate an envelope against the Runflow task-envelope schema. */
  validateEnvelope(options: { envelope: TaskEnvelope }): Promise<{ valid: boolean; errors: string[] }>;
  /** The registry interface id, the Spirit Law, the package version, and the simulation mode. */
  runtimeInfo(): Promise<{ interface: string; law: string; version: string; simulation: string }>;
}
