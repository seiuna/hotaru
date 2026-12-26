import { describe, expect, it } from 'vitest';
import type { AppContext } from '../context.js';
import { ENABLED, P2P, Server, createPluginHost, registerPlugins } from './index.js';

const ctx = { config: {}, redis: {}, instanceId: 'test', now: () => 0 } as unknown as AppContext;

describe('functional plugin declarations', () => {
  it('registers a packet with permission, name, types, status and handler', () => {
    const host = createPluginHost(ctx);
    const handler = () => undefined;
    host.applyPacket((packet) => {
      packet.withPermission('hotaru:ircserver', 'denied');
      packet.withName('system.test');
      packet.withType(P2P, Server);
      packet.status(ENABLED);
      packet.handle(handler);
    });
    expect(host.get('system.test')).toMatchObject({
      name: 'system.test',
      types: [P2P, Server],
      permission: { scope: 'hotaru:ircserver', message: 'denied' },
      status: 'ENABLED',
      handler,
    });
    expect(host.size).toBe(1);
  });

  it('rejects duplicate names and incomplete declarations', () => {
    const host = createPluginHost(ctx);
    host.applyPacket((packet) => {
      packet.withName('system.dup');
      packet.handle(() => undefined);
    });
    expect(() =>
      host.applyPacket((packet) => {
        packet.withName('system.dup');
        packet.handle(() => undefined);
      }),
    ).toThrow(/duplicate packet name/);
    expect(() => host.applyPacket((packet) => packet.withName('system.no_handler'))).toThrow(
      /missing packet\.handle/,
    );
    expect(() =>
      host.applyPacket((packet) => {
        packet.withName('bad name');
        packet.handle(() => undefined);
      }),
    ).toThrow(/invalid packet name/);
  });

  it('registers the built-in plugins through the unified index', () => {
    const host = registerPlugins(ctx);
    expect(host.get('system.ping')?.types).toEqual([P2P, Server]);
    expect(host.get('system.ping')?.status).toBe('ENABLED');
    expect(host.get('plugin.example')?.types).toEqual([P2P, Server]);
    expect(host.get('plugin.example')?.permission?.scope).toBe('hotaru:ircserver');
    expect(host.get('plugin.example')?.status).toBe('ENABLED');
  });
});
