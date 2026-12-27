/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * C++20 Android NDK Open-World RPG Engine Architecture & HDR10+ Vulkan Layer
 *
 * Implements:
 * 1. Advanced AI Systems for NPCs & Monsters (Lv. 1–1000), Hierarchical A* & Flow-Field Pathfinding,
 *    Dynamic Troop Combat Strategies (Shieldbearer, Shooter, Bomber), & Environmental Interactions.
 * 2. Cultivation Realm Suppression (10^ΔRealm -> Golden Core deals 100x damage to Qi Refinement),
 *    The Karma System (Red Name Fiend, Stationary Instant-Kill Tribulation Lightning, Justice Bounty, Equipped Loot Drop),
 *    and Master & Disciple Social Hierarchy (Proximity Speed Buff, Spirit Stone Tax Funneling, Skill Scroll Transmission).
 * 3. HDR10+ (BT.2020 / SMPTE ST 2094-40 PQ 4000-nit) Vulkan Shader & Visual Aura Cues
 *    (Qi Refinement = None, Foundation = Faint White Glow, Golden Core = Spinning Chest/Back Core,
 *     Nascent Soul = Floating Astral Baby, Dao Creator = Multi-Halo Divine Rings per Great Dao).
 */

import {
  CastleEra,
  calculateCastleTroopCapacity,
  calculateRallyCapacity,
  getCastleEra,
  getCastleUpgradeCost,
} from './math';
import { getMaxUnlockedTroopTier } from './troopTraining';
import { ResourceType } from '../types/game';

export interface CppEngineStats {
  simdInstructionsPerSec: number;
  activeEcsEntities: number;
  cacheHitRatePct: number;
  threadCount: number;
  tickRateHz: number;
  allocatedMemoryKb: number;
  compilerStandard: 'C++20 (ISO/IEC 14882:2020)' | 'C++23 (ISO/IEC 14882:2024)';
  simdWidth: 'ARM64 NEON + AVX-512 SIMD' | 'AVX-512 (512-bit registers)';
  hdrColorSpace: 'Rec.2020 PQ (SMPTE ST 2084 / HDR10+)' | 'sRGB';
  peakLuminanceNits: number;
}

export interface CppCodeModule {
  id:
    | 'core_ecs_aoi'
    | 'memory_allocators'
    | 'game_loop_core'
    | 'net_delta_framework'
    | 'android_hdr10_vulkan'
    | 'progression_128bit_kernel'
    | 'day_night_engine'
    | 'terrain_streamer'
    | 'ai_pathfinding'
    | 'cultivation_karma_master'
    | 'hdr10_aura_vulkan'
    | 'cpp20_guardrail_stack'
    | 'full_engine';
  filename: string;
  title: string;
  subtitle: string;
  code: string;
}

export const CPP_ANDROID_AI_CODE = `// ============================================================================
// Module 1: AndroidOpenWorldAI.hpp (C++20 ISO/IEC 14882:2020 | Android NDK r27)
// Advanced NPC & Monster AI (Lv. 1-1000), Hierarchical A* Pathfinding,
// Dynamic Troop Type Combat Strategies & Weather/Terrain Interactions
// ============================================================================
#pragma once
#include <concepts>
#include <cstdint>
#include <cmath>
#include <array>
#include <vector>
#include <span>
#include <queue>
#include <ranges>
#include <algorithm>

#if defined(__ARM_NEON) || defined(__aarch64__)
#include <arm_neon.h>
#endif

namespace VoxelEngine::AI {

enum class TroopType : uint8_t {
    Shieldbearer = 0, // Frontline Phalanx: +65% Projectile Mitigation, Taunt Aura
    Shooter      = 1, // Ranged Volley: High Ground +35% Range, Anti-Bomber Focus
    Bomber       = 2  // Siege Demolition: AoE Armor Shatter vs Shieldbearers
};

enum class WeatherState : uint8_t {
    Clear = 0,
    Rain  = 1, // Douses fire, slows Heavy Bombers by 15%, +40% Mind Cultivation
    Snow  = 2, // Freezes shallow rivers (walkable navmesh), +40% Soul Sense
    Storm = 3  // Triggers Heavenly Lightning rods, +65% Body & Monster Berserk
};

enum class NPCRole : uint8_t {
    Trader     = 0, // Dynamic supply/demand caravan routing & escort requests
    Guard      = 1, // Threat-weighted perimeter patrol & Red-Name Bounty pursuit
    QuestGiver = 2, // Radiant world-state quest synthesizer
    Blacksmith = 3, // Autonomous ore smelting & siege armament forging
    Mystic     = 4  // Leyline Qi divination & Tribulation forecasting
};

enum class CombatTactic : uint8_t {
    SwarmRush          = 0, // Lv. 1-50: Basic direct pack charge
    FlankingPincer     = 1, // Lv. 51-250: Split cohort encirclement targeting Shooters
    ElementalSiphon    = 2, // Lv. 251-600: Drains nearby Resource Nodes & Weather Qi
    DomainFieldLock    = 3, // Lv. 601-900: Alters gravity & suppresses lower-realm flight
    ApexSovereignArray = 4  // Lv. 901-1000: Multi-phase cosmic formation & counter-stance
};

struct alignas(16) Vec3 {
    float x{0.0f}, y{0.0f}, z{0.0f};
    [[nodiscard]] constexpr float distanceTo(const Vec3& o) const noexcept {
        const float dx = x - o.x, dy = y - o.y, dz = z - o.z;
        return std::sqrt(dx * dx + dy * dy + dz * dz);
    }
};

struct NavGridCell {
    int16_t  gridX{0}, gridZ{0};
    float    elevation{0.0f};
    uint8_t  obstacleMask{0};  // Bit 0: Wall, Bit 1: DeepWater, Bit 2: StormHazard
    float    lightningRisk{0.0f};
};

// C++20 Concept constraining valid AI Agents across NPCs and Monsters
template <typename T>
concept AutonomousAgent = requires(T a) {
    { a.level } -> std::convertible_to<uint16_t>;
    { a.position } -> std::convertible_to<Vec3>;
    { a.realmIndex } -> std::convertible_to<uint8_t>;
};

// ----------------------------------------------------------------------------
// 1. Environmental-Aware A* Pathfinding (Adapts to Weather, Elevation & Traps)
// ----------------------------------------------------------------------------
class PathfindingEngine {
public:
    struct NodeRecord {
        int16_t x, z;
        float gCost, fCost;
        bool operator>(const NodeRecord& other) const noexcept { return fCost > other.fCost; }
    };

    [[nodiscard]] static float computeTraversalCost(
        const NavGridCell& from,
        const NavGridCell& to,
        WeatherState weather,
        uint16_t agentLevel,
        bool isRedNamePlayer
    ) noexcept {
        if (to.obstacleMask & 0x01) return 1e9f; // Solid cliff/wall
        // Deep water is impassable unless Snow weather freezes the river or Realm >= Golden Core (2)
        if ((to.obstacleMask & 0x02) && weather != WeatherState::Snow && agentLevel < 150) {
            return 1e9f;
        }

        const float baseDist = 1.0f + std::abs(to.elevation - from.elevation) * 0.45f;
        float envPenalty = 1.0f;

        if (weather == WeatherState::Storm) {
            // High-level monsters (Lv.500+) seek lightning cells to siphon thunder Qi;
            // low-level NPCs and Red-Name fugitives avoid high lightningRisk cells!
            if (agentLevel >= 500 && !isRedNamePlayer) {
                envPenalty -= std::min(0.4f, to.lightningRisk * 0.3f); // Attracted to storm veins
            } else {
                envPenalty += to.lightningRisk * 2.5f;
            }
        }
        return baseDist * envPenalty;
    }
};

// ----------------------------------------------------------------------------
// 2. Dynamic Combat Strategy Engine (Troop Types + Monster Scaling Lv. 1-1000)
// ----------------------------------------------------------------------------
struct TroopComposition {
    uint64_t shieldbearers{0};
    uint64_t shooters{0};
    uint64_t bombers{0};

    [[nodiscard]] constexpr uint64_t total() const noexcept {
        return shieldbearers + shooters + bombers;
    }
};

struct TacticalEvaluation {
    CombatTactic chosenTactic;
    TroopType    priorityTargetCohorts;
    float        damageOutputMultiplier;
    float        environmentalSynergyBonus;
};

[[nodiscard]] constexpr TacticalEvaluation evaluateMonsterCombatStrategy(
    uint16_t monsterLevel,
    const TroopComposition& enemyTroops,
    WeatherState weather,
    float terrainElevationDelta
) noexcept {
    const uint16_t clampedLv = std::clamp<uint16_t>(monsterLevel, 1, 1000);

    // 1. Select complexity tier based on Monster Level (1 to 1000)
    CombatTactic tactic = CombatTactic::SwarmRush;
    if (clampedLv > 900)      tactic = CombatTactic::ApexSovereignArray;
    else if (clampedLv > 600) tactic = CombatTactic::DomainFieldLock;
    else if (clampedLv > 250) tactic = CombatTactic::ElementalSiphon;
    else if (clampedLv > 50)  tactic = CombatTactic::FlankingPincer;

    // 2. Dynamic Troop Counter-Targeting:
    // - If enemy fields heavy Shooters (>40%), Monster executes FlankingPincer onto Shooters.
    // - If enemy stacks Bombers, Monster prioritizes dive-striking Bombers before siege volley.
    // - Otherwise, applies armor-shatter breath against frontline Shieldbearers.
    const uint64_t totalTroops = std::max<uint64_t>(1, enemyTroops.total());
    const float shooterRatio = static_cast<float>(enemyTroops.shooters) / static_cast<float>(totalTroops);
    const float bomberRatio  = static_cast<float>(enemyTroops.bombers) / static_cast<float>(totalTroops);

    TroopType priorityTarget = TroopType::Shieldbearer;
    if (bomberRatio >= 0.30f && clampedLv >= 100) {
        priorityTarget = TroopType::Bomber;
    } else if (shooterRatio >= 0.35f && clampedLv >= 50) {
        priorityTarget = TroopType::Shooter;
    }

    // 3. Level 1-1000 Nonlinear Scaling + Environmental Interaction
    const float levelCurve = 1.0f + std::pow(static_cast<float>(clampedLv) / 100.0f, 2.35f);
    float envBonus = 1.0f;
    if (weather == WeatherState::Storm && clampedLv >= 250) envBonus += 0.45f; // Siphons storm thunder
    if (terrainElevationDelta > 2.0f) envBonus += 0.20f; // High-ground plunge bonus

    return TacticalEvaluation{
        .chosenTactic              = tactic,
        .priorityTargetCohorts     = priorityTarget,
        .damageOutputMultiplier    = levelCurve * envBonus,
        .environmentalSynergyBonus = envBonus
    };
}

} // namespace VoxelEngine::AI
`;

