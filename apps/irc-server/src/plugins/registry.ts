import { validateTypeName } from '@hotaru/srp-protocol';
import type { AppContext } from '../context.js';
import {
  ENABLED,
  P2P,
  PACKET_TYPES,
  PacketStatus,
  type App,
  type PacketBuilder,
  type PacketDefinition,
  type PacketHandler,
  type PacketType,
} from './api.js';

class Builder implements PacketBuilder {
  name: string | undefined;
  types: PacketType[] = [];
  permission: { scope: string; message?: string } | undefined;
  statusValue: PacketStatus = ENABLED;
  handler: PacketHandler | undefined;

  withPermission(permission: string, message?: string): this {
    const scope = permission.trim();
    if (!scope) throw new Error('packet.withPermission requires a non-empty permission');
    this.permission = message === undefined ? { scope } : { scope, message };
    return this;
  }

  withName(name: string): this {
    const normalized = name.trim();
    const check = validateTypeName(normalized);
    if (!check.ok) throw new Error(`invalid packet name "${name}": ${check.reason}`);
    this.name = normalized;
    return this;
  }

  withType(...types: PacketType[]): this {
    if (types.length === 0) throw new Error('packet.withType requires at least one type');
    for (const type of types) {
      if (!PACKET_TYPES.includes(type)) throw new Error(`unknown packet type: ${String(type)}`);
    }
    this.types = [...new Set(types)];
    return this;
  }

  handle(handler: PacketHandler): this {
    if (typeof handler !== 'function') throw new Error('packet.handle requires a function');
    this.handler = handler;
    return this;
  }

  status(status: PacketStatus): this {
    if (!Object.values(PacketStatus).includes(status)) {
      throw new Error(`unknown packet status: ${String(status)}`);
    }
    this.statusValue = status;
    return this;
  }

  build(): PacketDefinition {
    if (!this.name) throw new Error('packet.withName is required');
    if (!this.handler) throw new Error(`packet "${this.name}" is missing packet.handle`);
    const definition: PacketDefinition = {
      name: this.name,
      types: this.types.length > 0 ? this.types : [P2P],
      status: this.statusValue,
      handler: this.handler,
    };
    if (this.permission) definition.permission = this.permission;
    return definition;
  }
}

/**
 * Hosts all functionally declared packets. One instance is created per server
 * process; `plugins/index.ts` registers every plugin into it at boot.
 */
export class PluginHost implements App {
  private readonly packets = new Map<string, PacketDefinition>();

  constructor(readonly ctx: AppContext) {}

  applyPacket(configure: (packet: PacketBuilder) => void): PacketDefinition {
    const builder = new Builder();
    configure(builder);
    const definition = builder.build();
    if (this.packets.has(definition.name)) {
      throw new Error(`duplicate packet name: ${definition.name}`);
    }
    this.packets.set(definition.name, definition);
    return definition;
  }

  get(name: string): PacketDefinition | undefined {
    return this.packets.get(name);
  }

  list(): PacketDefinition[] {
    return [...this.packets.values()];
  }

  get size(): number {
    return this.packets.size;
  }
}

export function createPluginHost(ctx: AppContext): PluginHost {
  return new PluginHost(ctx);
}
