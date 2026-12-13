/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sect Hierarchy, Pavilion Vault Economy & Dual Cultivation Bond Engine
 * Covers:
 * - 6-tier Sect Rank ladder (Outer Disciple -> Sect Patriarch)
 * - Sect Contribution Missions & Shared Pavilion Vault (Spirit Stones & Crafting Materials)
 * - Dual Cultivation & Dao Companion Bond resonance (Qi, Soul & Mind co-cultivation)
 */

export type SectRankId =
  | 'outer_disciple'
  | 'inner_disciple'
  | 'core_disciple'
  | 'elder'
  | 'grand_elder'
  | 'sect_patriarch';

export interface SectRankSpec {
  id: SectRankId;
  order: number;
  title: string;
  chineseTitle: string;
  requiredContribution: number;
  requiredRealmIndex: number;
  qiBonusPct: number;
  vaultClaimAllowance: number;
  dualBondMaxLevel: number;
  privilegeSummary: string;
}

export interface SectVaultInventory {
  spiritStones: number;
  spiritHerbs: number;
  beastCores: number;
  astralOres: number;
}

export interface SectContributionMission {
  id: string;
  title: string;
  chineseTitle: string;
  description: string;
  contributionReward: number;
  spiritStoneReward: number;
  claimedCount: number;
}

export interface DualCultivationCompanionSpec {
  id: string;
  name: string;
  chineseName: string;
  title: string;
  rootElement: string;
  harmonySpecialty: string;
  baseQiBonusPct: number;
  soulMindBonusPct: number;
}

export interface DualCultivationBondState {
  companionId: string | null;
  companionName: string;
  bondLevel: number; // 1..10
  bondAffinityXp: number;
  sessionsCompleted: number;
  lastSessionIso: string | null;
  activeResonanceActive: boolean;
}

export interface SectHierarchyState {
  sectName: string;
  rankId: SectRankId;
  contributionPoints: number;
  vault: SectVaultInventory;
  missions: SectContributionMission[];
  dualBond: DualCultivationBondState;
}

export const SECT_RANK_LADDER: readonly SectRankSpec[] = [
  {
    id: 'outer_disciple',
    order: 0,
    title: 'Outer Disciple',
    chineseTitle: '外门弟子',
    requiredContribution: 0,
    requiredRealmIndex: 0,
    qiBonusPct: 5,
    vaultClaimAllowance: 1,
    dualBondMaxLevel: 3,
    privilegeSummary: 'Access to Outer Courtyard Spirit Veins and basic Sect missions.',
  },
  {
    id: 'inner_disciple',
    order: 1,
    title: 'Inner Disciple',
    chineseTitle: '内门弟子',
    requiredContribution: 250,
    requiredRealmIndex: 2,
    qiBonusPct: 12,
    vaultClaimAllowance: 2,
    dualBondMaxLevel: 5,
    privilegeSummary: 'Unlocks Inner Peak Alchemy Pavilion access and Dual Cultivation chamber.',
  },
  {
    id: 'core_disciple',
    order: 2,
    title: 'Core Disciple',
    chineseTitle: '核心弟子',
    requiredContribution: 700,
    requiredRealmIndex: 5,
    qiBonusPct: 22,
    vaultClaimAllowance: 4,
    dualBondMaxLevel: 7,
    privilegeSummary:
      'Grants Core Dao Hall priority, higher Vault stipend, and Secret Realm tokens.',
  },
  {
    id: 'elder',
    order: 3,
    title: 'Pavilion Elder',
    chineseTitle: '内阁长老',
    requiredContribution: 1_800,
    requiredRealmIndex: 9,
    qiBonusPct: 35,
    vaultClaimAllowance: 6,
    dualBondMaxLevel: 8,
    privilegeSummary: 'Commands Sect diplomacy pacts and receives Elder Spirit Vein dividends.',
  },
  {
    id: 'grand_elder',
    order: 4,
    title: 'Supreme Grand Elder',
    chineseTitle: '太上长老',
    requiredContribution: 4_200,
    requiredRealmIndex: 14,
    qiBonusPct: 52,
    vaultClaimAllowance: 9,
    dualBondMaxLevel: 9,
    privilegeSummary: 'Oversees Ancestral Array barriers and Immortal Ascension preparations.',
  },
  {
    id: 'sect_patriarch',
    order: 5,
    title: 'Sect Patriarch',
    chineseTitle: '宗门老祖',
    requiredContribution: 9_000,
    requiredRealmIndex: 20,
    qiBonusPct: 75,
    vaultClaimAllowance: 14,
    dualBondMaxLevel: 10,
    privilegeSummary:
      'Supreme Sect authority with full Vault treasury stewardship and Dao decrees.',
  },
];

