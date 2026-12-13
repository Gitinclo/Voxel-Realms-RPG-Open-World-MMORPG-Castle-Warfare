/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure Deterministic State Machines for the 4 Playable Breakthrough Mini-Trials:
 * 1. Meridian Circulation Routing Puzzle ('meridian_puzzle')
 * 2. Alchemical Feng Shui Alignment ('alchemical_feng_shui')
 * 3. Heart-Demon Wave Defense ('tribulation_heart_demon')
 * 4. Dao Debate & Pilgrimage ('dao_debate_pilgrimage')
 */

import type { BreakthroughTrialOutcome, BreakthroughTrialType } from '../types/cultivation';

export type DirectionBit = 1 | 2 | 4 | 8; // N=1, E=2, S=4, W=8

export interface MeridianTile {
  index: number;
  kind: 'straight' | 'corner' | 'tee' | 'cross';
  rotation: 0 | 90 | 180 | 270;
  isSource: boolean;
  isCrown: boolean;
}

export interface MeridianPuzzleState {
  size: 4;
  tiles: MeridianTile[];
  movesUsed: number;
  moveBudget: number;
  connectedIndices: number[];
  solved: boolean;
}

export interface FengShuiTrialState {
  targetYin: number;
  targetYang: number;
  targetElemental: number;
  yin: number;
  yang: number;
  elemental: number;
  tolerance: number;
  pulsesLocked: number;
  requiredPulses: number;
  attemptsUsed: number;
  maxAttempts: number;
  completed: boolean;
}

export type HeartDemonLane = 'left' | 'center' | 'right';

export interface HeartDemonEntity {
  id: string;
  name: string;
  chineseName: string;
  lane: HeartDemonLane;
  distanceSteps: number; // 3 -> 2 -> 1 -> 0 (impact)
  banished: boolean;
}

export interface HeartDemonTrialState {
  demons: HeartDemonEntity[];
  daoHeartIntegrity: number; // 0..100
  banishedCount: number;
  turnsElapsed: number;
  completed: boolean;
}

export type DebateDoctrine = 'force' | 'emptiness' | 'harmony' | 'karma';

export interface DebateRoundSpec {
  round: number;
  rivalStatement: string;
  rivalDoctrine: DebateDoctrine;
  counterDoctrine: DebateDoctrine;
  hint: string;
}

export interface DaoDebateTrialState {
  rounds: DebateRoundSpec[];
  currentRoundIndex: number; // 0..2
  wins: number;
  history: Array<{
    round: number;
    chosen: DebateDoctrine;
    rival: DebateDoctrine;
    outcome: 'win' | 'draw' | 'loss';
  }>;
  completed: boolean;
}