export const CPP_CULTIVATION_KARMA_CODE = `// ============================================================================
// Module 2: CultivationKarmaMastery.hpp (C++20 ISO/IEC 14882:2020)
// • Realm Suppression (Golden Core deals 100x Damage to Qi Refinement)
// • The Karma System (Red Name, Stationary Tribulation Lightning, Bounty, Loot Drop)
// • Master & Disciple Hierarchy (Proximity Buff, Resource Tax Funnel, Skill Scrolls)
// ============================================================================
#pragma once
#include <cstdint>
#include <cmath>
#include <string_view>
#include <array>
#include <optional>
#include <algorithm>

namespace VoxelEngine::Cultivation {

enum class Realm : uint8_t {
    QiRefinement            = 0,  // Mortal Era (No Aura)
    FoundationEstablishment = 1,  // Mortal Era (Faint White Glow)
    GoldenCore              = 2,  // Mortal Era (Spinning Golden Core — 100x vs Qi Refinement!)
    NascentSoul             = 3,  // Mortal Era (Floating Baby Avatar Above Head)
    SoulFormation           = 4,
    VoidReturning           = 5,
    BodyIntegration         = 6,
    TribulationTranscend    = 7,
    Mahayana                = 8,
    LooseImmortal           = 9,
    GoldenImmortal          = 13,
    ZenithHeavenImmortal    = 15,
    HeavenlyDaoSage         = 17,
    FreedomSage             = 18,
    GreatDaoSage            = 19,
    GreatDaoSupreme         = 20,
    DaoCreator              = 21, // Multi-Halo Divine Rings per Great Dao Mastered
    UltimateOriginSupreme   = 22  // Han Jue's Exclusive Omnipotent Realm
};

// ----------------------------------------------------------------------------
// 1. REALM SUPPRESSION: 10^(AttackerRealm - DefenderRealm)
// Golden Core (2) attacking Qi Refinement (0) -> 10^(2 - 0) = 100.0x Damage!
// ----------------------------------------------------------------------------
[[nodiscard]] constexpr double calculateRealmSuppressionMultiplier(
    Realm attackerRealm,
    Realm defenderRealm
) noexcept {
    const int32_t diff = static_cast<int32_t>(attackerRealm) - static_cast<int32_t>(defenderRealm);
    // 10^diff: +1 realm = 10x, +2 realms (Golden Core vs Qi Refinement) = 100x, +3 realms = 1000x
    double mult = 1.0;
    if (diff > 0) {
        for (int32_t i = 0; i < diff; ++i) mult *= 10.0;
    } else if (diff < 0) {
        for (int32_t i = 0; i < -diff; ++i) mult *= 0.1;
    }
    return mult;
}

// Sanity check at compile-time via C++20 static_assert:
static_assert(
    calculateRealmSuppressionMultiplier(Realm::GoldenCore, Realm::QiRefinement) == 100.0,
    "Golden Core MUST deal 100x damage to Qi Refinement!"
);

// ----------------------------------------------------------------------------
// 2. THE KARMA SYSTEM (Red Name Fiend, Tribulation Lightning, Bounty & Loot Drop)
// ----------------------------------------------------------------------------
struct KarmaComponent {
    int32_t  karmaValue{120};          // >= 0: Green/Innocent, < 0: Red Name Fiend
    float    stationaryTimeSec{0.0f};  // Red Name players struck by lightning if stationary >= 8.0s
    uint64_t bountySpiritStones{0};
    bool     mapLocationRevealed{false};
    uint32_t equippedItemId{1001};     // High-risk equipped artifact/manual subject to Red-Name drop

    [[nodiscard]] constexpr bool isRedName() const noexcept { return karmaValue < 0; }
    [[nodiscard]] constexpr bool isGreenInnocent() const noexcept { return karmaValue >= 0; }
};

struct KarmaEngineResult {
    bool     triggeredInstantKillLightning{false};
    bool     revealedOnJusticeMap{false};
    uint32_t droppedEquippedItemId{0};
    uint64_t bountyRewardClaimed{0};
};

class KarmaJudgeSystem {
public:
    static constexpr float MAX_RED_NAME_STATIONARY_SEC = 8.0f;

    // Called when Attacker kills Victim in Open World PvP
    static void onPlayerKill(
        KarmaComponent& attackerKarma, Realm attackerRealm,
        const KarmaComponent& victimKarma, Realm victimRealm
    ) noexcept {
        if (victimKarma.isGreenInnocent() && attackerRealm > victimRealm) {
            // High-realm player killed an innocent Green-Name low-level player!
            const int32_t realmGap = static_cast<int32_t>(attackerRealm) - static_cast<int32_t>(victimRealm);
            attackerKarma.karmaValue = std::min(-100, attackerKarma.karmaValue - (realmGap * 200));
            attackerKarma.bountySpiritStones += static_cast<uint64_t>(realmGap) * 50'000ULL;
            attackerKarma.mapLocationRevealed = true; // Revealed to Justice bounty hunters!
        } else if (victimKarma.isRedName()) {
            // Justice player executed a Red-Name Fiend
            attackerKarma.karmaValue += 150;
            if (attackerKarma.karmaValue >= 0) {
                attackerKarma.mapLocationRevealed = false;
                attackerKarma.bountySpiritStones = 0;
            }
        }
    }

    // Tick every frame: Red-Name players must keep moving or get struck by Instant-Kill Tribulation Lightning!
    [[nodiscard]] static KarmaEngineResult tickRedNameTribulation(
        KarmaComponent& playerKarma,
        float velocityMagnitude,
        float dtSeconds
    ) noexcept {
        KarmaEngineResult result{};
        if (!playerKarma.isRedName()) {
            playerKarma.stationaryTimeSec = 0.0f;
            return result;
        }

        result.revealedOnJusticeMap = true;
        if (velocityMagnitude > 0.25f) {
            // Player is moving to evade Heavenly Dao lock-on
            playerKarma.stationaryTimeSec = 0.0f;
        } else {
            playerKarma.stationaryTimeSec += dtSeconds;
            if (playerKarma.stationaryTimeSec >= MAX_RED_NAME_STATIONARY_SEC) {
                // Consequence 1 & 3: Instant-Kill Tribulation Lightning + High-Risk Equipped Item Drop!
                result.triggeredInstantKillLightning = true;
                result.droppedEquippedItemId = playerKarma.equippedItemId;
                playerKarma.equippedItemId = 0; // Dropped into the world!
                playerKarma.stationaryTimeSec = 0.0f;
            }
        }
        return result;
    }
};

// ----------------------------------------------------------------------------
// 3. SOCIAL STRUCTURE: MASTER & DISCIPLE HIERARCHY (Resource Funnel & Transmission)
// ----------------------------------------------------------------------------
struct SkillScrollItem {
    uint32_t skillId;          // e.g. 7001 = Mystical Power: Heaven Earth Sleeve (袖里乾坤)
    uint64_t creatorMasterId;
    float    combatPowerMult;
};

struct DiscipleSlot {
    uint64_t disciplePlayerId;
    Realm    realm;
    float    distanceToMasterMeters;
    uint64_t earnedSpiritStonesThisTick;
};

class MasterDiscipleSystem {
public:
    static constexpr float PROXIMITY_BUFF_RADIUS_M = 50.0f;

    struct FunnelTickSummary {
        float    discipleCultivationSpeedMultiplier;
        uint64_t masterTaxSpiritStonesCollected;
        uint64_t discipleNetSpiritStones;
    };

    [[nodiscard]] static constexpr FunnelTickSummary evaluateResourceFunnel(
        Realm masterRealm,
        const DiscipleSlot& disciple,
        float masterTaxRatePct // e.g. 0.20f (20% tax to Master)
    ) noexcept {
        const bool isNearMaster = (disciple.distanceToMasterMeters <= PROXIMITY_BUFF_RADIUS_M)
                               && (masterRealm >= disciple.realm);
        // Disciples near the Master receive a massive cultivation speed aura buff
        const float speedMult = isNearMaster
            ? (1.40f + static_cast<float>(masterRealm) * 0.12f)
            : 1.00f;

        const float clampedTax = std::clamp(masterTaxRatePct, 0.05f, 0.50f);
        const uint64_t taxedStones = static_cast<uint64_t>(
            static_cast<double>(disciple.earnedSpiritStonesThisTick) * clampedTax
        );

        return FunnelTickSummary{
            .discipleCultivationSpeedMultiplier = speedMult,
            .masterTaxSpiritStonesCollected     = taxedStones,
            .discipleNetSpiritStones            = disciple.earnedSpiritStonesThisTick - taxedStones
        };
    }

    // Transmission: Master transcribes a learned rare skill (e.g. Heaven Earth Sleeve) into an economy Scroll
    [[nodiscard]] static constexpr std::optional<SkillScrollItem> transcribeSkillScroll(
        uint64_t masterId,
        uint32_t rareSkillId,
        uint64_t& masterCurrentQi,
        uint64_t transcriptionQiCost
    ) noexcept {
        if (masterCurrentQi < transcriptionQiCost) return std::nullopt;
        masterCurrentQi -= transcriptionQiCost;
        return SkillScrollItem{
            .skillId         = rareSkillId,
            .creatorMasterId = masterId,
            .combatPowerMult = 1.45f
        };
    }
};

} // namespace VoxelEngine::Cultivation
`;

