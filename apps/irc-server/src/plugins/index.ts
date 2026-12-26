import type { AppContext } from '../context.js';
import { createPluginHost, type PluginHost } from './registry.js';
import type { PluginRegistrar } from './api.js';
import ping from './ping/index.js';
import example from './example/index.js';

/**
 * Unified plugin imports. Every plugin lives in `plugins/<name>/index.ts` and
 * defaults to `(App) => void`; add its import here and append it to the list.
 */
const plugins: PluginRegistrar[] = [ping, example];

/** Builds the packet host and runs every plugin's functional declarations. */
export function registerPlugins(ctx: AppContext): PluginHost {
  const app = createPluginHost(ctx);
  for (const plugin of plugins) plugin(app);
  return app;
}

export * from './api.js';
export { type PluginHost, createPluginHost } from './registry.js';