export const DAO_COMPANION_CANDIDATES: readonly DualCultivationCompanionSpec[] = [
  {
    id: 'companion_su_qingxue',
    name: 'Su Qingxue',
    chineseName: '苏清雪',
    title: 'Glacial Lotus Sword Fairy',
    rootElement: 'Ice & Sword',
    harmonySpecialty: 'Calms Mind Demons & sharpens Soul-Weapon resonance',
    baseQiBonusPct: 18,
    soulMindBonusPct: 22,
  },
  {
    id: 'companion_lin_yanhuo',
    name: 'Lin Yanhuo',
    chineseName: '林炎火',
    title: 'Vermilion Cauldron Alchemist',
    rootElement: 'Fire & Alchemy',
    harmonySpecialty: 'Elevates Yin-Yang Qi density & Alchemy purity',
    baseQiBonusPct: 24,
    soulMindBonusPct: 14,
  },
  {
    id: 'companion_ye_xingchen',
    name: 'Ye Xingchen',
    chineseName: '叶星辰',
    title: 'Astral Array Strategist',
    rootElement: 'Void & Array',
    harmonySpecialty: 'Stabilizes Meridian circulation & Pocket Realm suppression',
    baseQiBonusPct: 20,
    soulMindBonusPct: 20,
  },
];

export function getSectRankSpec(rankId: SectRankId): SectRankSpec {
  return SECT_RANK_LADDER.find((r) => r.id === rankId) ?? SECT_RANK_LADDER[0];
}

export function getNextSectRankSpec(rankId: SectRankId): SectRankSpec | null {
  const current = getSectRankSpec(rankId);
  return SECT_RANK_LADDER[current.order + 1] ?? null;
}

export function createInitialSectHierarchyState(
  sectName = 'Celestial Jade Sect'
): SectHierarchyState {
  return {
    sectName,
    rankId: 'outer_disciple',
    contributionPoints: 180,
    vault: {
      spiritStones: 4_500,
      spiritHerbs: 28,
      beastCores: 16,
      astralOres: 22,
    },
    missions: [
      {
        id: 'mission_herb_patrol',
        title: 'Spirit Vein Herb Patrol',
        chineseTitle: '灵脉采药巡视',
        description: 'Deliver gathered outer-wild herbs to the Sect Alchemy Pavilion.',
        contributionReward: 120,
        spiritStoneReward: 300,
        claimedCount: 0,
      },
      {
        id: 'mission_border_ward',
        title: 'Reinforce Mountain Gate Array',
        chineseTitle: '加固护山大阵',
        description: 'Channel Qi into the sect protective barrier against demonic beasts.',
        contributionReward: 220,
        spiritStoneReward: 550,
        claimedCount: 0,
      },
      {
        id: 'mission_secret_relic',
        title: 'Escort Secret Realm Caravan',
        chineseTitle: '护送秘境商队',
        description: 'Guard disciple treasure convoys returning from Realm-Suppressed ruins.',
        contributionReward: 380,
        spiritStoneReward: 950,
        claimedCount: 0,
      },
    ],
    dualBond: {
      companionId: 'companion_su_qingxue',
      companionName: 'Su Qingxue',
      bondLevel: 1,
      bondAffinityXp: 0,
      sessionsCompleted: 0,
      lastSessionIso: null,
      activeResonanceActive: false,
    },
  };
}

export function donateToSectVault(
  state: SectHierarchyState,
  spiritStoneAmount: number
): {
  success: boolean;
  contributionEarned: number;
  updatedState: SectHierarchyState;
  message: string;
} {
  const safeAmount = Math.max(0, Math.min(100_000, Math.floor(spiritStoneAmount)));
  if (safeAmount < 50) {
    return {
      success: false,
      contributionEarned: 0,
      updatedState: state,
      message: 'Minimum Sect Vault donation is 50 Spirit Stones.',
    };
  }

  const contributionEarned = Math.max(10, Math.floor(safeAmount / 4));
  return {
    success: true,
    contributionEarned,
    updatedState: {
      ...state,
      contributionPoints: state.contributionPoints + contributionEarned,
      vault: {
        ...state.vault,
        spiritStones: state.vault.spiritStones + safeAmount,
      },
    },
    message: `Donated ${safeAmount.toLocaleString()} Spirit Stones to Sect Vault! Earned +${contributionEarned} Contribution.`,
  };
}

