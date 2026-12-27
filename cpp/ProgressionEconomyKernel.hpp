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
inline constexpr uint64_t kBaseRallyCapacity = 5'000ULL;
inline constexpr uint64_t kMaxRallyCapacity = 1'000'000'000'000ULL; // 1 Trillion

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

// Unified with src/game/troopTraining.ts: T1 at Lv.0, +1 tier every 5 levels up to T20 at Lv.95+
[[nodiscard]] constexpr uint8_t getUnlockedTroopTier(uint8_t castleLevel) noexcept {
    const uint8_t clamped = std::min<uint8_t>(castleLevel, kMaxCastleLevel);
    return std::min<uint8_t>(kMaxTroopTier, static_cast<uint8_t>(clamped / 5U + 1U));
}

// Exact Castle Lv 0..100 troop capacity curve matching src/game/math.ts (10,000 -> 1,000 Trillion)
[[nodiscard]] inline uint64_t calculateCastleTroopCapacity(uint8_t castleLevel) noexcept {
    const uint8_t clamped = std::min<uint8_t>(castleLevel, kMaxCastleLevel);
    if (clamped == 0U) {
        return kBaseCastleTroopCapacity;
    }
    if (clamped >= kMaxCastleLevel) {
        return kMaxCastleTroopCapacity;
    }
    const double t = static_cast<double>(clamped) / 100.0;
    const double growth = std::pow(t, 5.2);
    const double diff = static_cast<double>(kMaxCastleTroopCapacity - kBaseCastleTroopCapacity);
    const double raw = static_cast<double>(kBaseCastleTroopCapacity) + diff * growth;
    if (raw >= static_cast<double>(kMaxCastleTroopCapacity)) {
        return kMaxCastleTroopCapacity;
    }
    return static_cast<uint64_t>(std::floor(raw));
}