function seededNext(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Base open edges at rotation 0: N=1, E=2, S=4, W=8
const BASE_MASK: Record<MeridianTile['kind'], number> = {
  straight: 1 | 4, // N-S
  corner: 1 | 2, // N-E
  tee: 1 | 2 | 4, // N-E-S
  cross: 1 | 2 | 4 | 8, // N-E-S-W
};

export function getTileConnectionsMask(tile: MeridianTile): number {
  const steps = (tile.rotation / 90) % 4;
  let mask = BASE_MASK[tile.kind];
  for (let i = 0; i < steps; i += 1) {
    let next = 0;
    if (mask & 1) next |= 2; // N -> E
    if (mask & 2) next |= 4; // E -> S
    if (mask & 4) next |= 8; // S -> W
    if (mask & 8) next |= 1; // W -> N
    mask = next;
  }
  return mask;
}

export function evaluateMeridianConnectivity(tiles: readonly MeridianTile[]): {
  connectedIndices: number[];
  solved: boolean;
} {
  const visited = new Set<number>([0]);
  const queue: number[] = [0];

  while (queue.length > 0) {
    const idx = queue.shift() as number;
    const row = Math.floor(idx / 4);
    const col = idx % 4;
    const mask = getTileConnectionsMask(tiles[idx]);

    const neighbors: Array<{ nr: number; nc: number; outBit: number; inBit: number }> = [
      { nr: row - 1, nc: col, outBit: 1, inBit: 4 },
      { nr: row, nc: col + 1, outBit: 2, inBit: 8 },
      { nr: row + 1, nc: col, outBit: 4, inBit: 1 },
      { nr: row, nc: col - 1, outBit: 8, inBit: 2 },
    ];

    for (const n of neighbors) {
      if (n.nr < 0 || n.nr >= 4 || n.nc < 0 || n.nc >= 4) continue;
      if ((mask & n.outBit) === 0) continue;
      const nIdx = n.nr * 4 + n.nc;
      if (visited.has(nIdx)) continue;
      const nMask = getTileConnectionsMask(tiles[nIdx]);
      if ((nMask & n.inBit) !== 0) {
        visited.add(nIdx);
        queue.push(nIdx);
      }
    }
  }

  return {
    connectedIndices: Array.from(visited),
    solved: visited.has(15),
  };
}

/**
 * Generates a guaranteed-solvable 4x4 meridian conduit board from Dantian (0) to Crown (15).
 */
export function createMeridianPuzzle(realmIndex: number, layer: number): MeridianPuzzleState {
  const rng = seededNext(realmIndex * 97 + layer * 31 + 17);

  // Build deterministic monotone path from (0,0) -> (3,3) (6 steps: 3 East, 3 South)
  const steps: Array<'E' | 'S'> = ['E', 'E', 'E', 'S', 'S', 'S'];
  for (let i = steps.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = steps[i];
    steps[i] = steps[j];
    steps[j] = tmp;
  }

  const pathCoords: Array<[number, number]> = [[0, 0]];
  let r = 0;
  let c = 0;
  for (const dir of steps) {
    if (dir === 'E') c += 1;
    else r += 1;
    pathCoords.push([r, c]);
  }

  const requiredMask = new Map<number, number>();
  for (let i = 0; i < pathCoords.length; i += 1) {
    const [cr, cc] = pathCoords[i];
    const idx = cr * 4 + cc;
    let mask = 0;
    if (i > 0) {
      const [pr, pc] = pathCoords[i - 1];
      if (pr < cr) mask |= 1;
      if (pc > cc) mask |= 2;
      if (pr > cr) mask |= 4;
      if (pc < cc) mask |= 8;
    }
    if (i < pathCoords.length - 1) {
      const [nr, nc] = pathCoords[i + 1];
      if (nr < cr) mask |= 1;
      if (nc > cc) mask |= 2;
      if (nr > cr) mask |= 4;
      if (nc < cc) mask |= 8;
    }
    requiredMask.set(idx, mask);
  }

  const tiles: MeridianTile[] = [];
  for (let idx = 0; idx < 16; idx += 1) {
    const isSource = idx === 0;
    const isCrown = idx === 15;
    const req = requiredMask.get(idx);

    let kind: MeridianTile['kind'] = 'corner';
    let solvedRotation: 0 | 90 | 180 | 270 = 0;

    if (req !== undefined) {
      if (isSource || isCrown) {
        // Source/Crown use a tee so player always has clean visual alignment
        kind = 'tee';
        const candidates: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];
        solvedRotation =
          candidates.find(
            (rot) =>
              (getTileConnectionsMask({ index: idx, kind, rotation: rot, isSource, isCrown }) &
                req) ===
              req
          ) ?? 0;
      } else if (req === (1 | 4) || req === (2 | 8)) {
        kind = 'straight';
        solvedRotation = req === (1 | 4) ? 0 : 90;
      } else {
        kind = 'corner';
        const candidates: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];
        solvedRotation =
          candidates.find(
            (rot) =>
              (getTileConnectionsMask({ index: idx, kind, rotation: rot, isSource, isCrown }) &
                req) ===
              req
          ) ?? 0;
      }
    } else {
      const decoys: MeridianTile['kind'][] = ['straight', 'corner', 'tee'];
      kind = decoys[Math.floor(rng() * decoys.length)];
      solvedRotation = ([0, 90, 180, 270] as const)[Math.floor(rng() * 4)];
    }

    // Scramble path tiles by 1..3 quarter-turns (leave source/crown rotated cleanly or 1 step off)
    let rotation: 0 | 90 | 180 | 270 = solvedRotation;
    if (req !== undefined && !isSource && !isCrown) {
      const offsetSteps = 1 + Math.floor(rng() * (kind === 'straight' ? 1 : 3));
      rotation = (((solvedRotation / 90 + offsetSteps) % 4) * 90) as 0 | 90 | 180 | 270;
    }

    tiles.push({
      index: idx,
      kind,
      rotation,
      isSource,
      isCrown,
    });
  }

  const evalResult = evaluateMeridianConnectivity(tiles);
  return {
    size: 4,
    tiles,
    movesUsed: 0,
    moveBudget: 18,
    connectedIndices: evalResult.connectedIndices,
    solved: evalResult.solved,
  };
}

