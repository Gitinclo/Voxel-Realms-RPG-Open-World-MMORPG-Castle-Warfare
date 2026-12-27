// SPDX-License-Identifier: Apache-2.0
// GameLoopEngine.hpp - C++20 Fixed-Timestep (20Hz) + Variable-FPS Interpolated HDR10+ Game Loop
// Decouples deterministic simulation ticks from 30-120Hz Vulkan HDR10+ frame preparation using
// zero-allocation MonotonicScratchArena and O(1) FixedSlabPoolAllocator command buffering.

#pragma once

#include "AndroidHdr10Renderer.hpp"
#include "DayNightCycleEngine.hpp"
#include "EngineMemoryAllocator.hpp"
#include "OpenWorldTerrainStreamer.hpp"
#include "VoxelEngineCore.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <span>

namespace voxel::loop {

inline constexpr float kMaxFrameDeltaSec = 0.25F; // Anti-spiral-of-death cap (5 sim ticks max)
inline constexpr uint32_t kMaxFixedStepsPerFrame = 5U;
inline constexpr std::size_t kMaxQueuedCommandsPerFrame = 512U;

struct PendingMoveCommand final {
    std::size_t cohortIndex{0U};
    float targetX{0.0F};
    float targetZ{0.0F};
    voxel::engine::FormationType formation{voxel::engine::FormationType::ShieldWall};
};

struct InterpolatedCohortPose final {
    uint32_t entityId{0U};
    float renderX{0.0F};
    float renderZ{0.0F};
    float facingRad{0.0F};
    uint8_t troopTier{1U};
};

struct GameLoopFrameInput final {
    float frameDeltaSec{0.0166667F};
    float observerX{0.0F};
    float observerY{40.0F};
    float observerZ{0.0F};
    int32_t aoiRadius{2};
    float fovDeg{75.0F};
    float streamRadiusMeters{512.0F};
    float weatherOvercast{0.0F};
    float lightningFlash{0.0F};
    float displayPeakNits{1600.0F};
    voxel::render::android_hdr10::AndroidThermalStatus thermalStatus{
        voxel::render::android_hdr10::AndroidThermalStatus::None};
    bool hdr10PlusSupported{true};
    bool lowMemoryTrimRequested{false};
};

struct FrameLoopMetrics final {
    uint64_t frameIndex{0ULL};
    uint64_t totalSimTicks{0ULL};
    uint32_t fixedStepsExecuted{0U};
    float clampedDeltaSec{0.0F};
    float interpolationAlpha{0.0F};
    uint32_t targetRenderFps{120U};
    float renderScale{1.0F};
    uint32_t visibleAoiCohorts{0U};
    uint32_t visibleTerrainChunks{0U};
    std::size_t scratchUsedBytes{0U};
    std::size_t scratchPeakBytes{0U};
    voxel::render::android_hdr10::Hdr10PlusDynamicMetadata hdr10Metadata{};
    voxel::render::day_night::DynamicCelestialLighting celestialLighting{};
};

class GameLoopEngine final {
  public:
    explicit GameLoopEngine(std::size_t maxCohorts = 4096U, uint32_t worldSeed = 0x5EED1234U,
                            std::size_t scratchBytes = voxel::memory::kDefaultScratchArenaBytes)
        : sim(maxCohorts),
          terrainStreamer(worldSeed),
          scratchArena(scratchBytes) {
        dayNight.setTimeOfDayHours(12.0F);
    }

    [[nodiscard]] voxel::engine::AuthoritativeWorldSimulator& mutableSim() noexcept { return sim; }
    [[nodiscard]] const voxel::engine::AuthoritativeWorldSimulator& getSim() const noexcept { return sim; }
    [[nodiscard]] voxel::render::day_night::DayNightCycleEngine& mutableDayNight() noexcept {
        return dayNight;
    }
    [[nodiscard]] voxel::terrain::OpenWorldTerrainStreamer& mutableTerrain() noexcept {
        return terrainStreamer;
    }
    [[nodiscard]] const voxel::memory::MonotonicScratchArena& getScratchArena() const noexcept {
        return scratchArena;
    }
    [[nodiscard]] std::size_t getQueuedCommandCount() const noexcept { return queuedCount; }
    [[nodiscard]] std::size_t getCommandPoolActiveCount() const noexcept {
        return commandPool.activeCount();
    }

    bool enqueueMoveCommand(std::size_t cohortIndex, float targetX, float targetZ,
                            voxel::engine::FormationType formation) noexcept {
        if (queuedCount >= kMaxQueuedCommandsPerFrame) {
            return false;
        }
        PendingMoveCommand* cmd = commandPool.acquire(PendingMoveCommand{
            .cohortIndex = cohortIndex,
            .targetX = targetX,
            .targetZ = targetZ,
            .formation = formation,
        });
        if (cmd == nullptr) {
            return false;
        }
        queuedCommands[queuedCount++] = cmd;
        return true;
    }