// Exact Clan Rally capacity curve matching src/game/math.ts (5,000 -> 1 Trillion)
[[nodiscard]] inline uint64_t calculateRallyCapacity(uint8_t castleLevel) noexcept {
    const uint8_t clamped = std::min<uint8_t>(castleLevel, kMaxCastleLevel);
    if (clamped == 0U) {
        return kBaseRallyCapacity;
    }
    if (clamped >= kMaxCastleLevel) {
        return kMaxRallyCapacity;
    }
    const double t = static_cast<double>(clamped) / 100.0;
    const double growth = std::pow(t, 4.8);
    const double diff = static_cast<double>(kMaxRallyCapacity - kBaseRallyCapacity);
    const double raw = static_cast<double>(kBaseRallyCapacity) + diff * growth;
    if (raw >= static_cast<double>(kMaxRallyCapacity)) {
        return kMaxRallyCapacity;
    }
    return static_cast<uint64_t>(std::floor(raw));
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

// ----------------------------------------------------------------------------
// 6-Resource Economy Wallet & Stateful Castle (Lv 0-100) + T1-T20 Progression
// Mirrors src/game/math.ts (getCastleUpgradeCost & getTroopTierInfo)
// ----------------------------------------------------------------------------
struct ResourceWallet6 final {
    uint64_t wood{0ULL};
    uint64_t steel{0ULL};
    uint64_t copper{0ULL};
    uint64_t diamond{0ULL};
    uint64_t grain{0ULL};
    uint64_t oil{0ULL};

    [[nodiscard]] constexpr bool canAfford(const ResourceWallet6& cost) const noexcept {
        return wood >= cost.wood && steel >= cost.steel && copper >= cost.copper &&
               diamond >= cost.diamond && grain >= cost.grain && oil >= cost.oil;
    }

    constexpr bool tryDeduct(const ResourceWallet6& cost) noexcept {
        if (!canAfford(cost)) {
            return false;
        }
        wood -= cost.wood;
        steel -= cost.steel;
        copper -= cost.copper;
        diamond -= cost.diamond;
        grain -= cost.grain;
        oil -= cost.oil;
        return true;
    }

    constexpr void credit(const ResourceWallet6& gain) noexcept {
        wood += gain.wood;
        steel += gain.steel;
        copper += gain.copper;
        diamond += gain.diamond;
        grain += gain.grain;
        oil += gain.oil;
    }
};

enum class TroopBranchCpp : uint8_t {
    Shieldbearer = 0,
    Shooter = 1,
    Bomber = 2,
};

struct TroopTierStatsCpp final {
    uint8_t tier{1U};
    TroopBranchCpp branch{TroopBranchCpp::Shieldbearer};
    uint64_t attack{0ULL};
    uint64_t defense{0ULL};
    uint64_t hp{0ULL};
    uint64_t powerPerUnit{0ULL};
    ResourceWallet6 unitCost{};
};

[[nodiscard]] constexpr ResourceWallet6 getCastleUpgradeCostCpp(uint8_t currentLevel) noexcept {
    const uint64_t nextLvl =
        static_cast<uint64_t>(std::min<uint8_t>(currentLevel, static_cast<uint8_t>(kMaxCastleLevel - 1U))) +
        1ULL;
    const uint64_t factor = nextLvl * nextLvl;
    return ResourceWallet6{
        .wood = factor * 2500ULL,
        .steel = factor * 1800ULL,
        .copper = factor * 1200ULL,
        .diamond = nextLvl * 50ULL,
        .grain = factor * 2000ULL,
        .oil = factor * 900ULL,
    };
}

[[nodiscard]] constexpr TroopTierStatsCpp getTroopTierInfoCpp(TroopBranchCpp branch,
                                                                uint8_t tier) noexcept {
    const uint8_t clampedTier = std::clamp<uint8_t>(tier, uint8_t{1U}, kMaxTroopTier);
    const uint64_t tierMult = 1ULL << (clampedTier - 1U);
    uint64_t baseAtk = 0ULL;
    uint64_t baseDef = 0ULL;
    uint64_t baseHp = 0ULL;
    switch (branch) {
        case TroopBranchCpp::Shieldbearer:
            baseAtk = 8ULL * tierMult;
            baseDef = 28ULL * tierMult;
            baseHp = 120ULL * tierMult;
            break;
        case TroopBranchCpp::Shooter:
            baseAtk = 32ULL * tierMult;
            baseDef = 12ULL * tierMult;
            baseHp = 55ULL * tierMult;
            break;
        case TroopBranchCpp::Bomber:
            baseAtk = 45ULL * tierMult;
            baseDef = 16ULL * tierMult;
            baseHp = 70ULL * tierMult;
            break;
    }
    const uint64_t powerPerUnit = (baseAtk * 3ULL + baseDef * 3ULL + baseHp) / 2ULL;
    const uint64_t costMult = 5ULL * tierMult;
    const ResourceWallet6 unitCost{
        .wood = costMult * 10ULL,
        .steel = (branch == TroopBranchCpp::Shieldbearer) ? (costMult * 15ULL) : (costMult * 8ULL),
        .copper = costMult * 6ULL,
        .diamond = (clampedTier > 10U) ? (static_cast<uint64_t>(clampedTier - 10U) * 10ULL) : 0ULL,
        .grain = costMult * 12ULL,
        .oil = (branch == TroopBranchCpp::Bomber) ? (costMult * 18ULL) : (costMult * 5ULL),
    };
    return TroopTierStatsCpp{
        .tier = clampedTier,
        .branch = branch,
        .attack = baseAtk,
        .defense = baseDef,
        .hp = baseHp,
        .powerPerUnit = powerPerUnit,
        .unitCost = unitCost,
    };
}

enum class ProgressionActionStatus : uint8_t {
    Ok = 0,
    MaxCastleLevelReached = 1,
    InvalidBatchCount = 2,
    InsufficientResources = 3,
    InvalidTroopTier = 4,
    TroopTierLockedByCastle = 5,
    GarrisonCapacityExceeded = 6,
};

class CastleProgressionEngine final {
  public:
    CastleProgressionEngine() noexcept = default;
    CastleProgressionEngine(uint8_t initialLevel, ResourceWallet6 initialWallet) noexcept
        : castleLevel(std::min<uint8_t>(initialLevel, kMaxCastleLevel)),
          wallet(initialWallet) {}

    [[nodiscard]] uint8_t getCastleLevel() const noexcept { return castleLevel; }
    [[nodiscard]] const ResourceWallet6& getWallet() const noexcept { return wallet; }
    [[nodiscard]] uint8_t getMaxUnlockedTier() const noexcept {
        return getUnlockedTroopTier(castleLevel);
    }
    [[nodiscard]] uint64_t getTroopCapacity() const noexcept {
        return calculateCastleTroopCapacity(castleLevel);
    }
    [[nodiscard]] uint64_t getRallyCapacity() const noexcept {
        return calculateRallyCapacity(castleLevel);
    }
    [[nodiscard]] uint64_t getTroopCount(TroopBranchCpp branch, uint8_t tier) const noexcept {
        if (tier < 1U || tier > kMaxTroopTier) {
            return 0ULL;
        }
        return garrison[static_cast<std::size_t>(branch)][static_cast<std::size_t>(tier - 1U)];
    }

    [[nodiscard]] u128 getTotalGarrison() const noexcept {
        u128 total = 0U;
        for (const auto& branchRow : garrison) {
            for (const uint64_t count : branchRow) {
                total += static_cast<u128>(count);
            }
        }
        return total;
    }

    void grantResources(const ResourceWallet6& gain) noexcept { wallet.credit(gain); }

    [[nodiscard]] ProgressionActionStatus upgradeCastleOne() noexcept {
        return upgradeCastleBatch(1U);
    }

    [[nodiscard]] ProgressionActionStatus upgradeCastleBatch(uint8_t levels) noexcept {
        if (levels == 0U || levels > kMaxCastleLevel) {
            return ProgressionActionStatus::InvalidBatchCount;
        }
        if (castleLevel >= kMaxCastleLevel ||
            static_cast<uint16_t>(castleLevel) + static_cast<uint16_t>(levels) >
                static_cast<uint16_t>(kMaxCastleLevel)) {
            return ProgressionActionStatus::MaxCastleLevelReached;
        }

        u128 sumWood = 0U;
        u128 sumSteel = 0U;
        u128 sumCopper = 0U;
        u128 sumDiamond = 0U;
        u128 sumGrain = 0U;
        u128 sumOil = 0U;

        for (uint8_t step = 0U; step < levels; ++step) {
            const ResourceWallet6 stepCost =
                getCastleUpgradeCostCpp(static_cast<uint8_t>(castleLevel + step));
            sumWood += stepCost.wood;
            sumSteel += stepCost.steel;
            sumCopper += stepCost.copper;
            sumDiamond += stepCost.diamond;
            sumGrain += stepCost.grain;
            sumOil += stepCost.oil;
        }

        if (static_cast<u128>(wallet.wood) < sumWood ||
            static_cast<u128>(wallet.steel) < sumSteel ||
            static_cast<u128>(wallet.copper) < sumCopper ||
            static_cast<u128>(wallet.diamond) < sumDiamond ||
            static_cast<u128>(wallet.grain) < sumGrain ||
            static_cast<u128>(wallet.oil) < sumOil) {
            return ProgressionActionStatus::InsufficientResources;
        }

        wallet.wood -= static_cast<uint64_t>(sumWood);
        wallet.steel -= static_cast<uint64_t>(sumSteel);
        wallet.copper -= static_cast<uint64_t>(sumCopper);
        wallet.diamond -= static_cast<uint64_t>(sumDiamond);
        wallet.grain -= static_cast<uint64_t>(sumGrain);
        wallet.oil -= static_cast<uint64_t>(sumOil);
        castleLevel = static_cast<uint8_t>(castleLevel + levels);
        return ProgressionActionStatus::Ok;
    }

    [[nodiscard]] ProgressionActionStatus trainTroops(TroopBranchCpp branch, uint8_t tier,
                                                        uint64_t count) noexcept {
        if (tier < 1U || tier > kMaxTroopTier) {
            return ProgressionActionStatus::InvalidTroopTier;
        }
        if (count == 0ULL) {
            return ProgressionActionStatus::InvalidBatchCount;
        }
        if (tier > getUnlockedTroopTier(castleLevel)) {
            return ProgressionActionStatus::TroopTierLockedByCastle;
        }
        const u128 currentGarrison = getTotalGarrison();
        const u128 cap = static_cast<u128>(calculateCastleTroopCapacity(castleLevel));
        if (currentGarrison + static_cast<u128>(count) > cap) {
            return ProgressionActionStatus::GarrisonCapacityExceeded;
        }

        const TroopTierStatsCpp stats = getTroopTierInfoCpp(branch, tier);
        const u128 qty = static_cast<u128>(count);
        const u128 reqWood = static_cast<u128>(stats.unitCost.wood) * qty;
        const u128 reqSteel = static_cast<u128>(stats.unitCost.steel) * qty;
        const u128 reqCopper = static_cast<u128>(stats.unitCost.copper) * qty;
        const u128 reqDiamond = static_cast<u128>(stats.unitCost.diamond) * qty;
        const u128 reqGrain = static_cast<u128>(stats.unitCost.grain) * qty;
        const u128 reqOil = static_cast<u128>(stats.unitCost.oil) * qty;

        if (static_cast<u128>(wallet.wood) < reqWood ||
            static_cast<u128>(wallet.steel) < reqSteel ||
            static_cast<u128>(wallet.copper) < reqCopper ||
            static_cast<u128>(wallet.diamond) < reqDiamond ||
            static_cast<u128>(wallet.grain) < reqGrain ||
            static_cast<u128>(wallet.oil) < reqOil) {
            return ProgressionActionStatus::InsufficientResources;
        }

        wallet.wood -= static_cast<uint64_t>(reqWood);
        wallet.steel -= static_cast<uint64_t>(reqSteel);
        wallet.copper -= static_cast<uint64_t>(reqCopper);
        wallet.diamond -= static_cast<uint64_t>(reqDiamond);
        wallet.grain -= static_cast<uint64_t>(reqGrain);
        wallet.oil -= static_cast<uint64_t>(reqOil);
        garrison[static_cast<std::size_t>(branch)][static_cast<std::size_t>(tier - 1U)] += count;
        return ProgressionActionStatus::Ok;
    }

  private:
    uint8_t castleLevel{0U};
    ResourceWallet6 wallet{};
    std::array<std::array<uint64_t, kMaxTroopTier>, 3U> garrison{};
};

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

// ----------------------------------------------------------------------------
// Deterministic Fixed-Point (10,000 bps) Secret Realm Delve & Auction Escrow (v1.6.3)
// Mirrors src/game/secretRealmsAuctionSystem.ts
// ----------------------------------------------------------------------------
struct SecretRealmDelveParams final {
    uint8_t cultivationRealmIndex{2U};
    uint8_t minRealmTierIndex{0U};
    uint16_t castleLevel{12U};
    uint16_t heroAttackBonusPct{50U};
    uint8_t totalFloors{5U};
    bool favoredWeatherMatched{false};
    uint64_t baseDifficultyPower{120'000ULL};
    uint64_t troopsCommitted{0ULL};
};

struct SecretRealmDelveOutcome final {
    u128 attackerPower{0U};
    u128 guardianPower{0U};
    uint8_t floorsCleared{0U};
    bool victory{false};
    uint64_t rewardSpiritStones{0ULL};
    uint64_t rewardCopper{0ULL};
    uint64_t rewardDiamonds{0ULL};
};

[[nodiscard]] inline SecretRealmDelveOutcome resolveSecretRealmDelveFixedPoint(
    const SecretRealmDelveParams& input) noexcept {
    const uint32_t safeRealm = static_cast<uint32_t>(std::min<uint8_t>(uint8_t{22U}, input.cultivationRealmIndex));
    const uint32_t safeCastle =
        static_cast<uint32_t>(std::clamp<uint16_t>(input.castleLevel, uint16_t{1U}, uint16_t{1000U}));
    const uint32_t heroAtkBps =
        std::min<uint32_t>(50'000U, static_cast<uint32_t>(input.heroAttackBonusPct) * 100U);
    const uint32_t weatherAlignmentBps = input.favoredWeatherMatched ? 11'200U : 10'000U;
    const u128 cultivationBps = static_cast<u128>(10'000U + safeRealm * 1'500U);
    const u128 castleBps = static_cast<u128>(10'000U + safeCastle * 150U);
    const u128 bps4 = static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL) *
                      static_cast<u128>(10'000ULL) * static_cast<u128>(10'000ULL);

    const u128 attackerPower =
        (static_cast<u128>(input.troopsCommitted) * 20U *
         static_cast<u128>(10'000U + heroAtkBps) * cultivationBps * castleBps *
         static_cast<u128>(weatherAlignmentBps)) /
        bps4;

    const uint8_t safeFloors = std::max<uint8_t>(uint8_t{1U}, input.totalFloors);
    const u128 guardianPower = static_cast<u128>(input.baseDifficultyPower);
    const u128 floorStep = guardianPower / static_cast<u128>(safeFloors);

    uint8_t floorsCleared = 0U;
    for (uint8_t i = 0U; i < safeFloors; ++i) {
        if (attackerPower >= floorStep * static_cast<u128>(i + 1U)) {
            ++floorsCleared;
        }
    }

    const bool victory = (floorsCleared == safeFloors);
    const u128 tierFactor = static_cast<u128>(input.minRealmTierIndex) + 1U;
    const u128 clearRatioBps =
        (static_cast<u128>(floorsCleared) * 10'000U) / static_cast<u128>(safeFloors);
    const u128 payoutMultBps = victory ? static_cast<u128>(13'000U) : ((clearRatioBps * 5'000U) / 10'000U);

    const uint64_t rewardSpiritStones =
        static_cast<uint64_t>((tierFactor * 350U * payoutMultBps) / 10'000U);
    const uint64_t rewardCopper =
        static_cast<uint64_t>((tierFactor * 4'500U * payoutMultBps) / 10'000U);
    const uint64_t rewardDiamonds =
        victory ? (15ULL + static_cast<uint64_t>(input.minRealmTierIndex) * 10ULL)
                : (static_cast<uint64_t>(floorsCleared) * 2ULL);

    return SecretRealmDelveOutcome{
        .attackerPower = attackerPower,
        .guardianPower = guardianPower,
        .floorsCleared = floorsCleared,
        .victory = victory,
        .rewardSpiritStones = rewardSpiritStones,
        .rewardCopper = rewardCopper,
        .rewardDiamonds = rewardDiamonds,
    };
}

struct AuctionEscrowSettlement final {
    uint64_t grossPrice{0ULL};
    uint64_t escrowLevy{0ULL};
    uint64_t netSellerProceeds{0ULL};
};

[[nodiscard]] constexpr AuctionEscrowSettlement computeAuctionEscrowSettlementFixedPoint(
    uint64_t grossPrice, bool sellerExemptFromLevy = false) noexcept {
    const uint64_t levyBps = sellerExemptFromLevy ? 0ULL : 500ULL;
    const uint64_t escrowLevy =
        static_cast<uint64_t>((static_cast<u128>(grossPrice) * static_cast<u128>(levyBps)) / 10'000U);
    return AuctionEscrowSettlement{
        .grossPrice = grossPrice,
        .escrowLevy = escrowLevy,
        .netSellerProceeds = grossPrice - escrowLevy,
    };
}

} // namespace voxel::progression