export function rotateMeridianTile(
  state: MeridianPuzzleState,
  tileIndex: number
): MeridianPuzzleState {
  if (state.solved || tileIndex < 0 || tileIndex >= state.tiles.length) return state;
  const nextTiles = state.tiles.map((t, i) =>
    i === tileIndex ? { ...t, rotation: ((t.rotation + 90) % 360) as 0 | 90 | 180 | 270 } : t
  );
  const evalResult = evaluateMeridianConnectivity(nextTiles);
  return {
    ...state,
    tiles: nextTiles,
    movesUsed: state.movesUsed + 1,
    connectedIndices: evalResult.connectedIndices,
    solved: evalResult.solved,
  };
}

export function scoreMeridianPuzzle(state: MeridianPuzzleState): number {
  if (!state.solved) {
    return Math.min(40, Math.round((state.connectedIndices.length / 16) * 55));
  }
  const efficiencyBonus = Math.max(0, state.moveBudget - state.movesUsed) * 2;
  return Math.min(100, 78 + efficiencyBonus);
}

// ============================================================================
// TRIAL 2: ALCHEMICAL FENG SHUI ALIGNMENT ('alchemical_feng_shui')
// ============================================================================
export function createFengShuiTrial(realmIndex: number, layer: number): FengShuiTrialState {
  const rng = seededNext(realmIndex * 53 + layer * 19 + 41);
  return {
    targetYin: 25 + Math.floor(rng() * 51), // 25..75
    targetYang: 25 + Math.floor(rng() * 51),
    targetElemental: 25 + Math.floor(rng() * 51),
    yin: 50,
    yang: 50,
    elemental: 50,
    tolerance: 10,
    pulsesLocked: 0,
    requiredPulses: 3,
    attemptsUsed: 0,
    maxAttempts: 6,
    completed: false,
  };
}

export function computeFengShuiHarmonyPct(state: FengShuiTrialState): number {
  const errYin = Math.abs(state.yin - state.targetYin);
  const errYang = Math.abs(state.yang - state.targetYang);
  const errElem = Math.abs(state.elemental - state.targetElemental);
  const avgErr = (errYin + errYang + errElem) / 3;
  return Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.1)));
}

export function pulseFengShuiFurnace(state: FengShuiTrialState): FengShuiTrialState {
  if (state.completed) return state;
  const inBand =
    Math.abs(state.yin - state.targetYin) <= state.tolerance &&
    Math.abs(state.yang - state.targetYang) <= state.tolerance &&
    Math.abs(state.elemental - state.targetElemental) <= state.tolerance;

  const nextAttempts = state.attemptsUsed + 1;
  const nextPulses = inBand ? state.pulsesLocked + 1 : state.pulsesLocked;
  const completed = nextPulses >= state.requiredPulses || nextAttempts >= state.maxAttempts;

  // Slightly shift targets on each successful pulse so player actively re-balances furnace resonance
  const shift = inBand && !completed ? (nextPulses % 2 === 1 ? 12 : -10) : 0;
  return {
    ...state,
    targetYin: Math.max(15, Math.min(85, state.targetYin + shift)),
    targetYang: Math.max(15, Math.min(85, state.targetYang - shift)),
    targetElemental: Math.max(15, Math.min(85, state.targetElemental + Math.trunc(shift / 2))),
    pulsesLocked: nextPulses,
    attemptsUsed: nextAttempts,
    completed,
  };
}

export function scoreFengShuiTrial(state: FengShuiTrialState): number {
  const pulseScore = (state.pulsesLocked / state.requiredPulses) * 85;
  const efficiencyBonus =
    state.pulsesLocked >= state.requiredPulses
      ? Math.max(0, state.maxAttempts - state.attemptsUsed) * 5
      : Math.round(computeFengShuiHarmonyPct(state) * 0.15);
  return Math.min(100, Math.round(pulseScore + efficiencyBonus));
}

