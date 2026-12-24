import { ENABLED, P2P, Server, type App } from '../api.js';

/**
 * Minimal example plugin. It demonstrates the functional declaration style and
 * gives clients a cheap `system.ping` packet that is answered with a delivered ACK.
 *
 * Add new plugins as `plugins/<name>/index.ts` and import them in
 * `plugins/index.ts`.
 */
export default function register(App: App): void {
  App.applyPacket((packet) => {
    packet.withPermission('hotaru:ircserver', 'You need an IRC session to use system.ping');
    packet.withName('system.ping');
    packet.withType(P2P, Server);
    packet.status(ENABLED);
    packet.handle(({ ack }) => {
      ack('delivered');
    });
  });
}
