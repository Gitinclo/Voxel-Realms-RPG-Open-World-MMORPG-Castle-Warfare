// SPDX-License-Identifier: Apache-2.0
// ProgressionEconomyKernel.hpp - C++20 Exact 128-Bit Progression, Economy, Hero & Leaderboard Kernel
// Mirrors TypeScript BigInt math in src/game/math.ts for 100% cross-platform Android/Server parity.

#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

namespace voxel::progression {

inline constexpr uint8_t kMaxCastleLevel = 100U;
inline constexpr uint8_t kMaxTroopTier = 20U;
inline constexpr uint64_t kBaseCastleTroopCapacity = 10'000ULL;
inline constexpr uint64_t kMaxCastleTroopCapacity = 1'000'000'000'000'000ULL; // 1,000 Trillion

enum class HeroRarity : uint8_t {
    Common = 0,
    Rare = 1,
    Epic = 2,
    Legendary = 3,
    Mythic = 4,
    Divine = 5,
};

[[nodiscard]] constexpr uint32_t getHeroRarityPowerMultiplier(HeroRarity rarity) noexcept {
    switch (rarity) {
        case HeroRarity::Common:
            return 1U;
        case HeroRarity::Rare:
            return 2U;
        case HeroRarity::Epic:
            return 4U;
        case HeroRarity::Legendary:
            return 8U;
        case HeroRarity::Mythic:
            return 18U;
        case HeroRarity::Divine:
            return 40U;
    }
    return 1U;
}

[[nodiscard]] constexpr uint32_t getCastleEraMultiplier(uint8_t castleLevel) noexcept {
    if (castleLevel < 10U) return 1U;
    if (castleLevel < 20U) return 5U;
    if (castleLevel < 30U) return 12U;
    if (castleLevel < 40U) return 20U;
    if (castleLevel < 50U) return 32U;
    if (castleLevel < 60U) return 45U;
    if (castleLevel < 70U) return 60U;
    if (castleLevel < 80U) return 75U;
    if (castleLevel < 90U) return 90U;
    return 100U;
}

[[nodiscard]] constexpr uint8_t getUnlockedTroopTier(uint8_t castleLevel) noexcept {
    const uint8_t era = static_cast<uint8_t>(std::min<uint8_t>(castleLevel, kMaxCastleLevel) / 10U);
    return static_cast<uint8_t>(std::min<uint8_t>(kMaxTroopTier, static_cast<uint8_t>((era + 1U) * 2U)));
}

// Exact Castle Lv 0..100 troop capacity curve matching src/game/math.ts (10,000 -> 1,000 Trillion)
[[nodiscard]] inline uint64_t calculateCastleTroopCapacity(uint8_t castleLevel) noexcept {
    if (castleLevel == 0U) {
        return kBaseCastleTroopCapacity;
    }
    if (castleLevel >= kMaxCastleLevel) {
        return kMaxCastleTroopCapacity;
    }
    const double exponent = 4.0 + (11.0 * static_cast<double>(castleLevel)) / 100.0;
    const double raw = std::pow(10.0, exponent);
    if (raw >= static_cast<double>(kMaxCastleTroopCapacity)) {
        return kMaxCastleTroopCapacity;
    }
    return static_cast<uint64_t>(std::llround(raw));
}

// T1..T20 single-unit power rating (1.25^(tier-1), floored, min 1)
[[nodiscard]] inline uint64_t getTroopTierUnitPower(uint8_t tier) noexcept {
    const uint8_t clamped = std::clamp<uint8_t>(tier, uint8_t{1U}, kMaxTroopTier);
    const double p = std::pow(1.25, static_cast<double>(clamped - 1U));
    return std::max<uint64_t>(1ULL, static_cast<uint64_t>(std::floor(p)));
}

// Exact 128-bit power rating avoiding float64 overflow above 2^53
#if defined(__SIZEOF_INT128__)
__extension__ typedef unsigned __int128 u128;
#else
using u128 = uint64_t;
#endif

struct TroopStack final {
    uint8_t tier{1U};
    uint64_t count{0ULL};
};

[[nodiscard]] inline u128 calculateMultiplicativePowerRating(
    const std::vector<TroopStack>& stacks, uint8_t castleLevel, HeroRarity highestRarity,
    uint8_t heroStars, uint8_t researchLevel) noexcept {
    u128 baseTroopPower = 0U;
    for (const auto& s : stacks) {
        if (s.count == 0ULL) {
            continue;
        }
        baseTroopPower += static_cast<u128>(s.count) * static_cast<u128>(getTroopTierUnitPower(s.tier));
    }
    if (baseTroopPower == 0U) {
        baseTroopPower = static_cast<u128>(castleLevel) * 50'000U + 10'000U;
    }
    const u128 castleMult = getCastleEraMultiplier(castleLevel);
    const u128 heroMult =
        static_cast<u128>(getHeroRarityPowerMultiplier(highestRarity)) + static_cast<u128>(heroStars);
    const u128 researchMult =
        static_cast<u128>(std::clamp<uint32_t>(static_cast<uint32_t>(researchLevel / 4U) + 1U, 1U, 5U));
    return baseTroopPower * castleMult * heroMult * researchMult;
}

// Deterministic Pity-Protected Hero Rarity Roll (Guarantees Legendary @ 30, Divine @ 80)
[[nodiscard]] constexpr HeroRarity rollHeroRarityDeterministic(uint32_t seedHash,
                                                               uint32_t pityCounter) noexcept {
    if (pityCounter >= 80U) {
        return HeroRarity::Divine;
    }
    if (pityCounter >= 30U && (pityCounter % 30U == 0U)) {
        return HeroRarity::Legendary;
    }
    const uint32_t roll = seedHash % 10'000U;
    if (roll < 150U) return HeroRarity::Divine;    // 1.5%
    if (roll < 650U) return HeroRarity::Mythic;    // 5.0%
    if (roll < 1850U) return HeroRarity::Legendary; // 12.0%
    if (roll < 4350U) return HeroRarity::Epic;      // 25.0%
    if (roll < 7500U) return HeroRarity::Rare;      // 31.5%
    return HeroRarity::Common;                      // 25.0%
}

// Open-World Resource Node Depletion & Weather-Scaled Harvest Yield
struct ResourceGatheringNode final {
    uint8_t level{1U}; // 1..10
    uint64_t totalCapacity{50'000ULL};
    uint64_t remainingCapacity{50'000ULL};
    uint64_t assignedTroops{0ULL};
};

[[nodiscard]] inline uint64_t harvestResourceNode(ResourceGatheringNode& node, float elapsedSec,
                                                  float weatherYieldMult) noexcept {
    if (node.assignedTroops == 0ULL || node.remainingCapacity == 0ULL || elapsedSec <= 0.0F) {
        return 0ULL;
    }
    const double baseRatePerSec =
        static_cast<double>(node.level) * 250.0 + std::min(50'000.0, static_cast<double>(node.assignedTroops) * 0.25);
    const uint64_t desired = static_cast<uint64_t>(
        std::floor(baseRatePerSec * static_cast<double>(elapsedSec) * std::max(0.25, static_cast<double>(weatherYieldMult))));
    const uint64_t harvested = std::min(node.remainingCapacity, desired);
    node.remainingCapacity -= harvested;
    return harvested;
}

// Deterministic Global Leaderboard Ranking Entry & Comparator
struct LeaderboardRecord final {
    std::string commanderId;
    u128 powerRating{0U};
    uint8_t castleLevel{0U};
    uint32_t monstersSlain{0U};
};

enum class LeaderboardSortMetric : uint8_t {
    Power = 0,
    CastleLevel = 1,
    MonstersSlain = 2,
};

inline void rankLeaderboard(std::vector<LeaderboardRecord>& records,
                            LeaderboardSortMetric metric) {
    std::stable_sort(records.begin(), records.end(),
                     [metric](const LeaderboardRecord& a, const LeaderboardRecord& b) noexcept {
                         if (metric == LeaderboardSortMetric::CastleLevel) {
                             if (a.castleLevel != b.castleLevel) return a.castleLevel > b.castleLevel;
                         } else if (metric == LeaderboardSortMetric::MonstersSlain) {
                             if (a.monstersSlain != b.monstersSlain) return a.monstersSlain > b.monstersSlain;
                         }
                         if (a.powerRating != b.powerRating) return a.powerRating > b.powerRating;
                         return a.commanderId < b.commanderId;
                     });
}

// ----------------------------------------------------------------------------
// Deterministic Fixed-Point (10,000 bps) Guild War Rally & Spirit Beacon Parity
// Mirrors src/game/guildWarSystem.ts (resolveGuildWarRallyEncounter & beacon score)
// ----------------------------------------------------------------------------
enum class GuildWarWeather : uint8_t {
    Clear = 0,
    Rain = 1,
    Snow = 2,
    Storm = 3,
};

struct GuildWarRallyParams final {
    uint16_t targetLevel{1U};
    uint16_t castleLevel{1U};
    bool isWorldBoss{false};
    bool isRallyMode{false};
    GuildWarWeather weather{GuildWarWeather::Clear};
    uint16_t heroAttackBonusPct{50U};
    uint16_t heroDefenseBonusPct{50U};
    uint16_t vipRallyBonusPct{0U};
    uint64_t shieldbearersCommitted{0ULL};
    uint64_t shootersCommitted{0ULL};
    uint64_t bombersCommitted{0ULL};
};

struct GuildWarRallyOutcome final {
    u128 effectivePower{0U};
    u128 targetPower{0U};
    u128 bossDamage{0U};
    bool victory{false};
    uint32_t warScoreDelta{0U};
    uint64_t shieldLoss{0ULL};
    uint64_t shooterLoss{0ULL};
    uint64_t bomberLoss{0ULL};
};

[[nodiscard]] constexpr uint32_t computeSpiritBeaconCaptureScore(uint8_t tier) noexcept {
    const uint32_t safeTier = static_cast<uint32_t>(std::clamp<uint8_t>(tier, uint8_t{1U}, uint8_t{10U}));
    return 80U + safeTier * 30U;
}

[[nodiscard]] inline GuildWarRallyOutcome resolveGuildWarRallyFixedPoint(
    const GuildWarRallyParams& input) noexcept {
    const uint32_t safeLevel =
        static_cast<uint32_t>(std::clamp<uint16_t>(input.targetLevel, uint16_t{1U}, uint16_t{1000U}));
    const uint32_t safeCastle =
        static_cast<uint32_t>(std::clamp<uint16_t>(input.castleLevel, uint16_t{1U}, uint16_t{200U}));
    const uint32_t clampedAtk = std::min<uint32_t>(500U, static_cast<uint32_t>(input.heroAttackBonusPct));
    const uint32_t clampedDef = std::min<uint32_t>(500U, static_cast<uint32_t>(input.heroDefenseBonusPct));
    const uint32_t clampedVip = std::min<uint32_t>(200U, static_cast<uint32_t>(input.vipRallyBonusPct));

    const u128 heroAtkBps = static_cast<u128>(10'000U + clampedAtk * 100U);
    const u128 heroDefBps = static_cast<u128>(10'000U + clampedDef * 100U);
    const u128 vipRallyBps = static_cast<u128>(10'000U + clampedVip * 100U);
    const u128 rallyMultBps = input.isRallyMode ? static_cast<u128>(22'500U) : static_cast<u128>(10'000U);

    u128 shieldBps = 10'000U;
    u128 shooterBps = 10'000U;
    u128 bomberBps = 10'000U;
    switch (input.weather) {
        case GuildWarWeather::Storm:
            shieldBps = 10'500U;
            shooterBps = 8'800U;
            bomberBps = 11'200U;
            break;
        case GuildWarWeather::Snow:
            shieldBps = 11'000U;
            shooterBps = 9'200U;
            bomberBps = 9'400U;
            break;
        case GuildWarWeather::Rain:
            shieldBps = 10'200U;
            shooterBps = 9'500U;
            bomberBps = 10'400U;
            break;
        case GuildWarWeather::Clear:
            break;
    }

    const u128 shieldScore = (static_cast<u128>(input.shieldbearersCommitted) * 120U * shieldBps) / 10'000U;
    const u128 shooterScore = (static_cast<u128>(input.shootersCommitted) * 145U * shooterBps) / 10'000U;
    const u128 bomberScore = (static_cast<u128>(input.bombersCommitted) * 175U * bomberBps) / 10'000U;
    const u128 baseArmyPower = shieldScore + shooterScore + bomberScore;

    const u128 castleScaleBps = static_cast<u128>(10'000U + safeCastle * 150U);
    const u128 bps4 = static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL) *
                      static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL);
    const u128 effectivePower =
        (baseArmyPower * rallyMultBps * heroAtkBps * vipRallyBps * castleScaleBps) / bps4;

    const u128 bossBase = input.isWorldBoss ? static_cast<u128>(420'000U) : static_cast<u128>(85'000U);
    const u128 lvl = static_cast<u128>(safeLevel);
    const u128 targetPower = bossBase + lvl * lvl * (input.isWorldBoss ? 480U : 120U);

    const bool victory = effectivePower >= targetPower;
    const u128 damageCap = targetPower * 3U;
    const u128 bossDamage = effectivePower > damageCap ? damageCap : effectivePower;

    const u128 rawLossBps = victory ? 800U : 2400U;
    const u128 mitigatedLossBps = (rawLossBps * 10'000U) / heroDefBps;
    const u128 clampedLossBps =
        mitigatedLossBps < 200U ? 200U : (mitigatedLossBps > 3500U ? 3500U : mitigatedLossBps);

    const uint64_t shieldLoss =
        static_cast<uint64_t>((static_cast<u128>(input.shieldbearersCommitted) * clampedLossBps) / 10'000U);
    const uint64_t shooterLoss =
        static_cast<uint64_t>((static_cast<u128>(input.shootersCommitted) * clampedLossBps) / 10'000U);
    const uint64_t bomberLoss =
        static_cast<uint64_t>((static_cast<u128>(input.bombersCommitted) * clampedLossBps) / 10'000U);

    const uint32_t warScoreDelta =
        victory ? ((input.isWorldBoss ? 220U : 90U) + (input.isRallyMode ? 45U : 0U)) : 15U;

    return GuildWarRallyOutcome{
        .effectivePower = effectivePower,
        .targetPower = targetPower,
        .bossDamage = bossDamage,
        .victory = victory,
        .warScoreDelta = warScoreDelta,
        .shieldLoss = shieldLoss,
        .shooterLoss = shooterLoss,
        .bomberLoss = bomberLoss,
    };
}

// ----------------------------------------------------------------------------
// Deterministic Fixed-Point (10,000 bps) Biome Dungeon Raid & PvP Arena ELO (v1.6.2)
// Mirrors src/game/dungeonArenaSystem.ts (computeFixedPointEloDelta & resolveBiomeDungeonRaid)
// ----------------------------------------------------------------------------
[[nodiscard]] constexpr int32_t computePvpEloDeltaFixedPoint(
    int32_t playerElo, int32_t opponentElo, bool victory, bool isSkirmish3v3) noexcept {
    const int32_t kFactor = isSkirmish3v3 ? 40 : 32;
    const int32_t diff = std::clamp<int32_t>(opponentElo - playerElo, -400, 400);
    const int32_t expectedBps = std::clamp<int32_t>(5000 - diff * 10, 1000, 9000);
    const int32_t actualBps = victory ? 10'000 : 0;
    const int32_t rawDelta = ((actualBps - expectedBps) * kFactor) / 10'000;
    if (victory) {
        return std::max<int32_t>(6, rawDelta);
    }
    return std::min<int32_t>(-5, rawDelta);
}

struct BiomeDungeonRaidParams final {
    uint16_t recommendedLevel{25U};
    uint16_t castleLevel{1U};
    uint8_t partySize{1U};
    uint8_t totalPhases{3U};
    uint16_t heroAttackBonusPct{50U};
    bool favoredWeatherMatched{false};
    uint64_t baseBossPower{180'000ULL};
    uint64_t shieldbearersCommitted{0ULL};
    uint64_t shootersCommitted{0ULL};
    uint64_t bombersCommitted{0ULL};
};

struct BiomeDungeonRaidOutcome final {
    u128 attackerPower{0U};
    u128 bossPower{0U};
    uint8_t phasesCleared{0U};
    bool victory{false};
    uint64_t lootDiamonds{0ULL};
    uint32_t warScoreDelta{0U};
};

[[nodiscard]] inline BiomeDungeonRaidOutcome resolveBiomeDungeonRaidFixedPoint(
    const BiomeDungeonRaidParams& input) noexcept {
    const uint32_t safeCastle =
        static_cast<uint32_t>(std::clamp<uint16_t>(input.castleLevel, uint16_t{1U}, uint16_t{1000U}));
    const uint32_t heroAtkBps =
        std::min<uint32_t>(50'000U, static_cast<uint32_t>(input.heroAttackBonusPct) * 100U);
    const uint32_t safeParty = input.partySize >= 4U ? 4U : (input.partySize >= 2U ? 2U : 1U);
    const uint32_t partySynergyBps =
        safeParty == 4U ? 13'500U : (safeParty == 2U ? 11'500U : 10'000U);
    const uint32_t weatherAlignmentBps = input.favoredWeatherMatched ? 11'000U : 10'000U;

    const u128 baseTroopPower =
        static_cast<u128>(input.shieldbearersCommitted) * 16U +
        static_cast<u128>(input.shootersCommitted) * 22U +
        static_cast<u128>(input.bombersCommitted) * 28U;
    const u128 castleMultiplierBps = static_cast<u128>(10'000U + safeCastle * 180U);
    const u128 bps4 = static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL) *
                      static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL);

    const u128 attackerPower =
        (baseTroopPower * static_cast<u128>(10'000U + heroAtkBps) *
         static_cast<u128>(partySynergyBps) * castleMultiplierBps *
         static_cast<u128>(weatherAlignmentBps)) /
        bps4;

    const uint8_t safePhases = std::max<uint8_t>(uint8_t{1U}, input.totalPhases);
    const u128 bossPower = static_cast<u128>(input.baseBossPower);
    const u128 phaseThreshold = bossPower / static_cast<u128>(safePhases);

    uint8_t phasesCleared = 0U;
    for (uint8_t i = 0U; i < safePhases; ++i) {
        if (attackerPower >= phaseThreshold * static_cast<u128>(i + 1U)) {
            ++phasesCleared;
        }
    }

    const bool victory = (phasesCleared == safePhases);
    const uint64_t lootDiamonds =
        victory
            ? (12ULL + static_cast<uint64_t>(input.recommendedLevel) + static_cast<uint64_t>(safeParty) * 6ULL)
            : (static_cast<uint64_t>(phasesCleared) * 2ULL);
    const uint32_t warScoreDelta =
        victory
            ? (60U + static_cast<uint32_t>(input.recommendedLevel) * 2U + safeParty * 15U)
            : (static_cast<uint32_t>(phasesCleared) * 10U);

    return BiomeDungeonRaidOutcome{
        .attackerPower = attackerPower,
        .bossPower = bossPower,
        .phasesCleared = phasesCleared,
        .victory = victory,
        .lootDiamonds = lootDiamonds,
        .warScoreDelta = warScoreDelta,
    };
}

} // namespace voxel::progression