// ============================================================================
// TRIAL 3: HEART-DEMON WAVE DEFENSE ('tribulation_heart_demon')
// ============================================================================
const HEART_DEMON_ARCHETYPES: readonly [string, string][] = [
  ['Phantom of Greed', '贪念心魔'],
  ['Whisper of Doubt', '疑虑心魔'],
  ['Flame of Wrath', '嗔怒心魔'],
  ['Mirage of Pride', '傲慢心魔'],
  ['Shadow of Fear', '恐惧心魔'],
  ['Knot of Obsession', '执念心魔'],
];

const LANES: readonly HeartDemonLane[] = ['left', 'center', 'right'];

export function createHeartDemonTrial(realmIndex: number, layer: number): HeartDemonTrialState {
  const rng = seededNext(realmIndex * 71 + layer * 43 + 7);
  const demons: HeartDemonEntity[] = HEART_DEMON_ARCHETYPES.map(([name, chineseName], idx) => ({
    id: `demon_${idx}`,
    name,
    chineseName,
    lane: LANES[Math.floor(rng() * 3)],
    distanceSteps: 2 + Math.floor(idx / 2), // Staggered waves (2,2,3,3,4,4)
    banished: false,
  }));

  return {
    demons,
    daoHeartIntegrity: 100,
    banishedCount: 0,
    turnsElapsed: 0,
    completed: false,
  };
}

export function banishHeartDemonInLane(
  state: HeartDemonTrialState,
  lane: HeartDemonLane
): HeartDemonTrialState {
  if (state.completed) return state;

  // Find closest active demon in chosen lane
  let closestIdx = -1;
  let closestDist = Infinity;
  state.demons.forEach((d, idx) => {
    if (!d.banished && d.distanceSteps > 0 && d.lane === lane && d.distanceSteps < closestDist) {
      closestDist = d.distanceSteps;
      closestIdx = idx;
    }
  });

  let integrityDelta = 0;
  let banishedGain = 0;

  const updatedDemons = state.demons.map((d, idx) => {
    if (idx === closestIdx) {
      banishedGain = 1;
      return { ...d, banished: true };
    }
    if (!d.banished && d.distanceSteps > 0) {
      const nextDist = d.distanceSteps - 1;
      if (nextDist === 0) {
        integrityDelta -= 22;
      }
      return { ...d, distanceSteps: nextDist };
    }
    return d;
  });

  // Penalize slightly if player struck an empty lane
  if (closestIdx === -1) {
    integrityDelta -= 8;
  }

  const nextIntegrity = Math.max(0, state.daoHeartIntegrity + integrityDelta);
  const remainingActive = updatedDemons.filter((d) => !d.banished && d.distanceSteps > 0).length;
  const completed = nextIntegrity <= 0 || remainingActive === 0;

  return {
    demons: updatedDemons,
    daoHeartIntegrity: nextIntegrity,
    banishedCount: state.banishedCount + banishedGain,
    turnsElapsed: state.turnsElapsed + 1,
    completed,
  };
}

export function scoreHeartDemonTrial(state: HeartDemonTrialState): number {
  const banishScore = (state.banishedCount / state.demons.length) * 60;
  const integrityScore = state.daoHeartIntegrity * 0.4;
  return Math.min(100, Math.round(banishScore + integrityScore));
}

// ============================================================================
// TRIAL 4: DAO DEBATE & PILGRIMAGE ('dao_debate_pilgrimage')
// ============================================================================
// Cyclic counter ring: Force > Emptiness > Harmony > Karma > Force
const DEBATE_COUNTER_MAP: Record<DebateDoctrine, DebateDoctrine> = {
  force: 'karma', // Karma counters Force
  emptiness: 'force', // Force shatters passive Emptiness
  harmony: 'emptiness', // Emptiness transcends rigid Harmony
  karma: 'harmony', // Harmony neutralizes entangled Karma
};

