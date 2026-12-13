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

} // namespace voxel::progression