export function claimSectVaultMaterials(state: SectHierarchyState): {
  success: boolean;
  contributionCost: number;
  claimedMaterials: { spiritHerbs: number; beastCores: number; astralOres: number };
  updatedState: SectHierarchyState;
  message: string;
} {
  const rank = getSectRankSpec(state.rankId);
  const contributionCost = 80;
  if (state.contributionPoints < contributionCost) {
    return {
      success: false,
      contributionCost,
      claimedMaterials: { spiritHerbs: 0, beastCores: 0, astralOres: 0 },
      updatedState: state,
      message: `Need ${contributionCost} Sect Contribution to requisition Pavilion supplies.`,
    };
  }

  const herbs = Math.min(state.vault.spiritHerbs, 2 + rank.vaultClaimAllowance);
  const cores = Math.min(state.vault.beastCores, 1 + Math.ceil(rank.vaultClaimAllowance / 2));
  const ores = Math.min(state.vault.astralOres, 2 + rank.vaultClaimAllowance);

  if (herbs + cores + ores === 0) {
    return {
      success: false,
      contributionCost,
      claimedMaterials: { spiritHerbs: 0, beastCores: 0, astralOres: 0 },
      updatedState: state,
      message: 'Sect Vault materials are currently depleted. Complete Sect missions to restock.',
    };
  }

  return {
    success: true,
    contributionCost,
    claimedMaterials: { spiritHerbs: herbs, beastCores: cores, astralOres: ores },
    updatedState: {
      ...state,
      contributionPoints: state.contributionPoints - contributionCost,
      vault: {
        ...state.vault,
        spiritHerbs: state.vault.spiritHerbs - herbs,
        beastCores: state.vault.beastCores - cores,
        astralOres: state.vault.astralOres - ores,
      },
    },
    message: `Requisitioned +${herbs} Spirit Herbs, +${cores} Beast Cores, +${ores} Astral Ores from Sect Pavilion Vault.`,
  };
}

export function completeSectMission(
  state: SectHierarchyState,
  missionId: string
): {
  success: boolean;
  contributionGained: number;
  spiritStonesGained: number;
  updatedState: SectHierarchyState;
  message: string;
} {
  const mission = state.missions.find((m) => m.id === missionId);
  if (!mission) {
    return {
      success: false,
      contributionGained: 0,
      spiritStonesGained: 0,
      updatedState: state,
      message: 'Sect mission not found.',
    };
  }

  const updatedMissions = state.missions.map((m) =>
    m.id === missionId ? { ...m, claimedCount: m.claimedCount + 1 } : m
  );

  return {
    success: true,
    contributionGained: mission.contributionReward,
    spiritStonesGained: mission.spiritStoneReward,
    updatedState: {
      ...state,
      contributionPoints: state.contributionPoints + mission.contributionReward,
      vault: {
        ...state.vault,
        spiritHerbs: state.vault.spiritHerbs + 3,
        beastCores: state.vault.beastCores + 2,
        astralOres: state.vault.astralOres + 3,
      },
      missions: updatedMissions,
    },
    message: `Completed "${mission.title}"! +${mission.contributionReward} Contribution, +${mission.spiritStoneReward} Spirit Stones, and restocked Sect Vault.`,
  };
}

export function attemptSectRankPromotion(
  state: SectHierarchyState,
  playerHighestRealmIndex: number
): {
  success: boolean;
  newRank: SectRankSpec;
  updatedState: SectHierarchyState;
  message: string;
} {
  const current = getSectRankSpec(state.rankId);
  const next = getNextSectRankSpec(state.rankId);
  if (!next) {
    return {
      success: false,
      newRank: current,
      updatedState: state,
      message: 'You already stand at the summit as Sect Patriarch.',
    };
  }

  if (state.contributionPoints < next.requiredContribution) {
    return {
      success: false,
      newRank: current,
      updatedState: state,
      message: `Need ${next.requiredContribution.toLocaleString()} Contribution (have ${state.contributionPoints.toLocaleString()}) to ascend to ${next.title}.`,
    };
  }

  if (playerHighestRealmIndex < next.requiredRealmIndex) {
    return {
      success: false,
      newRank: current,
      updatedState: state,
      message: `Need Cultivation Realm index ${next.requiredRealmIndex + 1}+ to hold the seat of ${next.title}.`,
    };
  }

  return {
    success: true,
    newRank: next,
    updatedState: {
      ...state,
      rankId: next.id,
      contributionPoints: state.contributionPoints - Math.floor(next.requiredContribution * 0.4),
    },
    message: `Promoted to ${next.title} (${next.chineseTitle})! Passive Sect Qi Aura increased to +${next.qiBonusPct}%.`,
  };
}

