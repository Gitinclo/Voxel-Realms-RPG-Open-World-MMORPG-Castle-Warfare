/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  type AuthoritativeCohortState,
  type AuthoritativeSiegeSectorState,
  type SiegeNetEnvelope,
  SiegeNetOpcode,
  type TerritorySectorCode,
  type TroopBranch,
  type TroopPositionCommandPacket,
  dequantizeCoordInt16,
  quantizeAngleUint16,
  quantizeCoordInt16,
} from '../game/siegeNetProtocol';

import type {
  GuildTacticalPing,
  GuildWarAllianceStanding,
  GuildWarRallyRecord,
  SpiritBeaconState,
} from '../game/guildWarSystem';
import type { SeasonalTournamentSnapshot } from '../game/dungeonArenaSystem';
import type { AuctionHouseListing } from '../game/secretRealmsAuctionSystem';
import type {
  DungeonArenaSnapshotPayload,
  ImmortalAssemblySnapshotPayload,
  SecretRealmsSnapshotPayload,
} from './apiClient';

export interface LiveGuildWarSnapshot {
  beacons: SpiritBeaconState[];
  recentRallies: GuildWarRallyRecord[];
  tacticalPings: GuildTacticalPing[];
  standings: GuildWarAllianceStanding[];
  updatedAtIso: string;
}

export interface LiveSiegeTelemetry {
  connected: boolean;
  reconnecting: boolean;
  sector: TerritorySectorCode;
  serverTick: number;
  connectedPeers: number;
  authenticatedPeers: number;
  packetsReceived: number;
  lastPacketBytes: number;
  cohorts: AuthoritativeCohortState[];
  guildWar: LiveGuildWarSnapshot | null;
  arena: DungeonArenaSnapshotPayload | null;
  tournament: SeasonalTournamentSnapshot | null;
  secretRealms: SecretRealmsSnapshotPayload | null;
  auctionListings: AuctionHouseListing[] | null;
  assembly: ImmortalAssemblySnapshotPayload | null;
  lastError: string | null;
}

type TelemetryListener = (telemetry: LiveSiegeTelemetry) => void;

