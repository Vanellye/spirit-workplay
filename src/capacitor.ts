// Capacitor registration for Spirit Workplay.
// Loaded only by Capacitor consumers; the plain Node entry is src/index.js.
import { registerPlugin } from '@capacitor/core';
import type { SpiritWorkplayPlugin } from './definitions';

const SpiritWorkplay = registerPlugin<SpiritWorkplayPlugin>('SpiritWorkplay', {
  web: () => import('./web').then((m) => new m.SpiritWorkplayWeb()),
});

export { SpiritWorkplay };
export type { SpiritWorkplayPlugin };