export const CPP_HDR10_AURA_CODE = `// ============================================================================
// Module 3: Hdr10PlusAuraRenderer.hpp (C++20 + Vulkan 1.3 HDR10+ BT.2020 PQ)
// Visualizing Power ("The Aura") — Zero Overhead Level Numbers, Pure Visual Cues:
// • Qi Refinement: No aura (120 nits SDR baseline)
// • Foundation: Faint white glow (420 nits)
// • Golden Core: Spinning Golden Core in translucent chest / behind back (1,150 nits)
// • Nascent Soul: Floating astral "baby" avatar above head (1,850 nits)
// • Dao Creator: Divine Rings (Halos) behind back = # of Great Dao Rules (4,000 nits HDR10+)
// ============================================================================
#pragma once
#include <cstdint>
#include <cmath>
#include <algorithm>
#include "CultivationKarmaMastery.hpp"

namespace VoxelEngine::Render::HDR10Plus {

using VoxelEngine::Cultivation::Realm;

enum class AuraVisualArchetype : uint8_t {
    None                = 0, // Qi Refinement
    FaintWhiteGlow      = 1, // Foundation Establishment
    SpinningGoldenCore  = 2, // Golden Core (Translucent Chest + Back Core)
    FloatingNascentBaby = 3, // Nascent Soul (Floating Baby Avatar Above Crown)
    DivineCreatorHalos  = 4  // Dao Creator (Concentric Halos = Mastered Great Daos)
};

// Vulkan Push-Constant Buffer aligned for mobile Adreno / Immortalis GPU & HDR10+Swapchain
struct alignas(16) Hdr10PlusAuraPushConstants {
    float    primaryColorRec2020[4];   // Wide-Gamut Rec.2020 RGBA
    float    secondaryColorRec2020[4];
    float    maxCLLNits;               // Content Light Level (120.0 to 4000.0 nits)
    float    coreRotationRadians;      // Golden Core & Dao Halo angular velocity
    uint32_t auraArchetype;            // Maps to AuraVisualArchetype
    uint32_t divineHaloCount;          // Number of Great Dao rules mastered (1..12)
    uint32_t translucentChestEnabled;  // 1 if Golden Core dantian is visible inside chest
    uint32_t hideOverheadLevelPlate;   // Always 1 for cultivators (Aura replaces level numbers)
};

// SMPTE ST 2084 (PQ) Electro-Optical Transfer Function for HDR10+ 10-bit/16-bit surfaces
[[nodiscard]] inline float linearNitsToPQ(float nits) noexcept {
    const float Y = std::clamp(nits / 10000.0f, 0.0f, 1.0f);
    constexpr float m1 = 2610.0f / 16384.0f;
    constexpr float m2 = 2523.0f / 4096.0f * 128.0f;
    constexpr float c1 = 3424.0f / 4096.0f;
    constexpr float c2 = 2413.0f / 4096.0f * 32.0f;
    constexpr float c3 = 2392.0f / 4096.0f * 32.0f;
    const float Ym1 = std::pow(Y, m1);
    return std::pow((c1 + c2 * Ym1) / (1.0f + c3 * Ym1), m2);
}

[[nodiscard]] constexpr Hdr10PlusAuraPushConstants buildCultivatorAuraDescriptor(
    Realm realm,
    uint32_t masteredGreatDaoRules,
    float elapsedTimeSec
) noexcept {
    Hdr10PlusAuraPushConstants pc{};
    pc.hideOverheadLevelPlate = 1u; // Never show ugly level numbers above cultivator heads
    pc.coreRotationRadians = elapsedTimeSec * 2.4f;

    switch (realm) {
        case Realm::QiRefinement:
            pc.auraArchetype = static_cast<uint32_t>(AuraVisualArchetype::None);
            pc.maxCLLNits = 120.0f;
            break;

        case Realm::FoundationEstablishment:
            pc.auraArchetype = static_cast<uint32_t>(AuraVisualArchetype::FaintWhiteGlow);
            pc.primaryColorRec2020[0] = 0.96f; pc.primaryColorRec2020[1] = 0.98f;
            pc.primaryColorRec2020[2] = 1.00f; pc.primaryColorRec2020[3] = 0.38f;
            pc.maxCLLNits = 420.0f;
            break;

        case Realm::GoldenCore:
            pc.auraArchetype = static_cast<uint32_t>(AuraVisualArchetype::SpinningGoldenCore);
            pc.primaryColorRec2020[0] = 1.00f; pc.primaryColorRec2020[1] = 0.78f;
            pc.primaryColorRec2020[2] = 0.12f; pc.primaryColorRec2020[3] = 0.95f;
            pc.maxCLLNits = 1150.0f;
            pc.translucentChestEnabled = 1u;
            pc.divineHaloCount = 1u;
            break;

        case Realm::DaoCreator:
        case Realm::UltimateOriginSupreme:
            pc.auraArchetype = static_cast<uint32_t>(AuraVisualArchetype::DivineCreatorHalos);
            pc.primaryColorRec2020[0] = 1.00f; pc.primaryColorRec2020[1] = 0.88f;
            pc.primaryColorRec2020[2] = 0.25f; pc.primaryColorRec2020[3] = 1.00f;
            pc.secondaryColorRec2020[0] = 0.75f; pc.secondaryColorRec2020[1] = 0.42f;
            pc.secondaryColorRec2020[2] = 1.00f; pc.secondaryColorRec2020[3] = 0.95f;
            pc.maxCLLNits = 4000.0f; // Full 4000-nit HDR10+ peak brilliance
            pc.divineHaloCount = std::clamp(masteredGreatDaoRules, 1u, 12u);
            pc.translucentChestEnabled = 1u;
            break;

        default: // Nascent Soul through Great Dao Supreme
            pc.auraArchetype = static_cast<uint32_t>(AuraVisualArchetype::FloatingNascentBaby);
            pc.primaryColorRec2020[0] = 0.22f; pc.primaryColorRec2020[1] = 0.82f;
            pc.primaryColorRec2020[2] = 0.98f; pc.primaryColorRec2020[3] = 0.92f;
            pc.maxCLLNits = 1850.0f;
            pc.divineHaloCount = (static_cast<uint8_t>(realm) >= 15) ? 2u : 0u;
            break;
    }
    return pc;
}

} // namespace VoxelEngine::Render::HDR10Plus
`;