export class SiegeWebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private disposed = false;
  private clientSeq = 1;
  private listeners = new Set<TelemetryListener>();
  private state: LiveSiegeTelemetry;

  constructor(initialSector: TerritorySectorCode = 'B2') {
    this.state = {
      connected: false,
      reconnecting: false,
      sector: initialSector,
      serverTick: 0,
      connectedPeers: 0,
      authenticatedPeers: 0,
      packetsReceived: 0,
      lastPacketBytes: 0,
      cohorts: [],
      guildWar: null,
      arena: null,
      tournament: null,
      secretRealms: null,
      auctionListings: null,
      assembly: null,
      lastError: null,
    };
  }

  public getSnapshot(): LiveSiegeTelemetry {
    return this.state;
  }

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<LiveSiegeTelemetry>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public connect(sector?: TerritorySectorCode): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (sector && sector !== this.state.sector) {
      this.emit({ sector });
    }
    this.disposed = false;
    this.openSocket();
  }

  private openSocket(): void {
    if (this.disposed) return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/siege?sector=${encodeURIComponent(this.state.sector)}`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.emit({ connected: true, reconnecting: false, lastError: null });
      };

      socket.onmessage = (event) => {
        const raw = typeof event.data === 'string' ? event.data : '';
        if (!raw) return;
        const packetBytes = raw.length;
        try {
          const msg = JSON.parse(raw) as SiegeNetEnvelope<Record<string, unknown>> & {
            error?: string;
          };

          if (msg.opcode === SiegeNetOpcode.S2C_FULL_SIEGE_SNAPSHOT) {
            const sectorState = msg.payload?.sectorState as
              AuthoritativeSiegeSectorState | undefined;
            if (sectorState && Array.isArray(sectorState.cohorts)) {
              this.emit({
                sector: sectorState.sector,
                serverTick: sectorState.serverTick,
                cohorts: sectorState.cohorts,
                packetsReceived: this.state.packetsReceived + 1,
                lastPacketBytes: packetBytes,
              });
            }
            return;
          }

          if (msg.opcode === SiegeNetOpcode.S2C_DELTA_SIEGE_UPDATE) {
            const deltaCohorts = (msg.payload?.cohortDeltas ?? msg.payload?.cohorts) as
              Array<Partial<AuthoritativeCohortState> & { cohortId: number }> | undefined;
            let nextCohorts = this.state.cohorts;
            if (Array.isArray(deltaCohorts) && deltaCohorts.length > 0) {
              const map = new Map(this.state.cohorts.map((c) => [c.cohortId, c]));
              for (const d of deltaCohorts) {
                const prev = map.get(d.cohortId);
                if (prev) {
                  map.set(d.cohortId, { ...prev, ...d });
                } else if (
                  typeof d.posXQuantized === 'number' &&
                  typeof d.posZQuantized === 'number'
                ) {
                  map.set(d.cohortId, {
                    cohortId: d.cohortId,
                    commanderId: String(d.commanderId ?? 'remote'),
                    commanderName: String(d.commanderName ?? 'Vanguard'),
                    allianceTag: String(d.allianceTag ?? 'SOL'),
                    faction: d.faction ?? 'DEFENDER',
                    posXQuantized: d.posXQuantized,
                    posZQuantized: d.posZQuantized,
                    targetXQuantized: d.targetXQuantized ?? d.posXQuantized,
                    targetZQuantized: d.targetZQuantized ?? d.posZQuantized,
                    velXQuantized: d.velXQuantized ?? 0,
                    velZQuantized: d.velZQuantized ?? 0,
                    facingAngleQuantized: d.facingAngleQuantized ?? 0,
                    formation: d.formation ?? 'PHALANX_ADVANCE',
                    posture: d.posture ?? 'MARCHING',
                    primaryBranch: d.primaryBranch ?? 'shieldbearer',
                    troopTier: typeof d.troopTier === 'number' ? d.troopTier : 1,
                    commanderRealmIndex: d.commanderRealmIndex ?? 1,
                    activeTroopCountWire: String(d.activeTroopCountWire ?? '1000'),
                    woundedTroopCountWire: String(d.woundedTroopCountWire ?? '0'),
                    moralePct: typeof d.moralePct === 'number' ? d.moralePct : 100,
                    lastAckClientSeq:
                      typeof d.lastAckClientSeq === 'number' ? d.lastAckClientSeq : 0,
                  });
                }
              }
              nextCohorts = [...map.values()];
            }
            this.emit({
              serverTick:
                typeof msg.serverTick === 'number' ? msg.serverTick : this.state.serverTick + 1,
              cohorts: nextCohorts,
              packetsReceived: this.state.packetsReceived + 1,
              lastPacketBytes: packetBytes,
            });
            return;
          }

          if (msg.opcode === SiegeNetOpcode.S2C_SECTOR_PRESENCE) {
            const connectedPeers =
              typeof msg.payload?.connectedPeersInSector === 'number'
                ? msg.payload.connectedPeersInSector
                : this.state.connectedPeers;
            const authenticatedPeers =
              typeof msg.payload?.authenticatedPeers === 'number'
                ? msg.payload.authenticatedPeers
                : this.state.authenticatedPeers;
            this.emit({
              connectedPeers,
              authenticatedPeers,
              packetsReceived: this.state.packetsReceived + 1,
              lastPacketBytes: packetBytes,
            });
            return;
          }

          if (msg.opcode === SiegeNetOpcode.S2C_RALLY_STATUS_SYNC) {
            const guildWar = msg.payload?.guildWar as LiveGuildWarSnapshot | undefined;
            const arena = msg.payload?.arena as DungeonArenaSnapshotPayload | undefined;
            const tournament = msg.payload?.tournament as SeasonalTournamentSnapshot | undefined;
            const secretRealms = msg.payload?.secretRealms as
              SecretRealmsSnapshotPayload | undefined;
            const listings = msg.payload?.listings as AuctionHouseListing[] | undefined;
            const assembly = msg.payload?.assembly as ImmortalAssemblySnapshotPayload | undefined;
            this.emit({
              serverTick:
                typeof msg.serverTick === 'number' ? msg.serverTick : this.state.serverTick,
              guildWar:
                guildWar && Array.isArray(guildWar.beacons) ? guildWar : this.state.guildWar,
              arena: arena && Array.isArray(arena.dungeons) ? arena : this.state.arena,
              tournament:
                tournament && Array.isArray(tournament.matchups)
                  ? tournament
                  : this.state.tournament,
              secretRealms:
                secretRealms && Array.isArray(secretRealms.realms)
                  ? secretRealms
                  : this.state.secretRealms,
              auctionListings: Array.isArray(listings) ? listings : this.state.auctionListings,
              assembly:
                assembly && Array.isArray(assembly.milestones) ? assembly : this.state.assembly,
              packetsReceived: this.state.packetsReceived + 1,
              lastPacketBytes: packetBytes,
            });
            return;
          }

          if (msg.error) {
            this.emit({ lastError: msg.error });
          }
        } catch {
          // Ignore non-JSON control frames
        }
      };

      socket.onerror = () => {
        this.emit({ lastError: 'WebSocket transport interrupted.' });
      };

      socket.onclose = () => {
        this.ws = null;
        if (this.disposed) {
          this.emit({ connected: false, reconnecting: false });
          return;
        }
        const delayMs = Math.min(15_000, 1200 * Math.pow(1.6, this.reconnectAttempts));
        this.reconnectAttempts += 1;
        this.emit({ connected: false, reconnecting: true });
        this.reconnectTimer = setTimeout(() => {
          this.openSocket();
        }, delayMs);
      };
    } catch (err) {
      this.emit({
        connected: false,
        lastError: err instanceof Error ? err.message : 'Unable to connect to /ws/siege',
      });
    }
  }

  public sendTroopMoveCommand(params: {
    commanderId: string;
    cohortId: number;
    targetX: number;
    targetZ: number;
    primaryBranch: TroopBranch;
    facingAngleRad?: number;
  }): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    const clampedX = Math.max(-95, Math.min(95, params.targetX));
    const clampedZ = Math.max(-95, Math.min(95, params.targetZ));
    const payload: TroopPositionCommandPacket = {
      commanderId: params.commanderId,
      cohortId: Math.max(0, Math.min(99, Math.trunc(params.cohortId))),
      clientSeq: this.clientSeq++,
      targetXQuantized: quantizeCoordInt16(clampedX),
      targetZQuantized: quantizeCoordInt16(clampedZ),
      facingAngleQuantized: quantizeAngleUint16(params.facingAngleRad ?? 0),
      formation: 'PHALANX_ADVANCE',
      primaryBranch: params.primaryBranch,
    };
    this.ws.send(
      JSON.stringify({
        opcode: SiegeNetOpcode.C2S_TROOP_POSITION_CMD,
        sector: this.state.sector,
        payload,
      })
    );
    return true;
  }

  public static dequantizeCohortPosition(cohort: AuthoritativeCohortState): {
    x: number;
    z: number;
  } {
    return {
      x: dequantizeCoordInt16(cohort.posXQuantized),
      z: dequantizeCoordInt16(cohort.posZQuantized),
    };
  }

  public disconnect(): void {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close(1000, 'Client disconnect');
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.emit({ connected: false, reconnecting: false });
  }
}
