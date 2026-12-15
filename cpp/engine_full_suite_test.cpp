// SPDX-License-Identifier: Apache-2.0
// engine_full_suite_test.cpp - Native C++20 Verification Suite for Core Engine, Networking,
// Android Vulkan HDR10+, and Progression/Economy/Leaderboard Systems.

#include "AndroidHdr10Renderer.hpp"
#include "AndroidJniBridge.hpp"
#include "ProgressionEconomyKernel.hpp"
#include "VoxelEngineCore.hpp"
#include "VoxelNetFramework.hpp"

#include <cmath>
#include <cstdint>
#include <iostream>
#include <vector>

namespace {

int fail(const char* message) {
    std::cerr << "[FAIL] " << message << '\n';
    return 1;
}

} // namespace

int main() {
    using namespace voxel::engine;
    using namespace voxel::net;
    using namespace voxel::render::android_hdr10;
    using namespace voxel::progression;

    // ------------------------------------------------------------------------
    // 1. Massive Concurrent Multiplayer & Troop Movement Simulation (10,000+ Entities)
    // ------------------------------------------------------------------------
    AuthoritativeWorldSimulator sim(10'500U);
    constexpr std::size_t kSimulatedCohorts = 10'000U;
    for (std::size_t i = 0U; i < kSimulatedCohorts; ++i) {
        const float px = static_cast<float>(static_cast<int32_t>(i % 100U) - 50) * 6.0F;
        const float pz = static_cast<float>(static_cast<int32_t>(i / 100U) - 50) * 6.0F;
        sim.mutableCohorts().spawnCohort(
            static_cast<uint32_t>(i + 1U), static_cast<uint32_t>((i % 2500U) + 1U), px, pz,
            px + 18.0F, pz - 12.0F, 10'000'000ULL, static_cast<uint8_t>((i % 20U) + 1U),
            static_cast<TroopBranch>(i % 3U));
    }

    const SimulationTickMetrics tick1 = sim.stepFixedTick(kFixedSimDtSec);
    if (tick1.totalSimulatedEntities != kSimulatedCohorts) {
        return fail("Expected 10,000 simulated concurrent entities");
    }
    if (tick1.movedEntitiesThisTick != kSimulatedCohorts) {
        return fail("Expected all 10,000 marching cohorts to advance on tick 1");
    }
    if (tick1.activeAoiCells < 25U) {
        return fail("Expected Spatial AOI Grid to partition world across multiple cells");
    }

    // ------------------------------------------------------------------------
    // 2. Spatial AOI Filtering, Bitmasked Delta Compression & ACK Reliability
    // ------------------------------------------------------------------------
    std::vector<std::size_t> localInterest;
    sim.getAoiGrid().queryNeighborhood(0.0F, 0.0F, 1, localInterest);
    if (localInterest.empty() || localInterest.size() >= kSimulatedCohorts) {
        return fail("AOI neighborhood query must return a strict local subset of 10,000 cohorts");
    }

    SequenceAckTracker tracker;
    tracker.onPacketReceived(100U);
    tracker.onPacketReceived(101U);
    tracker.onPacketReceived(103U); // Packet 102 delayed
    if (!tracker.isAcked(100U) || !tracker.isAcked(101U) || tracker.isAcked(102U) ||
        !tracker.isAcked(103U)) {
        return fail("SequenceAckTracker sliding bitfield mismatch before out-of-order recovery");
    }
    tracker.onPacketReceived(102U);
    if (!tracker.isAcked(102U)) {
        return fail("SequenceAckTracker failed to mark late-arriving packet 102 as ACKed");
    }

    // Compare full snapshot vs position-only delta payload size
    const std::vector<uint8_t> fullPkt = encodeAoiDeltaFrame(
        sim.getCohorts(), localInterest, 1U, tracker.getLatestRemoteSeq(),
        tracker.getAckBitfield(), true);

    sim.mutableCohorts().clearDirtyFlags();
    for (const std::size_t idx : localInterest) {
        sim.mutableCohorts().dirtyMask[idx] = static_cast<uint8_t>(CohortDirtyBit::Position);
    }
    const std::vector<uint8_t> deltaPkt = encodeAoiDeltaFrame(
        sim.getCohorts(), localInterest, 2U, tracker.getLatestRemoteSeq(),
        tracker.getAckBitfield(), false);

    if (deltaPkt.size() >= fullPkt.size()) {
        return fail("Bitmasked delta packet must be strictly smaller than full snapshot");
    }

    const auto decoded = decodeAoiDeltaFrame(deltaPkt);
    if (!decoded.has_value() || decoded->deltas.size() != localInterest.size()) {
        return fail("Failed to decode AOI bitmasked delta packet");
    }

    const float origX = sim.getCohorts().posX[localInterest[0]];
    const float decX = dequantizeCoordMeters(decoded->deltas[0].pos.x);
    if (std::abs(origX - decX) > 0.02F) {
        return fail("Quantized coordinate round-trip error exceeded 0.02m tolerance");
    }

    // ------------------------------------------------------------------------
    // 3. Vulkan 1.3 HDR10+ (Rec.2020 / SMPTE ST 2084 PQ / ST 2094-40) & Android ADPF
    // ------------------------------------------------------------------------
    const float pqLow = linearNitsToSt2084Pq(100.0F);
    const float pqMid = linearNitsToSt2084Pq(1000.0F);
    const float pqHigh = linearNitsToSt2084Pq(4000.0F);
    if (!(pqLow > 0.4F && pqMid > pqLow && pqHigh > pqMid && pqHigh <= 1.0F)) {
        return fail("SMPTE ST 2084 PQ EOTF curve must be strictly monotonic in (0, 1]");
    }

    const Hdr10PlusDynamicMetadata meta = buildDynamicFrameMetadata(2400.0F, 480.0F, 2400.0F, 42U);
    const RgbFloat mapped = toneMapAcesHdr10Plus(RgbFloat{2.2F, 1.5F, 0.4F}, meta);
    if (!(mapped.r > 0.0F && mapped.r <= 1.0F && mapped.g > 0.0F && mapped.b > 0.0F)) {
        return fail("ACES HDR10+ Rec.2020 tone mapper produced out-of-range PQ channel");
    }

    const AndroidRenderQualityPolicy nominalPolicy =
        evaluateAndroidThermalPolicy(AndroidThermalStatus::None, true, false);
    const AndroidRenderQualityPolicy criticalPolicy =
        evaluateAndroidThermalPolicy(AndroidThermalStatus::Critical, true, true);
    if (nominalPolicy.colorSpace != ColorSpaceMode::Hdr10PlusDynamicMeta ||
        nominalPolicy.targetFps != 120U || criticalPolicy.targetFps != 30U ||
        criticalPolicy.maxInstancedTroops >= nominalPolicy.maxInstancedTroops) {
        return fail("Android ADPF thermal quality policy mismatch");
    }

    // ------------------------------------------------------------------------
    // 4. Castle 0..100, T1..T20 Capacity Scaling, Hero Rarity, Gathering & Leaderboard
    // ------------------------------------------------------------------------
    if (calculateCastleTroopCapacity(0U) != 10'000ULL) {
        return fail("Castle Lv 0 capacity must be 10,000");
    }
    if (calculateCastleTroopCapacity(100U) != 1'000'000'000'000'000ULL) {
        return fail("Castle Lv 100 capacity must be exactly 1,000 Trillion");
    }
    if (getUnlockedTroopTier(100U) != 20U || getTroopTierUnitPower(20U) <= getTroopTierUnitPower(1U)) {
        return fail("T20 unlock or tier power scaling mismatch");
    }

    const u128 sovereignPower = calculateMultiplicativePowerRating(
        std::vector<TroopStack>{{20U, 500'000'000'000ULL}}, 100U, HeroRarity::Divine, 5U, 20U);
    if (sovereignPower <= static_cast<u128>(500'000'000'000ULL)) {
        return fail("128-bit multiplicative power rating calculation underflowed");
    }

    if (rollHeroRarityDeterministic(9999U, 80U) != HeroRarity::Divine) {
        return fail("Hero summoning pity guarantee at 80 pulls must yield Divine rarity");
    }

    ResourceGatheringNode node{10U, 100'000ULL, 100'000ULL, 50'000ULL};
    const uint64_t gathered = harvestResourceNode(node, 10.0F, 1.5F);
    if (gathered == 0ULL || node.remainingCapacity != (100'000ULL - gathered)) {
        return fail("Resource node harvest did not deduct remaining capacity accurately");
    }

    std::vector<LeaderboardRecord> board = {
        {"cmdr-beta", 900'000U, 45U, 120U},
        {"cmdr-alpha", sovereignPower, 100U, 880U},
        {"cmdr-gamma", 12'000'000U, 72U, 410U},
    };
    rankLeaderboard(board, LeaderboardSortMetric::Power);
    if (board[0].commanderId != "cmdr-alpha" || board[1].commanderId != "cmdr-gamma") {
        return fail("Global leaderboard ranking comparator failed");
    }

    // ------------------------------------------------------------------------
    // 5. Android NDK JNI Lifecycle Bridge (Thermal ADPF + Trim Memory + Delta Frame)
    // ------------------------------------------------------------------------
    voxel::android_jni::AndroidEngineSession session(1024U);
    const std::size_t cIdx = session.spawnTroopCohort(
        77U, 1U, 0.0F, 0.0F, 32.0F, 16.0F, 250'000ULL, 12U, TroopBranch::Shieldbearer);
    if (!session.submitTroopCommand(cIdx, 64.0F, 24.0F, FormationType::WedgeCharge)) {
        return fail("AndroidEngineSession failed to accept valid troop move command");
    }
    std::vector<uint8_t> jniFrame;
    const std::size_t frameBytes =
        session.stepSimulationAndEncodeDelta(0.0F, 0.0F, 2, false, jniFrame);
    session.onThermalStatusChanged(3U, true); // Severe
    session.onTrimMemory(15U);                // TRIM_MEMORY_RUNNING_CRITICAL
    const auto snap = session.getTelemetrySnapshot();
    if (frameBytes == 0U || snap.activeCohorts != 1U || snap.targetFps != 30U ||
        snap.renderScale >= 0.70F) {
        return fail("AndroidEngineSession telemetry or trim-memory scaling mismatch");
    }

    // Verify hostile/oversized JNI allocation & AOI radius inputs are clamped safely
    voxel::android_jni::AndroidEngineSession boundedSession(999'999'999U);
    std::vector<uint8_t> clampedFrame;
    const std::size_t clampedBytes =
        boundedSession.stepSimulationAndEncodeDelta(0.0F, 0.0F, 9999, false, clampedFrame);
    if (clampedBytes == 0U || boundedSession.getTelemetrySnapshot().activeCohorts != 0U) {
        return fail("Bounded AndroidEngineSession failed oversized cohort/AOI clamping test");
    }

    // ------------------------------------------------------------------------
    // 6. Android Native Anti-Juice-Jacking USB Guard (Charge-Only vs Data/ADB/HID)
    // ------------------------------------------------------------------------
    using namespace voxel::security::usb_guard;
    const auto safeWallPlug = session.onUsbStateChanged(UsbPortTelemetry{
        .isUsbConnected = true,
        .isDataConfigured = false,
        .isTrustedHost = false,
        .activeFunctionMask = static_cast<uint32_t>(UsbFunctionBit::ChargeOnly),
        .rapidFlaps15s = 0U,
    });
    if (safeWallPlug.shouldLockSession || safeWallPlug.action != UsbGuardAction::WarnUntrustedPort) {
        return fail("Untrusted charge-only port should warn without forcing immediate lock");
    }

    const auto riggedAdbCable = session.onUsbStateChanged(UsbPortTelemetry{
        .isUsbConnected = true,
        .isDataConfigured = true,
        .isTrustedHost = false,
        .activeFunctionMask = static_cast<uint32_t>(UsbFunctionBit::AdbDebugging) |
                              static_cast<uint32_t>(UsbFunctionBit::ExternalHid),
        .rapidFlaps15s = 5U,
    });
    if (!riggedAdbCable.shouldLockSession || !riggedAdbCable.shouldRevokeSession ||
        riggedAdbCable.action != UsbGuardAction::RevokeSessionImmediately ||
        !session.isChargeSafeLocked()) {
        return fail("Rigged untrusted ADB/HID USB cable must trigger immediate session revoke + lock");
    }
    session.unlockChargeSafeSession();
    if (session.isChargeSafeLocked()) {
        return fail("unlockChargeSafeSession failed to clear Charge-Safe Lock");
    }

    // ------------------------------------------------------------------------
    // 7. Guild War Fixed-Point Rally & Spirit Beacon Capture Parity (v1.6.1)
    // ------------------------------------------------------------------------
    const GuildWarRallyOutcome rallyWin = resolveGuildWarRallyFixedPoint(GuildWarRallyParams{
        .targetLevel = 80U,
        .castleLevel = 30U,
        .isWorldBoss = true,
        .isRallyMode = true,
        .weather = GuildWarWeather::Clear,
        .heroAttackBonusPct = 80U,
        .heroDefenseBonusPct = 100U,
        .vipRallyBonusPct = 20U,
        .shieldbearersCommitted = 8'000ULL,
        .shootersCommitted = 8'000ULL,
        .bombersCommitted = 8'000ULL,
    });
    if (!rallyWin.victory || rallyWin.warScoreDelta != 265U || rallyWin.shieldLoss != 320ULL ||
        rallyWin.targetPower != static_cast<u128>(420'000ULL + 80ULL * 80ULL * 480ULL)) {
        return fail("Guild War fixed-point rally victory parity mismatch");
    }
    if (computeSpiritBeaconCaptureScore(4U) != 200U || computeSpiritBeaconCaptureScore(2U) != 140U) {
        return fail("Spirit Beacon capture war score formula mismatch");
    }

    // ------------------------------------------------------------------------
    // 8. Biome Dungeon Raid & PvP Arena Fixed-Point ELO Parity (v1.6.2)
    // ------------------------------------------------------------------------
    if (computePvpEloDeltaFixedPoint(1400, 1400, true, false) != 16 ||
        computePvpEloDeltaFixedPoint(1400, 1400, false, false) != -16 ||
        computePvpEloDeltaFixedPoint(1200, 1600, true, true) != 36 ||
        computePvpEloDeltaFixedPoint(2200, 1200, true, false) != 6) {
        return fail("PvP Arena fixed-point ELO delta parity mismatch");
    }

    const BiomeDungeonRaidOutcome raidClear = resolveBiomeDungeonRaidFixedPoint(BiomeDungeonRaidParams{
        .recommendedLevel = 25U,
        .castleLevel = 30U,
        .partySize = 4U,
        .totalPhases = 3U,
        .heroAttackBonusPct = 60U,
        .favoredWeatherMatched = true,
        .baseBossPower = 180'000ULL,
        .shieldbearersCommitted = 1'000ULL,
        .shootersCommitted = 1'000ULL,
        .bombersCommitted = 1'000ULL,
    });
    if (!raidClear.victory || raidClear.phasesCleared != 3U || raidClear.lootDiamonds != 61ULL ||
        raidClear.warScoreDelta != 170U) {
        return fail("Biome Dungeon Raid fixed-point victory parity mismatch");
    }

    std::cout << "[PASS] C++20 Engine Suite: 10,000 AOI cohorts, " << deltaPkt.size()
              << "B delta vs " << fullPkt.size()
              << "B snapshot, HDR10+ PQ, Android JNI, USB Guard, Guild War, Dungeon/Arena & 1,000T Castle math OK\n";
    return 0;
}