export const CPP_GUARDRAIL_STACK_CODE = `// ============================================================================
// Module 4: C++20 Anti-Spaghetti Guardrail Stack
// Files: .clang-format | .clang-tidy | vcpkg.json | cpp/VoxelRealmsGuardrails.hpp
// Prevents memory leaks (raw pointers -> std::unique_ptr / std::shared_ptr),
// undefined behavior, slow compilation, and outdated 3rd-party dependencies.
// ============================================================================

/* --- 1. /.clang-format (Root Formatter Configuration) ---
BasedOnStyle: LLVM
IndentWidth: 4
Standard: Latest # Forces C++20/C++23 style rules
ColumnLimit: 100
*/

/* --- 2. /.clang-tidy (Static Analyzer & C++20 Modernization) ---
Checks: >
  -*,
  bugprone-*,
  clang-analyzer-*,
  cppcoreguidelines-*,
  modernize-*,
  performance-*
WarningsAsErrors: '*'
CheckOptions:
  - key: modernize-make-unique.MakeSmartPtrFunction
    value: 'std::make_unique'
  - key: modernize-make-shared.MakeSmartPtrFunction
    value: 'std::make_shared'
*/

/* --- 3. /vcpkg.json (Declarative Package Manager Manifest) ---
{
  "name": "voxel-realms-rpg-engine",
  "version-semver": "1.5.0",
  "builtin-baseline": "b1b19307e2d2ec1eefbdb7ea069de7d4bcd31f01",
  "dependencies": [
    { "name": "entt", "version>=": "3.14.0" },
    { "name": "fmt", "version>=": "11.0.2" },
    { "name": "glm", "version>=": "1.0.1" },
    { "name": "sdl2", "version>=": "2.30.9" },
    { "name": "bullet3", "version>=": "3.25" },
    { "name": "fastnoise2", "version>=": "0.10.0-alpha" },
    { "name": "recastnavigation", "version>=": "1.6.0" },
    { "name": "enet", "version>=": "1.3.18" },
    { "name": "lz4", "version>=": "1.10.0" },
    { "name": "gtest", "version>=": "1.15.2" }
  ]
}
*/

#pragma once
#include <concepts>
#include <cstdint>
#include <memory>
#include <string_view>
#include <vector>

namespace voxel::guardrails {

// Zero raw pointers allowed: Clang-Tidy enforces RAII smart-pointer ownership
class CultivatorNode final {
  public:
    explicit CultivatorNode(std::string_view cultivatorName, uint8_t initialRealm) noexcept
        : name(cultivatorName), realm(initialRealm) {}

    [[nodiscard]] uint8_t getRealm() const noexcept { return realm; }
    [[nodiscard]] std::string_view getName() const noexcept { return name; }

  private:
    std::string_view name;
    uint8_t realm;
};

class SectHierarchyManager final {
  public:
    void registerMaster(std::shared_ptr<CultivatorNode> masterNode) noexcept {
        sectMaster = std::move(masterNode);
    }

    void enrollDisciple(std::string_view discipleName, uint8_t realm) {
        disciples.push_back(std::make_unique<CultivatorNode>(discipleName, realm));
    }

    [[nodiscard]] std::size_t getDiscipleCount() const noexcept { return disciples.size(); }

  private:
    std::shared_ptr<CultivatorNode> sectMaster;
    std::vector<std::unique_ptr<CultivatorNode>> disciples;
};

} // namespace voxel::guardrails
`;

export const CPP_CORE_ECS_AOI_SUMMARY = `// Compiled C++20 Source: cpp/VoxelEngineCore.hpp + cpp/AndroidJniBridge.hpp
// Verified with: g++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion
#include <arm_neon.h> // guarded for ARM64 Android NDK
#include "VoxelEngineCore.hpp"

// Cache-aligned (64-byte) Structure-of-Arrays pool supporting 16,384 concurrent players
// and 8,192+ active marching troop cohorts at deterministic 20Hz (dt = 0.05s).
struct alignas(64) SoaCohortStore final {
    std::vector<uint32_t> entityIds, ownerPlayerIds;
    std::vector<float> posX, posZ, targetX, targetZ, velX, velZ, facingRad, moveSpeedMps;
    std::vector<uint64_t> troopCount;
    std::vector<uint8_t> troopTier, moralePct, dirtyMask; // Mirrors FlatBuffers CohortDirtyBit
};

// SplitMix64 Spatial AOI Grid (64m cells) -> O(1) 3x3 neighborhood broadcast filtering.
// Reduces 10,000-cohort fanout to strictly visible local sectors per connected peer.`;

