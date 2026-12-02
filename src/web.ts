// Web implementation of the Spirit Workplay Capacitor plugin.
// Same surface as the native wrappers, backed by the same repository
// JSONs (imported as modules; the bundler resolves them). Simulation-only.
import type { SpiritWorkplayPlugin, TaskEnvelope } from './definitions';
import type { ProviderSummary, SpiritSettings } from './index';
import registry from '../provider/provider-registry.json';
import standaloneSettings from '../settings/standalone.spirit.settings.json';
import ashshowSettings from '../settings/ashshow.spirit.settings.json';

const ENVELOPE_OWNERS = ['PIEVE', 'PAX', 'PET', 'WORK'];
const ENVELOPE_STATUSES = ['DRAFT', 'READY', 'AUTHORIZED', 'REVIEW', 'COMPLETE'];

function settingsFor(app: 'standalone' | 'ashshow'): SpiritSettings {
  if (app === 'standalone') return standaloneSettings as unknown as SpiritSettings;
  if (app === 'ashshow') return ashshowSettings as unknown as SpiritSettings;
  throw new Error(`unknown application: ${app}`);
}

export class SpiritWorkplayWeb implements SpiritWorkplayPlugin {
  async listProviders(): Promise<{ providers: ProviderSummary[] }> {
    return {
      providers: (registry as any).providers.map((p: any) => ({
        id: p.id,
        display_name: p.display_name,
        api: p.api,
        base_url: p.base_url,
        default_model_alias: p.default_model_alias,
        models: p.models.map((m: any) => ({ id: m.id, role: m.role })),
      })),
    };
  }

  async getSettings(options: { app: 'standalone' | 'ashshow' }): Promise<{ settings: SpiritSettings }> {
    return { settings: settingsFor(options.app) };
  }

  async simulatedReply(options: {
    provider: string;
    model: string;
    input: string;
    app?: 'standalone' | 'ashshow';
  }): Promise<{ reply: string }> {
    const settings = options.app ? settingsFor(options.app) : null;
    const voice = settings?.personality?.voice ?? 'Guide';
    const wisdom = settings?.personality?.wisdom_mode ?? 'Inquiry Led';
    const rituals = settings?.personality?.rituals ?? [];
    const ritualLine = rituals.length ? `Ritual: ${rituals[0]}. ` : '';
    return {
      reply: `[simulated · ${options.provider}/${options.model} · voice ${voice} · ${wisdom}] ${ritualLine}Received: ${options.input}`,
    };
  }

  async validateEnvelope(options: { envelope: TaskEnvelope }): Promise<{ valid: boolean; errors: string[] }> {
    const e = options.envelope as any;
    const errors: string[] = [];
    if (typeof e?.id !== 'number' || !Number.isInteger(e.id)) errors.push('id must be an integer');
    if (typeof e?.title !== 'string' || e.title.length === 0) errors.push('title must be a non-empty string');
    if (!ENVELOPE_OWNERS.includes(e?.owner)) errors.push('owner must be one of PIEVE, PAX, PET, WORK');
    if (typeof e?.risk !== 'number' || !Number.isInteger(e.risk) || e.risk < 0 || e.risk > 3)
      errors.push('risk must be an integer 0-3');
    if (typeof e?.scope !== 'string' || e.scope.length === 0) errors.push('scope must be a non-empty string');
    if (!ENVELOPE_STATUSES.includes(e?.status)) errors.push('status must be one of DRAFT, READY, AUTHORIZED, REVIEW, COMPLETE');
    return { valid: errors.length === 0, errors };
  }

  async runtimeInfo(): Promise<{ interface: string; law: string; version: string; simulation: string }> {
    return {
      interface: (registry as any).interface,
      law: (registry as any).law,
      version: '0.3.0',
      simulation: 'simulation-first',
    };
  }
}