const DEBATE_POOL: readonly Omit<DebateRoundSpec, 'round'>[] = [
  {
    rivalStatement: '“Only absolute Force shatters the heavens; all subtle laws bow to strength.”',
    rivalDoctrine: 'force',
    counterDoctrine: 'karma',
    hint: 'Counter raw Force with Karma (turn their own momentum and debt back upon them).',
  },
  {
    rivalStatement: '“All realms are illusory Emptiness; striving for form is mere mortal vanity.”',
    rivalDoctrine: 'emptiness',
    counterDoctrine: 'force',
    hint: 'Counter nihilistic Emptiness with Force (anchor truth through resolute action).',
  },
  {
    rivalStatement: '“Strict Harmony dictates every vein and star; deviation invites collapse.”',
    rivalDoctrine: 'harmony',
    counterDoctrine: 'emptiness',
    hint: 'Counter rigid Harmony with Emptiness (step outside fixed patterns to transcend limits).',
  },
  {
    rivalStatement: '“Every step is bound by Karma; no cultivator escapes the loom of debt.”',
    rivalDoctrine: 'karma',
    counterDoctrine: 'harmony',
    hint: 'Counter binding Karma with Harmony (reconcile cause and effect in balanced unity).',
  },
];

export function createDaoDebateTrial(realmIndex: number, layer: number): DaoDebateTrialState {
  const start = (realmIndex + layer) % DEBATE_POOL.length;
  const rounds: DebateRoundSpec[] = [0, 1, 2].map((offset) => {
    const tpl = DEBATE_POOL[(start + offset) % DEBATE_POOL.length];
    return {
      round: offset + 1,
      ...tpl,
    };
  });

  return {
    rounds,
    currentRoundIndex: 0,
    wins: 0,
    history: [],
    completed: false,
  };
}

export function submitDaoDebateChoice(
  state: DaoDebateTrialState,
  chosen: DebateDoctrine
): DaoDebateTrialState {
  if (state.completed) return state;
  const roundSpec = state.rounds[state.currentRoundIndex];
  const expectedCounter = DEBATE_COUNTER_MAP[roundSpec.rivalDoctrine];

  let outcome: 'win' | 'draw' | 'loss' = 'loss';
  if (chosen === expectedCounter) {
    outcome = 'win';
  } else if (chosen === roundSpec.rivalDoctrine) {
    outcome = 'draw';
  }

  const nextWins = state.wins + (outcome === 'win' ? 1 : 0);
  const nextRoundIdx = state.currentRoundIndex + 1;
  const completed = nextRoundIdx >= state.rounds.length;

  return {
    ...state,
    currentRoundIndex: nextRoundIdx,
    wins: nextWins,
    history: [
      ...state.history,
      {
        round: roundSpec.round,
        chosen,
        rival: roundSpec.rivalDoctrine,
        outcome,
      },
    ],
    completed,
  };
}

export function scoreDaoDebateTrial(state: DaoDebateTrialState): number {
  const draws = state.history.filter((h) => h.outcome === 'draw').length;
  return Math.min(100, Math.round(state.wins * 34 + draws * 14));
}

// ============================================================================
// UNIFIED TRIAL OUTCOME EVALUATOR
// ============================================================================
export function computeTrialOutcome(
  trialType: BreakthroughTrialType,
  rawScorePct: number
): BreakthroughTrialOutcome {
  const scorePct = Math.max(0, Math.min(100, Math.round(rawScorePct)));

  if (scorePct >= 90) {
    return {
      trialType,
      scorePct,
      masteryRank: 'supreme',
      bonusChancePct: 24,
      gradeSteps: 2,
      summary: `Supreme Trial Mastery (${scorePct}%) — +24% Breakthrough Odds & +2 Grade Tiers!`,
    };
  }
  if (scorePct >= 70) {
    return {
      trialType,
      scorePct,
      masteryRank: 'adept',
      bonusChancePct: 16,
      gradeSteps: 1,
      summary: `Adept Trial Mastery (${scorePct}%) — +16% Breakthrough Odds & +1 Grade Tier.`,
    };
  }
  if (scorePct >= 45) {
    return {
      trialType,
      scorePct,
      masteryRank: 'pass',
      bonusChancePct: 8,
      gradeSteps: 0,
      summary: `Trial Passed (${scorePct}%) — +8% Breakthrough Odds.`,
    };
  }
  return {
    trialType,
    scorePct,
    masteryRank: 'failed',
    bonusChancePct: 0,
    gradeSteps: 0,
    summary: `Trial Incomplete (${scorePct}%) — You may retry the trial or proceed with a standard roll.`,
  };
}
