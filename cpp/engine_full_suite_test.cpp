// SPDX-License-Identifier: Apache-2.0
// engine_full_suite_test.cpp - Native C++20 Verification Suite for Core Engine, Networking,
// Android Vulkan HDR10+, and Progression/Economy/Leaderboard Systems.

#include "AndroidHdr10Renderer.hpp"
#include "AndroidJniBridge.hpp"
#include "DayNightCycleEngine.hpp"
#include "EngineMemoryAllocator.hpp"
#include "GameLoopEngine.hpp"
#include "OpenWorldTerrainStreamer.hpp"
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
    if (calculateRallyCapacity(0U) != 5'000ULL || calculateRallyCapacity(100U) != 1'000'000'000'000ULL) {
        return fail("Rally Lv 0..100 capacity must scale from 5,000 to 1 Trillion");
    }
    if (getUnlockedTroopTier(0U) != 1U || getUnlockedTroopTier(50U) != 11U ||
        getUnlockedTroopTier(95U) != 20U || getUnlockedTroopTier(100U) != 20U ||
        getTroopTierUnitPower(20U) <= getTroopTierUnitPower(1U)) {
        return fail("T1..T20 unlock or tier power scaling mismatch");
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

    // ------------------------------------------------------------------------
    // 9. Secret Realm 5-Floor Delve & Auction House Escrow Parity (v1.6.3)
    // ------------------------------------------------------------------------
    const SecretRealmDelveOutcome delveClear = resolveSecretRealmDelveFixedPoint(SecretRealmDelveParams{
        .cultivationRealmIndex = 3U,
        .minRealmTierIndex = 0U,
        .castleLevel = 20U,
        .heroAttackBonusPct = 80U,
        .totalFloors = 5U,
        .favoredWeatherMatched = true,
        .baseDifficultyPower = 120'000ULL,
        .troopsCommitted = 8'000ULL,
    });
    if (!delveClear.victory || delveClear.floorsCleared != 5U ||
        delveClear.rewardSpiritStones != 455ULL || delveClear.rewardCopper != 5'850ULL ||
        delveClear.rewardDiamonds != 15ULL) {
        return fail("Secret Realm fixed-point delve parity mismatch");
    }

    const AuctionEscrowSettlement stdEscrow = computeAuctionEscrowSettlementFixedPoint(20'000ULL, false);
    const AuctionEscrowSettlement rootEscrow = computeAuctionEscrowSettlementFixedPoint(20'000ULL, true);
    if (stdEscrow.escrowLevy != 1'000ULL || stdEscrow.netSellerProceeds != 19'000ULL ||
        rootEscrow.escrowLevy != 0ULL || rootEscrow.netSellerProceeds != 20'000ULL) {
        return fail("Auction House 5% escrow levy fixed-point parity mismatch");
    }

    // ------------------------------------------------------------------------
    // 10. Dynamic Day & Night Cycle and Atmospheric Scattering Engine
    // ------------------------------------------------------------------------
    using namespace voxel::render::day_night;
    DayNightCycleEngine dayNightSim(12.0F, 60.0F); // Initial noon (12:00)
    const DynamicCelestialLighting noonLight = dayNightSim.evaluateLighting(0.0F, 0.0F);

    if (noonLight.phase != DiurnalPhase::Noon || !noonLight.sun.isAboveHorizon ||
        noonLight.sun.elevationRad <= 0.9F || noonLight.sunPeakNits < 3000.0F ||
        noonLight.colorTemperatureKelvin < 5500.0F || noonLight.colorTemperatureKelvin > 6600.0F) {
        return fail("DayNightCycleEngine noon astronomical zenith lighting mismatch");
    }

    // Midnight evaluation (00:00)
    dayNightSim.setTimeOfDayHours(0.0F);
    const DynamicCelestialLighting midnightLight = dayNightSim.evaluateLighting(0.0F, 0.0F);
    if (midnightLight.phase != DiurnalPhase::Night || midnightLight.sun.isAboveHorizon ||
        midnightLight.sunPeakNits != 0.0F || midnightLight.skyAmbientNits > 5.0F ||
        !midnightLight.moon.isAboveHorizon || midnightLight.moonPeakNits <= 0.0F) {
        return fail("DayNightCycleEngine midnight lunar / starlight lighting mismatch");
    }

    // Dawn / Sunset Kelvin & Rayleigh scattering check
    dayNightSim.setTimeOfDayHours(6.0F); // Dawn
    const DynamicCelestialLighting dawnLight = dayNightSim.evaluateLighting(0.0F, 0.0F);
    if (dawnLight.colorTemperatureKelvin > 3000.0F || dawnLight.atmosphere.opticalDepth < 2.0F) {
        return fail("DayNightCycleEngine dawn low-Kelvin Rayleigh scattering mismatch");
    }

    // Weather overcast and lightning flash surge check
    const DynamicCelestialLighting stormLight = dayNightSim.evaluateLighting(0.8F, 1.0F);
    if (stormLight.sunPeakNits < 3500.0F || stormLight.skyAmbientNits < 1000.0F ||
        stormLight.atmosphere.turbidity < 5.0F) {
        return fail("DayNightCycleEngine thunderstorm lightning flash peak nits surge mismatch");
    }

    // Time advancement
    dayNightSim.setTimeOfDayHours(23.5F);
    dayNightSim.advanceSimulationTime(60.0F); // 60s * 60 timeScale = 3600s = 1.0 hour -> 00.5 hours
    if (dayNightSim.getTimeOfDayHours() < 0.4F || dayNightSim.getTimeOfDayHours() > 0.6F) {
        return fail("DayNightCycleEngine time advancement rollover mismatch");
    }

    // ------------------------------------------------------------------------
    // 11. Open-World Terrain Streamer, Frustum Culling & Memory Trim Engine
    // ------------------------------------------------------------------------
    using namespace voxel::terrain;
    OpenWorldTerrainStreamer terrainStreamer(1337U, 64U);

    // Initial streaming around origin camera looking north (+Z)
    const auto streamMetrics1 = terrainStreamer.streamTerrain(
        0.0F, 50.0F, 0.0F, // cam pos
        0.0F, 0.0F, 1.0F,  // look dir +Z
        75.0F,             // fov deg
        256.0F             // radius in meters (4 chunks = 256m)
    );

    if (streamMetrics1.totalCachedChunks == 0U || streamMetrics1.visibleChunks == 0U ||
        streamMetrics1.culledChunks == 0U || streamMetrics1.totalCachedChunks > 64U) {
        return fail("OpenWorldTerrainStreamer initial stream metrics or frustum culling mismatch");
    }

    // Elevation determinism & multi-octave continuity
    const float elev0 = terrainStreamer.getElevationAt(0.0F, 0.0F);
    const float elev1 = terrainStreamer.getElevationAt(0.0F, 0.0F);
    const float elevNeighbor = terrainStreamer.getElevationAt(1.0F, 1.0F);
    if (elev0 != elev1 || std::abs(elev0 - elevNeighbor) > 10.0F) {
        return fail("FractalTerrainNoise elevation determinism / continuity failure");
    }

    // Zero-copy vertex export verification
    std::vector<TerrainVertex> exportedVerts(8192U);
    const std::size_t exportedCount = terrainStreamer.exportVisibleMeshVertices(exportedVerts);
    if (exportedCount == 0U || exportedCount > exportedVerts.size()) {
        return fail("OpenWorldTerrainStreamer zero-copy vertex export failed");
    }
    // Check first vertex has valid normal and non-zero plains/rock/snow weights
    const auto& firstV = exportedVerts[0];
    const float normLenSq = firstV.normalX * firstV.normalX + firstV.normalY * firstV.normalY + firstV.normalZ * firstV.normalZ;
    if (std::abs(normLenSq - 1.0F) > 0.02F || (firstV.weightPlains + firstV.weightRock + firstV.weightSnow) <= 0.5F) {
        return fail("Exported TerrainVertex normal normalization or biome weights invalid");
    }

    // Android onTrimMemory cache budget reduction
    // TRIM_MEMORY_RUNNING_CRITICAL (15) shrinks cache to kMaxCachedChunksTrimmed (36)
    const std::size_t trimmedCount = terrainStreamer.onTrimMemory(15);
    if (terrainStreamer.getLoadedChunks().size() > kMaxCachedChunksTrimmed || trimmedCount == 0U) {
        return fail("OpenWorldTerrainStreamer Android onTrimMemory cache compaction failed");
    }

    // ------------------------------------------------------------------------
    // 12. Cache-Aligned MonotonicScratchArena, FixedSlabPoolAllocator & GameLoopEngine
    // ------------------------------------------------------------------------
    using namespace voxel::memory;
    using namespace voxel::loop;
    MonotonicScratchArena scratch(4096U);
    const std::span<uint64_t> buf = scratch.allocateArray<uint64_t>(64U);
    if (buf.size() != 64U || scratch.getUsedBytes() < 512U) {
        return fail("MonotonicScratchArena failed aligned typed allocation");
    }
    if (scratch.allocate(8192U) != nullptr) {
        return fail("MonotonicScratchArena must return nullptr on capacity overflow");
    }
    const std::size_t peakBeforeReset = scratch.getPeakBytes();
    scratch.resetFrame();
    if (scratch.getUsedBytes() != 0U || scratch.getPeakBytes() != peakBeforeReset ||
        scratch.getFrameResetCount() != 1U) {
        return fail("MonotonicScratchArena resetFrame semantics mismatch");
    }

    FixedSlabPoolAllocator<PendingMoveCommand, 4U> slabPool;
    PendingMoveCommand* c0 = slabPool.acquire(PendingMoveCommand{0U, 10.0F, 20.0F, FormationType::WedgeCharge});
    PendingMoveCommand* c1 = slabPool.acquire(PendingMoveCommand{1U, 12.0F, 24.0F, FormationType::ShieldWall});
    PendingMoveCommand* c2 = slabPool.acquire(PendingMoveCommand{2U, 14.0F, 28.0F, FormationType::LooseSkirmish});
    PendingMoveCommand* c3 = slabPool.acquire(PendingMoveCommand{3U, 16.0F, 32.0F, FormationType::PhalanxAdvance});
    if (c0 == nullptr || c1 == nullptr || c2 == nullptr || c3 == nullptr ||
        slabPool.acquire() != nullptr || slabPool.activeCount() != 4U) {
        return fail("FixedSlabPoolAllocator exhaustion / activeCount mismatch");
    }
    if (!slabPool.release(c1) || slabPool.release(c1) || slabPool.activeCount() != 3U) {
        return fail("FixedSlabPoolAllocator release or double-free guard failed");
    }
    PendingMoveCommand* reused = slabPool.acquire();
    if (reused == nullptr || slabPool.activeCount() != 4U) {
        return fail("FixedSlabPoolAllocator failed O(1) slot reuse");
    }

    GameLoopEngine gameLoop(512U, 0x1234U);
    const std::size_t loopCohortIdx = gameLoop.mutableSim().mutableCohorts().spawnCohort(
        101U, 1U, 0.0F, 0.0F, 0.0F, 0.0F, 50'000ULL, 5U, TroopBranch::Shooter);
    if (!gameLoop.enqueueMoveCommand(loopCohortIdx, 40.0F, 0.0F, FormationType::WedgeCharge)) {
        return fail("GameLoopEngine failed to enqueue move command via slab pool");
    }
    // Step 0.075s -> clamps ok, executes 1 fixed 20Hz step (0.05s), leaves 0.025s => alpha ~0.5
    const FrameLoopMetrics frame1 = gameLoop.runFrame(GameLoopFrameInput{
        .frameDeltaSec = 0.075F,
        .observerX = 0.0F,
        .observerY = 40.0F,
        .observerZ = 0.0F,
        .aoiRadius = 2,
        .fovDeg = 75.0F,
        .streamRadiusMeters = 256.0F,
        .weatherOvercast = 0.0F,
        .lightningFlash = 0.0F,
        .displayPeakNits = 2400.0F,
        .thermalStatus = AndroidThermalStatus::None,
        .hdr10PlusSupported = true,
        .lowMemoryTrimRequested = false,
    });
    if (frame1.fixedStepsExecuted != 1U || frame1.interpolationAlpha < 0.45F ||
        frame1.interpolationAlpha > 0.55F || gameLoop.getCommandPoolActiveCount() != 0U ||
        gameLoop.getScratchArena().getUsedBytes() != 0U || frame1.scratchPeakBytes == 0U ||
        frame1.hdr10Metadata.targetDisplayPeakNits != 2400.0F) {
        return fail("GameLoopEngine fixed-timestep interpolation / pool drain / arena reset mismatch");
    }

    // Clamp spike above kMaxFrameDeltaSec (0.25s => max 5 fixed steps)
    const FrameLoopMetrics spikeFrame = gameLoop.runFrame(GameLoopFrameInput{
        .frameDeltaSec = 3.0F,
    });
    if (spikeFrame.clampedDeltaSec != kMaxFrameDeltaSec || spikeFrame.fixedStepsExecuted != 5U) {
        return fail("GameLoopEngine anti-spiral-of-death delta clamp mismatch");
    }

    // AndroidEngineSession interpolated frame parity check
    const auto jniLoopMetrics = session.runInterpolatedFrame(0.06F, 0.0F, 40.0F, 0.0F, 2);
    if (jniLoopMetrics.fixedStepsExecuted != 1U || session.getTelemetrySnapshot().fixedStepsLastFrame != 1U) {
        return fail("AndroidEngineSession runInterpolatedFrame telemetry mismatch");
    }

    // ------------------------------------------------------------------------
    // 13. Stateful C++20 Castle Lv 0..100 + 6-Resource Wallet + T1..T20 Barracks
    // ------------------------------------------------------------------------
    CastleProgressionEngine prog(
        0U,
        ResourceWallet6{
            .wood = 5'000'000'000ULL,
            .steel = 5'000'000'000ULL,
            .copper = 5'000'000'000ULL,
            .diamond = 1'000'000ULL,
            .grain = 5'000'000'000ULL,
            .oil = 5'000'000'000ULL,
        });
    if (prog.getMaxUnlockedTier() != 1U || prog.getTroopCapacity() != 10'000ULL) {
        return fail("CastleProgressionEngine Lv 0 initial state mismatch");
    }
    if (prog.trainTroops(TroopBranchCpp::Shooter, 2U, 100ULL) !=
        ProgressionActionStatus::TroopTierLockedByCastle) {
        return fail("CastleProgressionEngine must reject locked T2 training at Castle Lv 0");
    }
    if (prog.upgradeCastleBatch(5U) != ProgressionActionStatus::Ok ||
        prog.getCastleLevel() != 5U || prog.getMaxUnlockedTier() != 2U) {
        return fail("CastleProgressionEngine +5 batch upgrade failed to unlock T2");
    }
    if (prog.trainTroops(TroopBranchCpp::Shooter, 2U, 500ULL) != ProgressionActionStatus::Ok ||
        prog.getTroopCount(TroopBranchCpp::Shooter, 2U) != 500ULL) {
        return fail("CastleProgressionEngine T2 training failed after Lv 5 unlock");
    }
    if (prog.trainTroops(TroopBranchCpp::Shieldbearer, 1U, prog.getTroopCapacity() + 1ULL) !=
        ProgressionActionStatus::GarrisonCapacityExceeded) {
        return fail("CastleProgressionEngine must enforce garrison capacity ceiling");
    }

    // Verify Lv 100 sovereign cap reaches 1,000T garrison & T20 unlocks
    CastleProgressionEngine maxProg(
        100U,
        ResourceWallet6{
            .wood = 100'000'000'000'000ULL,
            .steel = 100'000'000'000'000ULL,
            .copper = 100'000'000'000'000ULL,
            .diamond = 10'000'000ULL,
            .grain = 100'000'000'000'000ULL,
            .oil = 100'000'000'000'000ULL,
        });
    if (maxProg.getTroopCapacity() != 1'000'000'000'000'000ULL ||
        maxProg.getRallyCapacity() != 1'000'000'000'000ULL ||
        maxProg.getMaxUnlockedTier() != 20U ||
        maxProg.upgradeCastleOne() != ProgressionActionStatus::MaxCastleLevelReached) {
        return fail("CastleProgressionEngine Lv 100 cap / T20 / max-level guard mismatch");
    }

    std::cout << "[PASS] C++20 Engine Suite: 10,000 AOI cohorts, " << deltaPkt.size()
              << "B delta vs " << fullPkt.size()
              << "B snapshot, Arena/SlabPool/FixedLoop, HDR10+ PQ, Android JNI, Day/Night & Terrain, USB Guard, Guild War, Dungeon/Arena, Secret Realms/Auction & 1,000T Castle math OK\n";
    return 0;
}