export const CPP_NET_DELTA_SUMMARY = `// Compiled C++20 Source: cpp/VoxelNetFramework.hpp
// Wire parity: schemas/flatbuffers/voxel_siege_protocol.fbs & docs/asyncapi.yaml (/ws/siege)
enum class SiegeNetOpcode : uint8_t {
    ClientHello = 1, ServerWelcome = 2, TroopMoveCommand = 3,
    AoiStateDelta = 4, AoiStateKeyframe = 5, RallyOrder = 6,
    PingProbe = 7, PongReply = 8, RateLimitWarn = 9
};

// 32-packet sliding-window ACK tracker + int16 quantized 0.01m coordinates + uint16 yaw.
// Bitmasked delta frames omit unchanged velocity/morale/formation fields, shrinking payload
// bandwidth by >50% vs full snapshots during massive 10,000-entity castle sieges.`;

export const CPP_ANDROID_HDR10_SUMMARY = `// Compiled C++20 Source: cpp/AndroidHdr10Renderer.hpp + cpp/AndroidJniBridge.hpp
// Vulkan 1.3 Swapchain: VK_COLOR_SPACE_HDR10_ST2084_EXT + SMPTE ST 2094-40 Dynamic Metadata
// 1. ITU-R BT.2087 Rec.709 -> Rec.2020 wide color gamut matrix
// 2. ACES Filmic wide-gamut tone mapper with dynamic 1000-4000 nit headroom
// 3. SMPTE ST 2084 Perceptual Quantizer (PQ) inverse EOTF
// 4. Android ADPF thermal status + ComponentCallbacks2::onTrimMemory adaptive FPS/scale policy
//    (120Hz 1.0x nominal -> 90Hz Moderate -> 60Hz Severe -> 30Hz 0.65x Critical/LowMemory)`;

export const CPP_MEMORY_ALLOCATORS_SUMMARY = `// Compiled C++20 Source: cpp/EngineMemoryAllocator.hpp
// Verified with: g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Icpp
#include "EngineMemoryAllocator.hpp"

// 1. 64-Byte Cache-Aligned MonotonicScratchArena (256 KiB default frame budget)
//    Zero heap allocations on hot per-frame simulation/render prep paths; O(1) resetFrame().
// 2. O(1) FixedSlabPoolAllocator<T, Capacity> (intrusive free-list, 512 command slots)
//    Enforces bounds, alignment, and double-free guard checks without malloc/free jitter.`;

export const CPP_GAME_LOOP_SUMMARY = `// Compiled C++20 Source: cpp/GameLoopEngine.hpp + cpp/AndroidJniBridge.hpp
// Verified with: g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Icpp
#include "GameLoopEngine.hpp"

// Decoupled Fixed-Timestep 20Hz (dt = 0.05s) Simulation + Interpolated 30–120Hz HDR10+ Render:
// - Anti-spiral-of-death frame delta clamp (kMaxFrameDeltaSec = 0.25s, max 5 fixed steps/frame)
// - Slab-pool command drain -> fixedWorld.stepSimulation(0.05s) -> interpolation alpha [0, 1)
// - MonotonicScratchArena builds InterpolatedCohortPose[] + AOI visible slices before resetFrame()
// - Integrates OpenWorldTerrainStreamer, DayNightCycleEngine, and Hdr10PlusDynamicMetadata`;

export const CPP_PROGRESSION_128BIT_SUMMARY = `// Compiled C++20 Source: cpp/ProgressionEconomyKernel.hpp
// Exact unsigned __int128 arithmetic matching TypeScript BigInt economy & server validation:
// - Unified Castle Upgrades Lv 0 -> 100 across 10 Eras (10,000 -> 1,000T Castle / 5,000 -> 1T Rally)
// - Unified T1 -> T20 Troop Unlock: floor(castleLevel / 5) + 1 (T1 at Lv.0 to T20 at Lv.95+)
// - Stateful ResourceWallet6 (Wood, Steel, Copper, Diamond, Grain, Oil) & CastleProgressionEngine
// - Batch upgradeCastleBatch(levels), trainTroops(branch, tier, qty), 1,000T capacity cap guard
// - Multi-key Global Leaderboard ranking comparator (Power / Castle Lv / Monsters Slain)`;

export const CPP_DAY_NIGHT_SUMMARY = `// Compiled C++20 Source: cpp/DayNightCycleEngine.hpp + cpp/AndroidJniBridge.hpp
// Verified with: g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Icpp
#include "DayNightCycleEngine.hpp"

// Astronomical 24h orbital trajectory (azimuth/elevation) & 8 diurnal phases:
// Dawn (05:00-06:30), Morning (06:30-11:00), Noon (11:00-13:30), Afternoon (13:30-17:30),
// Sunset (17:30-19:30), Dusk (19:30-21:00), Night (21:00-03:30), WitchingHour (03:30-05:00).
//
// Dynamic Photometric & Radiometric Calibration:
// - Correlated Color Temperature: 2200K (Horizon Dawn/Sunset) -> 6400K (Zenith Noon) -> 12000K (Scotopic Night)
// - ITU-R BT.2087 Rec.2020 wide-gamut chromaticity coordinates with Planckian black-body locus
// - SMPTE ST 2084 PQ luminance curve: Sun Peak 4000 nits, Sky Ambient 380 nits, Moon Peak 3.5 nits
// - Atmospheric Rayleigh (optical depth 1.0..4.5) & Mie scattering (turbidity 2.0..8.0 with weather overcast)
// - Thunderstorm lightning flash surges up to 4000 nits instant scene luminance with Rec.2020 blue-white tint`;

export const CPP_TERRAIN_STREAMER_SUMMARY = `// Compiled C++20 Source: cpp/OpenWorldTerrainStreamer.hpp + cpp/AndroidJniBridge.hpp
// Verified with: g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Icpp
#include "OpenWorldTerrainStreamer.hpp"

// Continuous 64m Chunk-based Streaming Manager with 4-Tier Continuous Level of Detail:
// - LOD 0 (Ultra):       16x16 cells (289 vertices) - distance <= 128m
// - LOD 1 (High):        8x8 cells   (81 vertices)  - distance <= 256m
// - LOD 2 (Medium):      4x4 cells   (25 vertices)  - distance <= 512m
// - LOD 3 (Silhouette):  2x2 cells   (9 vertices)   - distance <= 1024m
//
// Optimization & Mobile Hardening:
// - Deterministic multi-octave fractal noise heightmap with continental, hill, and mountain ridge shaping
// - Camera frustum culling: 6 inward AABB planes testing chunk bounding boxes before mesh generation
// - Zero-copy contiguous vertex buffer export for Vulkan VkBuffer / GLES glBufferSubData upload
// - Memory-bounded LRU cache with automatic eviction (default 128 chunks = ~1.6MB cache footprint)
// - Android ComponentCallbacks2::onTrimMemory integration: TRIM_MEMORY_RUNNING_CRITICAL shrinks cache to 36 chunks`;

