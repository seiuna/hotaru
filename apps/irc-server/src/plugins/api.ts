import type { ClientMessage, SrpErrorCode } from '@hotaru/srp-protocol';
import type { AppContext } from '../context.js';
import type { DeliverableMessage } from '../runtime/contracts.js';
import type { ManagedConnection } from '../runtime/registry.js';

/**
 * Where a packet may originate. `P2P` is a client-originated business message
 * (`MESSAGE` frame) handled before the default router; `Server` reserves the
 * name for server-side invocation by a plugin.
 */
export const P2P = 'P2P' as const;
export const Server = 'Server' as const;
export const GROUP = 'GROUP' as const;
export const BROADCAST = 'BROADCAST' as const;
export const PACKET_TYPES = [P2P, Server, GROUP, BROADCAST] as const;
export type PacketType = (typeof PACKET_TYPES)[number];

/** Convenience namespace: `packet.withType(PacketType.P2P, PacketType.Server)`. */
export const PacketType = { P2P, Server, GROUP, BROADCAST } as const;

export const PacketStatus = {
  ENABLED: 'ENABLED',
  DISABLED: 'DISABLED',
  BETA: 'BETA',
} as const;
export type PacketStatus = (typeof PacketStatus)[keyof typeof PacketStatus];

/** Short aliases matching the declaration style `packet.status(ENABLED)`. */
export const ENABLED = PacketStatus.ENABLED;
export const DISABLED = PacketStatus.DISABLED;
export const BETA = PacketStatus.BETA;

/** Context passed to a packet handler. Only P2P invocation has frame/message/connection. */
export interface PacketContext {
  source: PacketType;
  ctx: AppContext;
  app: App;
  connection?: ManagedConnection;
  frame?: ClientMessage;
  message?: DeliverableMessage;
  payload?: unknown;
  /** Write one raw frame to the initiating connection. */
  send: (frame: unknown) => void;
  /** Send a final ACK (`delivered` / `failed`) for the initiating message. */
  ack: (status: 'delivered' | 'failed', extra?: { recipients?: number; reason?: SrpErrorCode }) => void;
  /** Send a failed ACK with a protocol reason. */
  fail: (reason: SrpErrorCode) => void;
}

/**
 * Return `false` to fall through to the normal router after a plugin handler
 * has run. Any other return value marks the packet as handled.
 */
export type PacketHandler = (context: PacketContext) => void | boolean | Promise<void | boolean>;

export interface PacketDefinition {
  name: string;
  types: PacketType[];
  permission?: { scope: string; message?: string };
  status: PacketStatus;
  handler: PacketHandler;
}

/**
 * Functional packet declaration DSL:
 *
 * ```ts
 * App.applyPacket((packet) => {
 *   packet.withPermission('hotaru:ircserver', 'Missing permission');
 *   packet.withName('system.ping');
 *   packet.withType(P2P, Server);
 *   packet.status(ENABLED);
 *   packet.handle((context) => context.ack('delivered'));
 * });
 * ```
 */
export interface PacketBuilder {
  withPermission(permission: string, message?: string): PacketBuilder;
  withName(name: string): PacketBuilder;
  withType(...types: PacketType[]): PacketBuilder;
  handle(handler: PacketHandler): PacketBuilder;
  status(status: PacketStatus): PacketBuilder;
}

export interface App {
  readonly ctx: AppContext;
  applyPacket(configure: (packet: PacketBuilder) => void): PacketDefinition;
}

export type PluginRegistrar = (App: App) => void;
