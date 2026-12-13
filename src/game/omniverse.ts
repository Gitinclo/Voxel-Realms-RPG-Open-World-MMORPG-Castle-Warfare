/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { NPC } from '../types/game';
import { PRIMARY_ADMIN_EMAIL, isPrimaryAdminAccount } from './adminModeration';
import {
  type OmniverseRealmSpec,
  type OmniverseSpeciesNpcEntry,
  type OmniverseSuperAdminDirective,
  type OmniverseTierNumber,
} from './omniverseTypes';
import { TOP_100_OMNIVERSE_SPECIES_NPCS } from './omniverseCatalogData';

export * from './omniverseTypes';
export { TOP_100_OMNIVERSE_SPECIES_NPCS } from './omniverseCatalogData';
export * from './omniverseCosmologyTree';

/**
 * Resolves any Omniverse across the Infinite Omniverse Continuum (1 to ∞).
 * - Indices 1..100 return the canonical Top 100 Fictional Species Omniverse.
 * - Any index > 100 deterministically synthesizes a sovereign transfinite Omniverse
 *   linked to one of the 100 bloodlines + 10 playable lineages under Super Admin control.
 */
export function resolveInfiniteOmniverseByIndex(indexInput: number | bigint): {
  omniverse: OmniverseRealmSpec;
  linkedSpecies: OmniverseSpeciesNpcEntry;
  isProceduralTransfiniteExtension: boolean;
} {
  const rawIndex = typeof indexInput === 'bigint' ? indexInput : BigInt(Math.floor(indexInput));
  const clampedPositive = rawIndex < 1n ? 1n : rawIndex;

  if (clampedPositive <= 100n) {
    const idx = Number(clampedPositive);
    const entry = TOP_100_OMNIVERSE_SPECIES_NPCS[idx - 1];
    return {
      omniverse: entry.omniverse,
      linkedSpecies: entry,
      isProceduralTransfiniteExtension: false,
    };
  }

  // Deterministic wrapping across the 100 archetypes for infinite sectors (101 .. ∞)
  const archetypeIndex = Number((clampedPositive - 1n) % 100n);
  const baseSpecies = TOP_100_OMNIVERSE_SPECIES_NPCS[archetypeIndex];
  const harmonicCycle = clampedPositive / 100n;
  const indexStr = clampedPositive.toString();

  const scaledTribute = baseSpecies.omniverse.hourlyDiamondTribute * (1n + (harmonicCycle % 50n));

  const proceduralOmniverse: OmniverseRealmSpec = {
    omniverseId: `OMNI-∞-${indexStr}`,
    omniverseIndex: Number(clampedPositive > 9_000_000_000n ? 9_000_000_000n : clampedPositive),
    omniverseName: `Ω-${indexStr} · Transfinite ${baseSpecies.speciesName} Continuum #${harmonicCycle.toString()}`,
    infiniteCoordinate: `ℵ_∞::CYCLE-${harmonicCycle.toString()}::ARCHETYPE-${String(baseSpecies.rank).padStart(3, '0')}::∞`,
    dimensionalCardinality: `${baseSpecies.omniverse.dimensionalCardinality} (Harmonic Fold ×${harmonicCycle.toString()})`,
    universeCountLabel: '∞^∞ Transfinite Nested Multiverses',
    sovereignCosmicLaw: `Infinite Sovereign Omniverse Sector #${indexStr} of ${baseSpecies.speciesName} — Bound to Super Admin ${PRIMARY_ADMIN_EMAIL}`,
    hourlyDiamondTribute: scaledTribute,
    hourlyGrainTribute: scaledTribute * 25n,
    hourlyWoodTribute: scaledTribute * 20n,
  };

  return {
    omniverse: proceduralOmniverse,
    linkedSpecies: baseSpecies,
    isProceduralTransfiniteExtension: true,
  };
}

/**
 * Converts an Omniverse Background NPC Entry into a live 3D Overworld `NPC`
 * positioned in a protective orbital ring around Solara Citadel.
 */
export function projectOmniverseNpcToWorldNPC(
  entry: OmniverseSpeciesNpcEntry,
  slotIndex: number = entry.rank - 1
): NPC {
  const angleRad = ((slotIndex * 37) % 360) * (Math.PI / 180);
  const radius = 14 + (slotIndex % 5) * 3;
  const x = Math.round(Math.cos(angleRad) * radius);
  const z = Math.round(Math.sin(angleRad) * radius);

  const directiveToNpcDirective: Record<
    OmniverseSuperAdminDirective,
    NonNullable<NPC['directive']>
  > = {
    observe_omniverse: 'autonomous',
    channel_tribute: 'gather_resources',
    patrol_citadel: 'patrol_citadel',
    enforce_admin_decree: 'patrol_citadel',
    guard_dimensional_gate: 'patrol_citadel',
    hunt_realm_threats: 'hunt_monsters',
  };

  return {
    id: entry.npcId,
    name: `${entry.icon} ${entry.envoyName}`,
    title: `${entry.omniverse.omniverseId} · ${entry.speciesName} (${entry.originCanon})`,
    level: entry.npcLevel,
    role: entry.overworldRole,
    x,
    z,
    homeX: x,
    homeZ: z,
    dialogue: [
      `Greetings from ${entry.omniverse.omniverseName} (${entry.omniverse.infiniteCoordinate}).`,
      `${entry.loreSummary}`,
      `As Background Envoy of the ${entry.speciesName}, my Sovereign Omniverse and actions are under the absolute command of Super Admin ${PRIMARY_ADMIN_EMAIL}.`,
    ],
    aiState:
      entry.superAdminDirective === 'hunt_realm_threats'
        ? 'intercepting_monster'
        : entry.superAdminDirective === 'channel_tribute'
          ? 'gathering_resource'
          : 'patrolling_citadel',
    directive: directiveToNpcDirective[entry.superAdminDirective],
    statusActionText: `[Super Admin: ${PRIMARY_ADMIN_EMAIL}] Directive: ${entry.superAdminDirective.replace(/_/g, ' ').toUpperCase()} (${entry.omniverse.omniverseId})`,
    gatheredStash: {
      diamond: entry.omniverse.hourlyDiamondTribute / 10n,
      grain: entry.omniverse.hourlyGrainTribute / 10n,
      wood: entry.omniverse.hourlyWoodTribute / 10n,
    },
    combatPower: entry.combatPower,
    specialtyBuffDesc: `${entry.omniverse.omniverseName} · +${entry.omniverse.hourlyDiamondTribute.toLocaleString()} 💎/hr Tribute under ${PRIMARY_ADMIN_EMAIL}`,
  };
}