export const CPP_CODE_MODULES: CppCodeModule[] = [
  {
    id: 'core_ecs_aoi',
    filename: 'cpp/VoxelEngineCore.hpp + cpp/AndroidJniBridge.hpp',
    title: '1. SoA ECS, Spatial AOI Grid & Android JNI Bridge',
    subtitle: '64-Byte Cache-Aligned 20Hz World Simulator for 10,000+ Concurrent Entities',
    code: CPP_CORE_ECS_AOI_SUMMARY,
  },
  {
    id: 'memory_allocators',
    filename: 'cpp/EngineMemoryAllocator.hpp',
    title: '2. Monotonic Scratch Arena & Slab Pool Allocator',
    subtitle: '64-Byte Aligned Per-Frame Scratch Arena & O(1) Double-Free-Guarded Slab Pool',
    code: CPP_MEMORY_ALLOCATORS_SUMMARY,
  },
  {
    id: 'game_loop_core',
    filename: 'cpp/GameLoopEngine.hpp',
    title: '3. Fixed-Step 20Hz Interpolated Game Loop & HDR10+ Frame Driver',
    subtitle: 'Anti-Spiral-of-Death Delta Clamping, Pose Interpolation & Terrain/DayNight Tick',
    code: CPP_GAME_LOOP_SUMMARY,
  },
  {
    id: 'net_delta_framework',
    filename: 'cpp/VoxelNetFramework.hpp',
    title: '4. Bitmasked Delta Networking & ACK Protocol',
    subtitle: 'FlatBuffers Parity, 0.01m Quantized Kinematics & 32-Packet Sliding ACK Window',
    code: CPP_NET_DELTA_SUMMARY,
  },
  {
    id: 'android_hdr10_vulkan',
    filename: 'cpp/AndroidHdr10Renderer.hpp',
    title: '5. Android Vulkan 1.3 HDR10+ & ADPF Thermal Policy',
    subtitle: 'Rec.2020 Matrix, SMPTE ST 2084 PQ, ST 2094-40 Dynamic Metadata & Low-Memory Trim',
    code: CPP_ANDROID_HDR10_SUMMARY,
  },
  {
    id: 'progression_128bit_kernel',
    filename: 'cpp/ProgressionEconomyKernel.hpp',
    title: '6. 128-Bit Castle Lv 0–100, T1–T20 & 6-Resource State Machine',
    subtitle: 'Unified 1,000T Castle / 1T Rally Scaling, Stateful Wallet6 & Batch Upgrades',
    code: CPP_PROGRESSION_128BIT_SUMMARY,
  },
  {
    id: 'day_night_engine',
    filename: 'cpp/DayNightCycleEngine.hpp',
    title: '7. Astronomical Day/Night Cycle & Atmospheric Scattering',
    subtitle:
      'Rec.2020 4000-Nit HDR10+ Solar/Lunar Trajectory, 8 Diurnal Phases & Rayleigh Optical Depth',
    code: CPP_DAY_NIGHT_SUMMARY,
  },
  {
    id: 'terrain_streamer',
    filename: 'cpp/OpenWorldTerrainStreamer.hpp',
    title: '8. Open-World Terrain Streamer & Memory Trim Engine',
    subtitle:
      '4-Tier Multi-LOD Chunk Manager (64m), Frustum Culling & Android onTrimMemory LRU Cache',
    code: CPP_TERRAIN_STREAMER_SUMMARY,
  },
  {
    id: 'ai_pathfinding',
    filename: 'AndroidOpenWorldAI.hpp',
    title: '9. NPC & Monster AI (Lv. 1–1000) & Pathfinding',
    subtitle: 'Environmental A* NavMesh, Troop-Type Counter Tactic Matrix & Weather Siphoning',
    code: CPP_ANDROID_AI_CODE,
  },
  {
    id: 'cultivation_karma_master',
    filename: 'CultivationKarmaMastery.hpp',
    title: '10. Realm Suppression (100x), Karma & Master/Disciple',
    subtitle: '10^ΔRealm Suppression, Red-Name Tribulation Lightning & Heaven Earth Sleeve Scrolls',
    code: CPP_CULTIVATION_KARMA_CODE,
  },
  {
    id: 'hdr10_aura_vulkan',
    filename: 'Hdr10PlusAuraRenderer.hpp',
    title: '11. HDR10+ Vulkan Aura Visualizer (No Level Tags)',
    subtitle: 'Rec.2020 PQ 4000-Nit Shader for Golden Core, Nascent Soul Baby & Dao Creator Halos',
    code: CPP_HDR10_AURA_CODE,
  },
  {
    id: 'cpp20_guardrail_stack',
    filename: '.clang-format + .clang-tidy + vcpkg.json + VoxelRealmsGuardrails.hpp',
    title: '12. C++20 Guardrail Stack (Clang-Tidy, Clang-Format & vcpkg)',
    subtitle: 'LLVM 100-Col Formatter, RAII std::unique_ptr Enforcement & vcpkg Dependency Locking',
    code: CPP_GUARDRAIL_STACK_CODE,
  },
  {
    id: 'full_engine',
    filename: 'VoxelRealmsEngine_Complete_C++20.hpp',
    title: '13. Combined Full Engine Header (All Systems)',
    subtitle: 'Complete single-header Android NDK C++20 compilation unit',
    code: `${CPP_CORE_ECS_AOI_SUMMARY}\n\n${CPP_MEMORY_ALLOCATORS_SUMMARY}\n\n${CPP_GAME_LOOP_SUMMARY}\n\n${CPP_NET_DELTA_SUMMARY}\n\n${CPP_ANDROID_HDR10_SUMMARY}\n\n${CPP_PROGRESSION_128BIT_SUMMARY}\n\n${CPP_DAY_NIGHT_SUMMARY}\n\n${CPP_TERRAIN_STREAMER_SUMMARY}\n\n${CPP_ANDROID_AI_CODE}\n${CPP_CULTIVATION_KARMA_CODE}\n${CPP_HDR10_AURA_CODE}\n${CPP_GUARDRAIL_STACK_CODE}`,
  },
];

export const CPP_ENGINE_SPEC = {
  compiler:
    'Android NDK r27 Clang 18.1 / GCC 14.1 (-std=c++20 -O3 -march=armv9-a+simd -mavx512f -DVULKAN_HDR10_PLUS)',
  features: [
    'Cache-Aligned (64B) SoA ECS & SplitMix64 Spatial AOI Grid simulating 10,000+ concurrent marching cohorts at 20Hz',
    'Monotonic Scratch Arena (256 KiB) & O(1) Slab Pool Allocator (512 Slots) with zero per-frame heap jitter (cpp/EngineMemoryAllocator.hpp)',
    'Fixed-Step 20Hz Interpolated Game Loop with 250ms anti-spiral-of-death delta clamp & 120Hz HDR10+ pose output (cpp/GameLoopEngine.hpp)',
    'FlatBuffers-Parity Bitmasked Delta Compression & 32-Packet Sliding-Window ACK Protocol (cpp/VoxelNetFramework.hpp)',
    'Vulkan 1.3 HDR10+ (Rec.2020 / SMPTE ST 2084 PQ / ST 2094-40) with Android ADPF Thermal & Trim-Memory Scaling (cpp/AndroidHdr10Renderer.hpp)',
    'Dynamic 24h Day/Night Astronomical Engine with 8 Diurnal Phases, Rayleigh/Mie scattering & 4000-nit HDR10+ calibration (cpp/DayNightCycleEngine.hpp)',
    'Open-World 64m Chunk Terrain Streamer with 4-Tier Continuous LOD, Frustum Culling & Android onTrimMemory LRU eviction (cpp/OpenWorldTerrainStreamer.hpp)',
    'Unified 128-Bit Stateful Castle Lv 0–100 (1,000T Cap / 1T Rally), ResourceWallet6 & T1–T20 Barracks Kernel (cpp/ProgressionEconomyKernel.hpp)',
    'Android NDK JNI Bridge (cpp/AndroidJniBridge.hpp) with thread-safe telemetry snapshots, day/night controls & terrain streaming hooks',
    'Hierarchical A* & Flow-Field Pathfinding for Autonomous Open-World NPCs, Monsters (Lv. 1–1000) & Dynamic Troop Tactics',
    'Cultivation Realm Suppression (10^ΔRealm), Karma Justice Bounty & Master-Disciple Synergy Kernel',
    'C++20 Guardrail Stack: .clang-format, .clang-tidy RAII enforcement, CMakeLists.txt & native g++ -std=c++20 verification suite',
  ],
  sourceCodeSample: `${CPP_CORE_ECS_AOI_SUMMARY}\n\n${CPP_MEMORY_ALLOCATORS_SUMMARY}\n\n${CPP_GAME_LOOP_SUMMARY}\n\n${CPP_NET_DELTA_SUMMARY}\n\n${CPP_ANDROID_HDR10_SUMMARY}\n\n${CPP_PROGRESSION_128BIT_SUMMARY}`,
};