export function selectDualCultivationCompanion(
  state: SectHierarchyState,
  companionId: string
): SectHierarchyState {
  const spec = DAO_COMPANION_CANDIDATES.find((c) => c.id === companionId);
  if (!spec) return state;
  return {
    ...state,
    dualBond: {
      ...state.dualBond,
      companionId: spec.id,
      companionName: spec.name,
      activeResonanceActive: true,
    },
  };
}

export function executeDualCultivationSession(
  state: SectHierarchyState,
  nowIso = new Date().toISOString()
): {
  success: boolean;
  qiHarmonyGainPct: number;
  soulMindHarmonyGainPct: number;
  leveledUp: boolean;
  updatedState: SectHierarchyState;
  message: string;
} {
  const rank = getSectRankSpec(state.rankId);
  const companion =
    DAO_COMPANION_CANDIDATES.find((c) => c.id === state.dualBond.companionId) ??
    DAO_COMPANION_CANDIDATES[0];

  const nextXp = state.dualBond.bondAffinityXp + 45;
  const xpThreshold = state.dualBond.bondLevel * 100;
  const canLevel = state.dualBond.bondLevel < rank.dualBondMaxLevel && nextXp >= xpThreshold;
  const nextLevel = canLevel ? state.dualBond.bondLevel + 1 : state.dualBond.bondLevel;
  const remainderXp = canLevel ? nextXp - xpThreshold : nextXp;

  const qiHarmonyGainPct = companion.baseQiBonusPct + nextLevel * 4;
  const soulMindHarmonyGainPct = companion.soulMindBonusPct + nextLevel * 3;

  return {
    success: true,
    qiHarmonyGainPct,
    soulMindHarmonyGainPct,
    leveledUp: canLevel,
    updatedState: {
      ...state,
      contributionPoints: state.contributionPoints + 25,
      dualBond: {
        companionId: companion.id,
        companionName: companion.name,
        bondLevel: nextLevel,
        bondAffinityXp: remainderXp,
        sessionsCompleted: state.dualBond.sessionsCompleted + 1,
        lastSessionIso: nowIso,
        activeResonanceActive: true,
      },
    },
    message: canLevel
      ? `Dual Cultivation Breakthrough with ${companion.name}! Bond ascended to Lv.${nextLevel} (+${qiHarmonyGainPct}% Qi, +${soulMindHarmonyGainPct}% Soul/Mind resonance).`
      : `Completed Dual Cultivation session with ${companion.name} (+${qiHarmonyGainPct}% Qi harmony, +25 Sect Contribution).`,
  };
}

export function calculateSectAndBondBonuses(state?: SectHierarchyState): {
  sectQiBonusPct: number;
  dualBondQiBonusPct: number;
  dualBondBreakthroughBonusPct: number;
  totalQiBonusPct: number;
} {
  if (!state) {
    return {
      sectQiBonusPct: 0,
      dualBondQiBonusPct: 0,
      dualBondBreakthroughBonusPct: 0,
      totalQiBonusPct: 0,
    };
  }
  const rank = getSectRankSpec(state.rankId);
  const companion = DAO_COMPANION_CANDIDATES.find((c) => c.id === state.dualBond.companionId);
  const bondActive = Boolean(companion && state.dualBond.activeResonanceActive);
  const dualBondQiBonusPct = bondActive
    ? (companion?.baseQiBonusPct ?? 0) + state.dualBond.bondLevel * 3
    : 0;
  const dualBondBreakthroughBonusPct = bondActive ? Math.min(16, 4 + state.dualBond.bondLevel) : 0;

  return {
    sectQiBonusPct: rank.qiBonusPct,
    dualBondQiBonusPct,
    dualBondBreakthroughBonusPct,
    totalQiBonusPct: rank.qiBonusPct + dualBondQiBonusPct,
  };
}