    [[nodiscard]] FrameLoopMetrics runFrame(const GameLoopFrameInput& input) {
        ++frameCounter;

        // Stage 1: Clamp delta (anti-spiral-of-death) & drain queued O(1) pool commands
        const float clampedDt = std::clamp(input.frameDeltaSec, 0.0F, kMaxFrameDeltaSec);
        for (std::size_t i = 0U; i < queuedCount; ++i) {
            PendingMoveCommand* cmd = queuedCommands[i];
            if (cmd != nullptr) {
                sim.issueMoveOrder(cmd->cohortIndex, cmd->targetX, cmd->targetZ, cmd->formation);
                commandPool.release(cmd);
                queuedCommands[i] = nullptr;
            }
        }
        queuedCount = 0U;

        // Stage 2: Fixed-Timestep 20Hz Simulation Accumulator
        accumulatorSec += clampedDt;
        uint32_t fixedSteps = 0U;
        while (accumulatorSec >= voxel::engine::kFixedSimDtSec &&
               fixedSteps < kMaxFixedStepsPerFrame) {
            sim.stepFixedTick(voxel::engine::kFixedSimDtSec);
            dayNight.advanceSimulationTime(voxel::engine::kFixedSimDtSec);
            accumulatorSec -= voxel::engine::kFixedSimDtSec;
            ++fixedSteps;
            ++simTickCounter;
        }

        const float alpha =
            std::clamp(accumulatorSec / voxel::engine::kFixedSimDtSec, 0.0F, 0.9999F);

        // Stage 3: Interpolated Render Prep + HDR10+ Metadata + Terrain Streaming using Scratch Arena
        const auto policy = voxel::render::android_hdr10::evaluateAndroidThermalPolicy(
            input.thermalStatus, input.hdr10PlusSupported, input.lowMemoryTrimRequested);

        const int32_t clampedRadius = std::clamp(input.aoiRadius, 0, 8);
        const std::size_t maxScratchIndices = std::min<std::size_t>(
            std::max<std::size_t>(sim.getCohorts().size(), 64U), 8192U);
        const std::span<std::size_t> aoiBuffer =
            scratchArena.allocateArray<std::size_t>(maxScratchIndices);
        const std::size_t aoiCount = sim.getAoiGrid().queryNeighborhoodSpan(
            input.observerX, input.observerZ, clampedRadius, aoiBuffer);

        const std::span<InterpolatedCohortPose> renderPoses =
            scratchArena.allocateArray<InterpolatedCohortPose>(aoiCount);
        const auto& cohorts = sim.getCohorts();
        for (std::size_t i = 0U; i < renderPoses.size(); ++i) {
            const std::size_t idx = aoiBuffer[i];
            const float extrapDt = alpha * voxel::engine::kFixedSimDtSec;
            renderPoses[i] = InterpolatedCohortPose{
                .entityId = cohorts.entityIds[idx],
                .renderX = cohorts.posX[idx] + cohorts.velX[idx] * extrapDt,
                .renderZ = cohorts.posZ[idx] + cohorts.velZ[idx] * extrapDt,
                .facingRad = cohorts.facingRad[idx],
                .troopTier = cohorts.troopTier[idx],
            };
        }

        const auto terrainMetrics = terrainStreamer.streamTerrain(
            input.observerX, input.observerY, input.observerZ, 0.0F, 0.0F, 1.0F, input.fovDeg,
            input.streamRadiusMeters);
        const auto lighting =
            dayNight.evaluateLighting(input.weatherOvercast, input.lightningFlash);
        const float scenePeakNits = std::max(lighting.sunPeakNits, 150.0F);
        const float sceneAvgNits = std::max(lighting.skyAmbientNits, 25.0F);
        const auto hdrMeta = voxel::render::android_hdr10::buildDynamicFrameMetadata(
            scenePeakNits, sceneAvgNits, input.displayPeakNits,
            static_cast<uint32_t>(frameCounter & 0xFFFFFFFFULL));

        // Stage 4: Capture per-frame memory telemetry and reset scratch arena in O(1)
        const std::size_t frameScratchUsed = scratchArena.getUsedBytes();
        const std::size_t frameScratchPeak = scratchArena.getPeakBytes();
        scratchArena.resetFrame();

        return FrameLoopMetrics{
            .frameIndex = frameCounter,
            .totalSimTicks = simTickCounter,
            .fixedStepsExecuted = fixedSteps,
            .clampedDeltaSec = clampedDt,
            .interpolationAlpha = alpha,
            .targetRenderFps = policy.targetFps,
            .renderScale = policy.renderScale,
            .visibleAoiCohorts = static_cast<uint32_t>(aoiCount),
            .visibleTerrainChunks = static_cast<uint32_t>(terrainMetrics.visibleChunks),
            .scratchUsedBytes = frameScratchUsed,
            .scratchPeakBytes = frameScratchPeak,
            .hdr10Metadata = hdrMeta,
            .celestialLighting = lighting,
        };
    }

  private:
    voxel::engine::AuthoritativeWorldSimulator sim;
    voxel::render::day_night::DayNightCycleEngine dayNight;
    voxel::terrain::OpenWorldTerrainStreamer terrainStreamer;
    voxel::memory::MonotonicScratchArena scratchArena;
    voxel::memory::FixedSlabPoolAllocator<PendingMoveCommand, kMaxQueuedCommandsPerFrame>
        commandPool;
    std::array<PendingMoveCommand*, kMaxQueuedCommandsPerFrame> queuedCommands{};
    std::size_t queuedCount{0U};
    float accumulatorSec{0.0F};
    uint64_t frameCounter{0ULL};
    uint64_t simTickCounter{0ULL};
};

} // namespace voxel::loop