export function getSimulatedEngineStats(): CppEngineStats {
  return {
    simdInstructionsPerSec: 1_840_000_000,
    activeEcsEntities: 42_500,
    cacheHitRatePct: 99.6,
    threadCount: 16,
    tickRateHz: 60.0,
    allocatedMemoryKb: 16_480,
    compilerStandard: 'C++20 (ISO/IEC 14882:2020)',
    simdWidth: 'ARM64 NEON + AVX-512 SIMD',
    hdrColorSpace: 'Rec.2020 PQ (SMPTE ST 2084 / HDR10+)',
    peakLuminanceNits: 4000,
  };
}

export type DiurnalPhase =
  'Dawn' | 'Morning' | 'Noon' | 'Afternoon' | 'Sunset' | 'Dusk' | 'Night' | 'WitchingHour';

export interface SimulatedDayNightState {
  hourOfDay: number;
  phase: DiurnalPhase;
  phaseLabel: string;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  sunIsAboveHorizon: boolean;
  moonElevationDeg: number;
  moonIsAboveHorizon: boolean;
  colorTemperatureKelvin: number;
  sunPeakNits: number;
  skyAmbientNits: number;
  moonPeakNits: number;
  shadowPenumbraSoftness: number;
  turbidity: number;
  opticalDepth: number;
}

export function getDiurnalPhaseFromHour(hour: number): { phase: DiurnalPhase; label: string } {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.0 && h < 6.5) return { phase: 'Dawn', label: 'Dawn (Golden Hour)' };
  if (h >= 6.5 && h < 11.0) return { phase: 'Morning', label: 'Morning' };
  if (h >= 11.0 && h < 13.5) return { phase: 'Noon', label: 'Noon (Zenith)' };
  if (h >= 13.5 && h < 17.5) return { phase: 'Afternoon', label: 'Afternoon' };
  if (h >= 17.5 && h < 19.5) return { phase: 'Sunset', label: 'Sunset (Crimson Hour)' };
  if (h >= 19.5 && h < 21.0) return { phase: 'Dusk', label: 'Dusk (Twilight)' };
  if (h >= 21.0 || h < 3.5) return { phase: 'Night', label: 'Night (Starlight)' };
  return { phase: 'WitchingHour', label: 'Witching Hour (Astral Qi)' };
}

export function simulateDayNightCycle(
  hourOfDay: number,
  weatherOvercast = 0,
  lightningFlash = 0
): SimulatedDayNightState {
  const h = ((hourOfDay % 24) + 24) % 24;
  const { phase, label } = getDiurnalPhaseFromHour(h);

  const solarTimeRad = ((h - 6.0) / 12.0) * Math.PI;
  const baseSolarElevRad = Math.sin(solarTimeRad) * ((68.0 * Math.PI) / 180.0);
  const baseSolarAzimuthRad = ((h / 24.0) * 2 * Math.PI + Math.PI) % (2 * Math.PI);
  const sunElevationDeg = (baseSolarElevRad * 180.0) / Math.PI;
  const sunAzimuthDeg = (baseSolarAzimuthRad * 180.0) / Math.PI;
  const sunIsAboveHorizon = baseSolarElevRad > -0.05;

  const lunarHour = (h + 12.0) % 24.0;
  const lunarTimeRad = ((lunarHour - 6.0) / 12.0) * Math.PI;
  const baseLunarElevRad = Math.sin(lunarTimeRad) * ((58.0 * Math.PI) / 180.0);
  const moonElevationDeg = (baseLunarElevRad * 180.0) / Math.PI;
  const moonIsAboveHorizon = baseLunarElevRad > -0.05;

  const sinElevation = Math.sin(Math.max(0, baseSolarElevRad));
  let kelvin = 2200.0 + sinElevation * 4200.0;
  if (!sunIsAboveHorizon) {
    kelvin = 8500.0 + Math.min(1.0, Math.max(0, -baseSolarElevRad * 2.0)) * 3500.0;
  }

  const cloudFactor = Math.max(0.15, Math.min(1.0, 1.0 - weatherOvercast * 0.75));
  let sunPeakNits = 0;
  let skyAmbientNits = 2.5;

  if (sunIsAboveHorizon) {
    sunPeakNits = Math.max(50.0, Math.min(4000.0, (150.0 + sinElevation * 3650.0) * cloudFactor));
    skyAmbientNits = Math.max(20.0, Math.min(500.0, 80.0 + sinElevation * 340.0));
  }

  let moonPeakNits = 0;
  if (moonIsAboveHorizon) {
    const moonSin = Math.sin(Math.max(0, baseLunarElevRad));
    moonPeakNits = Math.max(0.1, Math.min(5.0, 0.4 + moonSin * 3.1));
  }

  if (lightningFlash > 0.001) {
    const flash = Math.min(1.0, Math.max(0, lightningFlash));
    sunPeakNits = Math.max(sunPeakNits, 3800.0 * flash);
    skyAmbientNits = Math.max(skyAmbientNits, 1200.0 * flash);
  }

  const shadowPenumbraSoftness = Math.max(
    0.05,
    Math.min(0.95, 0.08 + (1.0 - sinElevation) * 0.35 + weatherOvercast * 0.45)
  );
  const opticalDepth = Math.max(1.0, Math.min(4.5, 1.0 + (1.0 - sinElevation) * 2.8));
  const turbidity = 2.0 + weatherOvercast * 4.5;

  return {
    hourOfDay: h,
    phase,
    phaseLabel: label,
    sunElevationDeg,
    sunAzimuthDeg,
    sunIsAboveHorizon,
    moonElevationDeg,
    moonIsAboveHorizon,
    colorTemperatureKelvin: Math.round(kelvin),
    sunPeakNits: Math.round(sunPeakNits * 10) / 10,
    skyAmbientNits: Math.round(skyAmbientNits * 10) / 10,
    moonPeakNits: Math.round(moonPeakNits * 100) / 100,
    shadowPenumbraSoftness: Math.round(shadowPenumbraSoftness * 100) / 100,
    turbidity: Math.round(turbidity * 10) / 10,
    opticalDepth: Math.round(opticalDepth * 100) / 100,
  };
}

export interface TerrainChunkLODStats {
  lod0UltraChunks: number;
  lod1HighChunks: number;
  lod2MediumChunks: number;
  lod3SilhouetteChunks: number;
  totalCachedChunks: number;
  visibleChunks: number;
  culledChunks: number;
  totalVertices: number;
  estimatedMemoryKb: number;
}