export interface OmniverseAdminCommandResult {
  allowed: boolean;
  reason: string;
  updatedRoster: OmniverseSpeciesNpcEntry[];
  tributeDiamondsGranted: bigint;
  tributeWoodGranted: bigint;
  tributeGrainGranted: bigint;
}

/**
 * Enforces that ONLY Super Admin `creatergame31@gmail.com` can control the 100
 * Omniversal Background NPCs, change their directives, project/recall them in the
 * 3D overworld, or harvest their Sovereign Omniverse tributes.
 */
export function executeOmniverseSuperAdminCommand(params: {
  actorEmail: string;
  roster: OmniverseSpeciesNpcEntry[];
  command:
    | {
        type: 'set_directive';
        targetRank?: number;
        targetTier?: OmniverseTierNumber;
        directive: OmniverseSuperAdminDirective;
      }
    | {
        type: 'toggle_overworld_projection';
        targetRank: number;
        deploy?: boolean;
      }
    | {
        type: 'project_tier_to_overworld';
        targetTier: OmniverseTierNumber;
        deploy: boolean;
      }
    | {
        type: 'harvest_all_omniverse_tribute';
      };
}): OmniverseAdminCommandResult {
  const { actorEmail, roster, command } = params;

  if (!isPrimaryAdminAccount(actorEmail)) {
    return {
      allowed: false,
      reason: `Access Denied: All 100 Omniversal Species Background NPCs and their Sovereign Omniverses are exclusively controlled by Super Admin ${PRIMARY_ADMIN_EMAIL}.`,
      updatedRoster: roster,
      tributeDiamondsGranted: 0n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  if (command.type === 'set_directive') {
    const updatedRoster = roster.map((entry) => {
      const matchesRank = command.targetRank !== undefined && entry.rank === command.targetRank;
      const matchesTier = command.targetTier !== undefined && entry.tier === command.targetTier;
      const matchesAll = command.targetRank === undefined && command.targetTier === undefined;
      if (matchesRank || matchesTier || matchesAll) {
        return {
          ...entry,
          superAdminDirective: command.directive,
        };
      }
      return entry;
    });

    const scopeLabel =
      command.targetRank !== undefined
        ? `Omniverse #${command.targetRank}`
        : command.targetTier !== undefined
          ? `Tier ${command.targetTier}`
          : 'All 100 Omniverses';

    return {
      allowed: true,
      reason: `Super Admin (${PRIMARY_ADMIN_EMAIL}) updated directive for ${scopeLabel} to [${command.directive.toUpperCase()}].`,
      updatedRoster,
      tributeDiamondsGranted: 0n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  if (command.type === 'toggle_overworld_projection') {
    let targetName = `Rank #${command.targetRank}`;
    let finalState = false;
    const updatedRoster = roster.map((entry) => {
      if (entry.rank === command.targetRank) {
        targetName = `${entry.envoyName} (${entry.speciesName})`;
        finalState = command.deploy !== undefined ? command.deploy : !entry.deployedInOverworld;
        return {
          ...entry,
          deployedInOverworld: finalState,
        };
      }
      return entry;
    });

    return {
      allowed: true,
      reason: `Super Admin (${PRIMARY_ADMIN_EMAIL}) ${finalState ? 'projected' : 'recalled'} ${targetName} ${finalState ? 'into the 3D Citadel Overworld' : 'back to their Sovereign Omniverse'}.`,
      updatedRoster,
      tributeDiamondsGranted: 0n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  if (command.type === 'project_tier_to_overworld') {
    const updatedRoster = roster.map((entry) =>
      entry.tier === command.targetTier ? { ...entry, deployedInOverworld: command.deploy } : entry
    );
    return {
      allowed: true,
      reason: `Super Admin (${PRIMARY_ADMIN_EMAIL}) ${command.deploy ? 'projected all' : 'recalled all'} Tier ${command.targetTier} Omniverse Envoys ${command.deploy ? 'into the 3D Overworld' : 'to their Omniverses'}.`,
      updatedRoster,
      tributeDiamondsGranted: 0n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  // harvest_all_omniverse_tribute
  let totalDiamonds = 0n;
  let totalWood = 0n;
  let totalGrain = 0n;
  for (const entry of roster) {
    totalDiamonds += entry.omniverse.hourlyDiamondTribute;
    totalWood += entry.omniverse.hourlyWoodTribute;
    totalGrain += entry.omniverse.hourlyGrainTribute;
  }

  return {
    allowed: true,
    reason: `Super Admin (${PRIMARY_ADMIN_EMAIL}) harvested cosmic tribute across all 100 Sovereign Omniverses!`,
    updatedRoster: roster,
    tributeDiamondsGranted: totalDiamonds,
    tributeWoodGranted: totalWood,
    tributeGrainGranted: totalGrain,
  };
}
