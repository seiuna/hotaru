import { ENABLED, P2P, Server, type App } from '../api.js';

const MAX_TEXT_LENGTH = 128;

/**
 * Example plugin: `plugin.example`.
 *
 * Request (any valid MESSAGE route; this plugin runs before the normal router):
 *
 * ```json
 * {
 *   "v": 1,
 *   "id": "example-1",
 *   "op": "MESSAGE",
 *   "type": "plugin.example",
 *   "route": { "mode": "DIRECT", "target": "4c1099df-e202-4e64-9ea2-9039be420143" },
 *   "payload": { "text": "hello" },
 *   "ttlMs": 30000
 * }
 * ```
 *
 * Success: `accepted` followed by `delivered` with `recipients: 1`.
 * Invalid payload: `accepted` followed by `failed` with `INVALID_ENVELOPE`.
 *
 * `withType(P2P, Server)` declares that the packet is available to both
 * player-originated messages and server-side triggers. `Server` triggers are
 * reserved for a plugin that explicitly dispatches them.
 */
export default function register(App: App): void {
  App.applyPacket((packet) => {
    packet.withPermission('hotaru:ircserver', 'plugin.example requires an IRC session');
    packet.withName('plugin.example');
    packet.withType(P2P, Server);
    packet.status(ENABLED);

    packet.handle(({ payload, ack, fail }) => {
      const text =
        payload !== null && typeof payload === 'object' && !Array.isArray(payload)
          ? (payload as { text?: unknown }).text
          : undefined;
      if (typeof text !== 'string' || text.trim().length === 0 || text.length > MAX_TEXT_LENGTH) {
        fail('INVALID_ENVELOPE');
        return;
      }
      ack('delivered', { recipients: 1 });
    });
  });
}