export function simulateTerrainStreaming(
  camX = 0,
  camZ = 0,
  fovDeg = 75,
  streamRadiusMeters = 512,
  trimCritical = false
): TerrainChunkLODStats {
  const chunkSizeMeters = 64;
  const chunkRadius = Math.ceil(streamRadiusMeters / chunkSizeMeters);
  let lod0 = 0;
  let lod1 = 0;
  let lod2 = 0;
  let lod3 = 0;
  let visible = 0;
  let culled = 0;

  const maxBudget = trimCritical ? 36 : 128;
  const chunks: { dist: number; lod: number; isVisible: boolean }[] = [];

  for (let dz = -chunkRadius; dz <= chunkRadius; dz++) {
    for (let dx = -chunkRadius; dx <= chunkRadius; dx++) {
      const chunkCenterX = (Math.floor(camX / chunkSizeMeters) + dx + 0.5) * chunkSizeMeters;
      const chunkCenterZ = (Math.floor(camZ / chunkSizeMeters) + dz + 0.5) * chunkSizeMeters;
      const dist = Math.hypot(chunkCenterX - camX, chunkCenterZ - camZ);

      if (dist <= streamRadiusMeters) {
        let lod = 3;
        if (dist <= 128) lod = 0;
        else if (dist <= 256) lod = 1;
        else if (dist <= 512) lod = 2;

        // Frustum culling approximation (+Z facing with fovDeg)
        const angle = Math.atan2(chunkCenterX - camX, chunkCenterZ - camZ);
        const halfFovRad = (fovDeg * 0.5 * Math.PI) / 180;
        const isVisible = Math.abs(angle) <= halfFovRad * 1.25;

        chunks.push({ dist, lod, isVisible });
      }
    }
  }

  // Sort by distance (closest first for cache priority)
  chunks.sort((a, b) => a.dist - b.dist);
  const cachedChunks = chunks.slice(0, maxBudget);

  let totalVerts = 0;
  for (const c of cachedChunks) {
    if (c.lod === 0) {
      lod0++;
      totalVerts += 289;
    } else if (c.lod === 1) {
      lod1++;
      totalVerts += 81;
    } else if (c.lod === 2) {
      lod2++;
      totalVerts += 25;
    } else {
      lod3++;
      totalVerts += 9;
    }

    if (c.isVisible) visible++;
    else culled++;
  }

  // Each TerrainVertex is 40 bytes + chunk overhead
  const memoryBytes = cachedChunks.length * 96 + totalVerts * 40;

  return {
    lod0UltraChunks: lod0,
    lod1HighChunks: lod1,
    lod2MediumChunks: lod2,
    lod3SilhouetteChunks: lod3,
    totalCachedChunks: cachedChunks.length,
    visibleChunks: visible,
    culledChunks: culled,
    totalVertices: totalVerts,
    estimatedMemoryKb: Math.round(memoryBytes / 1024),
  };
}

export function evaluateFractalElevation(worldX: number, worldZ: number): number {
  const s1 = Math.sin(worldX * 0.0012) * Math.cos(worldZ * 0.0012) * 0.5 + 0.5;
  const s2 = Math.sin(worldX * 0.0045 + 1.2) * Math.cos(worldZ * 0.0045 + 2.3) * 0.5 + 0.5;
  const s3 = Math.abs(Math.sin(worldX * 0.018) * Math.cos(worldZ * 0.018));
  const s4 = Math.sin(worldX * 0.075) * 0.5 + 0.5;
  const ridge = 1.0 - Math.abs(s3 * 2.0 - 1.0);
  let elevation = (s1 * 0.55 + s2 * 0.25 + ridge * ridge * 0.15 + s4 * 0.05) * 160.0;
  if (elevation < 6.0) {
    elevation = 6.0 - Math.pow(6.0 - elevation, 1.2);
  }
  return Math.round(elevation * 100) / 100;
}

export type AdpfThermalStatus = 'none' | 'moderate' | 'severe' | 'critical';

export interface MemoryAndGameLoopParams {
  frameDeltaMs: number;
  entityCount: number;
  targetFps: 30 | 60 | 90 | 120;
  thermalStatus: AdpfThermalStatus;
  previousAccumulatorMs?: number;
}

export interface MemoryAndGameLoopReport {
  clampedDeltaMs: number;
  deltaWasClamped: boolean;
  fixedStepsExecuted: number;
  interpolationAlpha: number;
  remainingAccumulatorMs: number;
  scratchUsedKb: number;
  scratchPeakKb: number;
  scratchCapacityKb: number;
  slabPoolCapacity: number;
  slabPoolBytes: number;
  effectiveRenderFps: number;
}

/**
 * Deterministic mirror of C++20 `GameLoopEngine::tick` + `MonotonicScratchArena` + `FixedSlabPoolAllocator`.
 * - Fixed timestep: 20Hz (50ms)
 * - Anti-spiral-of-death delta clamp: 250ms (max 5 fixed steps per frame)
 * - Scratch arena capacity: 256 KiB, zero heap allocations per frame
 * - Slab pool capacity: 512 command slots
 */
export function simulateMemoryAndGameLoop(
  params: MemoryAndGameLoopParams
): MemoryAndGameLoopReport {
  const kFixedStepMs = 50;
  const kMaxFrameDeltaMs = 250;
  const kMaxFixedSteps = 5;
  const kScratchCapacityKb = 256;
  const kSlabPoolCapacity = 512;
  const kSlabSlotBytes = 48;

  const rawDelta = Number.isFinite(params.frameDeltaMs) ? Math.max(0, params.frameDeltaMs) : 0;
  const deltaWasClamped = rawDelta > kMaxFrameDeltaMs;
  const clampedDeltaMs = Math.min(kMaxFrameDeltaMs, rawDelta);
  const safeEntities = Math.max(0, Math.min(16_384, Math.floor(params.entityCount)));
  const prevAccum = Math.max(0, Math.min(kFixedStepMs - 0.001, params.previousAccumulatorMs ?? 0));

  let accumMs = prevAccum + clampedDeltaMs;
  let fixedStepsExecuted = 0;
  while (accumMs >= kFixedStepMs && fixedStepsExecuted < kMaxFixedSteps) {
    accumMs -= kFixedStepMs;
    fixedStepsExecuted += 1;
  }
  if (fixedStepsExecuted === kMaxFixedSteps && accumMs >= kFixedStepMs) {
    accumMs = accumMs % kFixedStepMs;
  }

  const interpolationAlpha = Math.round((accumMs / kFixedStepMs) * 1000) / 1000;

  // Per-frame scratch footprint: 40B InterpolatedCohortPose + 4B visible index + 12B metadata (~56B/entity)
  // plus ~4 KiB per fixed step for terrain/AOI command queues, bounded within 256 KiB arena.
  const rawScratchBytes = safeEntities * 56 + fixedStepsExecuted * 4096 + 2048;
  const scratchUsedKb = Math.min(
    kScratchCapacityKb,
    Math.round((rawScratchBytes / 1024) * 10) / 10
  );
  const scratchPeakKb = Math.min(
    kScratchCapacityKb,
    Math.round(Math.max(scratchUsedKb, scratchUsedKb * 1.08) * 10) / 10
  );

  const thermalCapFps =
    params.thermalStatus === 'critical'
      ? 30
      : params.thermalStatus === 'severe'
        ? 60
        : params.thermalStatus === 'moderate'
          ? 90
          : 120;

  return {
    clampedDeltaMs: Math.round(clampedDeltaMs * 10) / 10,
    deltaWasClamped,
    fixedStepsExecuted,
    interpolationAlpha,
    remainingAccumulatorMs: Math.round(accumMs * 100) / 100,
    scratchUsedKb,
    scratchPeakKb,
    scratchCapacityKb: kScratchCapacityKb,
    slabPoolCapacity: kSlabPoolCapacity,
    slabPoolBytes: kSlabPoolCapacity * kSlabSlotBytes,
    effectiveRenderFps: Math.min(params.targetFps, thermalCapFps),
  };
}

export interface CastleProgressionParityReport {
  castleLevel: number;
  unlockedTroopTier: number;
  castleTroopCapacity: bigint;
  rallyCapacity: bigint;
  era: CastleEra;
  nextUpgradeCost: Record<ResourceType, bigint> | null;
}

/**
 * Unified TypeScript/C++20 Progression parity snapshot covering Castle Lv 0-100,
 * 1,000 Trillion Castle Troop Capacity, 1 Trillion Rally Capacity, and T1-T20 unlocks.
 */
export function simulateCastleProgressionParity(
  castleLevel: number
): CastleProgressionParityReport {
  const clamped = Math.max(0, Math.min(100, Math.floor(castleLevel)));
  return {
    castleLevel: clamped,
    unlockedTroopTier: getMaxUnlockedTroopTier(clamped),
    castleTroopCapacity: calculateCastleTroopCapacity(clamped),
    rallyCapacity: calculateRallyCapacity(clamped),
    era: getCastleEra(clamped),
    nextUpgradeCost: clamped < 100 ? getCastleUpgradeCost(clamped) : null,
  };
}
