// SPDX-License-Identifier: Apache-2.0
// AndroidJniBridge.hpp - Thread-safe Android NDK JNI Lifecycle Bridge & Telemetry Facade
// Connects Kotlin/Android Activity lifecycle (onThermalStatusChanged, onTrimMemory, Surface HDR10+)
// to the C++20 SoA ECS, Spatial AOI Grid, Bitmasked Delta Networking, and Vulkan HDR10+ pipeline.

#pragma once

#include "AndroidHdr10Renderer.hpp"
#include "ProgressionEconomyKernel.hpp"
#include "UsbJuiceJackGuard.hpp"
#include "VoxelEngineCore.hpp"
#include "VoxelNetFramework.hpp"

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <mutex>
#include <vector>

#if defined(__ANDROID__)
#include <jni.h>
#endif

namespace voxel::android_jni {

struct NativeTelemetrySnapshot final {
    uint64_t tick{0ULL};
    uint32_t activeCohorts{0U};
    uint32_t visibleAoiCohorts{0U};
    uint32_t lastDeltaBytes{0U};
    uint32_t thermalStatus{0U};
    uint32_t hdr10PeakNits{1600U};
    float renderScale{1.0F};
    uint32_t targetFps{120U};
    bool chargeSafeLocked{false};
    uint32_t usbRiskScore{0U};
};

constexpr std::size_t kMinCohorts = 256U;
constexpr std::size_t kMaxCohorts = 65536U;
constexpr int32_t kMaxAoiRadius = 8;

class AndroidEngineSession final {
  public:
    explicit AndroidEngineSession(std::size_t maxCohorts = 16384U)
        : sim(std::clamp(maxCohorts, kMinCohorts, kMaxCohorts)) {
        policy = voxel::render::android_hdr10::evaluateAndroidThermalPolicy(
            voxel::render::android_hdr10::AndroidThermalStatus::None, true, false);
    }

    std::size_t spawnTroopCohort(uint32_t entityId, uint32_t ownerId, float x, float z, float tx,
                                 float tz, uint64_t troops, uint8_t tier,
                                 voxel::engine::TroopBranch branch) {
        std::lock_guard<std::mutex> lock(mu);
        return sim.mutableCohorts().spawnCohort(entityId, ownerId, x, z, tx, tz, troops, tier,
                                                branch);
    }

    bool submitTroopCommand(std::size_t cohortIndex, float targetX, float targetZ,
                            voxel::engine::FormationType formation) {
        std::lock_guard<std::mutex> lock(mu);
        if (cohortIndex >= sim.getCohorts().size()) {
            return false;
        }
        sim.issueMoveOrder(cohortIndex, targetX, targetZ, formation);
        return true;
    }

    std::size_t stepSimulationAndEncodeDelta(float observerX, float observerZ, int32_t aoiRadius,
                                             bool forceKeyframe,
                                             std::vector<uint8_t>& outFrame) {
        std::lock_guard<std::mutex> lock(mu);
        const auto metrics = sim.stepFixedTick(voxel::engine::kFixedSimDtSec);
        lastTick = metrics.tickNumber;
        const int32_t clampedRadius = std::clamp(aoiRadius, 0, kMaxAoiRadius);
        sim.getAoiGrid().queryNeighborhood(observerX, observerZ, clampedRadius, lastAoiIndices);
        outFrame = voxel::net::encodeAoiDeltaFrame(
            sim.getCohorts(), lastAoiIndices, ++outSequence, ackTracker.getLatestRemoteSeq(),
            ackTracker.getAckBitfield(), forceKeyframe);
        sim.mutableCohorts().clearDirtyFlags();
        lastDeltaBytes = static_cast<uint32_t>(outFrame.size());
        return outFrame.size();
    }

    void onThermalStatusChanged(uint32_t rawStatus, bool displaySupportsHdr10Plus) {
        std::lock_guard<std::mutex> lock(mu);
        const uint32_t clamped = std::min<uint32_t>(rawStatus, 4U);
        thermalStatus = static_cast<voxel::render::android_hdr10::AndroidThermalStatus>(clamped);
        hdr10PlusSupported = displaySupportsHdr10Plus;
        policy = voxel::render::android_hdr10::evaluateAndroidThermalPolicy(
            thermalStatus, hdr10PlusSupported, lowMemoryTrimActive);
    }

    void onTrimMemory(uint32_t androidTrimLevel) {
        std::lock_guard<std::mutex> lock(mu);
        // ComponentCallbacks2::TRIM_MEMORY_RUNNING_CRITICAL = 15
        lowMemoryTrimActive = androidTrimLevel >= 15U;
        policy = voxel::render::android_hdr10::evaluateAndroidThermalPolicy(
            thermalStatus, hdr10PlusSupported, lowMemoryTrimActive);
    }

    void setDisplayPeakNits(float peakNits) {
        std::lock_guard<std::mutex> lock(mu);
        displayPeakNits = std::clamp(peakNits, 200.0F, 4000.0F);
    }

    voxel::security::usb_guard::UsbGuardDecision onUsbStateChanged(
        const voxel::security::usb_guard::UsbPortTelemetry& telemetry) {
        std::lock_guard<std::mutex> lock(mu);
        const auto decision = voxel::security::usb_guard::evaluateAndroidUsbJuiceJackRisk(telemetry);
        usbRiskScore = decision.riskScore;
        if (decision.shouldLockSession) {
            chargeSafeLocked = true;
        }
        return decision;
    }

    void unlockChargeSafeSession() {
        std::lock_guard<std::mutex> lock(mu);
        chargeSafeLocked = false;
        usbRiskScore = 0U;
    }

    [[nodiscard]] bool isChargeSafeLocked() const {
        std::lock_guard<std::mutex> lock(mu);
        return chargeSafeLocked;
    }

    [[nodiscard]] NativeTelemetrySnapshot getTelemetrySnapshot() const {
        std::lock_guard<std::mutex> lock(mu);
        return NativeTelemetrySnapshot{
            .tick = lastTick,
            .activeCohorts = static_cast<uint32_t>(sim.getCohorts().size()),
            .visibleAoiCohorts = static_cast<uint32_t>(lastAoiIndices.size()),
            .lastDeltaBytes = lastDeltaBytes,
            .thermalStatus = static_cast<uint32_t>(thermalStatus),
            .hdr10PeakNits = static_cast<uint32_t>(displayPeakNits),
            .renderScale = policy.renderScale,
            .targetFps = policy.targetFps,
            .chargeSafeLocked = chargeSafeLocked,
            .usbRiskScore = usbRiskScore,
        };
    }

  private:
    mutable std::mutex mu;
    voxel::engine::AuthoritativeWorldSimulator sim;
    voxel::net::SequenceAckTracker ackTracker;
    voxel::render::android_hdr10::AndroidThermalStatus thermalStatus{
        voxel::render::android_hdr10::AndroidThermalStatus::None};
    voxel::render::android_hdr10::AndroidRenderQualityPolicy policy{};
    bool hdr10PlusSupported{true};
    bool lowMemoryTrimActive{false};
    float displayPeakNits{1600.0F};
    uint64_t lastTick{0ULL};
    uint32_t outSequence{0U};
    uint32_t lastDeltaBytes{0U};
    bool chargeSafeLocked{false};
    uint32_t usbRiskScore{0U};
    std::vector<std::size_t> lastAoiIndices;
};

} // namespace voxel::android_jni

#if defined(__ANDROID__)
extern "C" {

JNIEXPORT jlong JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeInitEngine(JNIEnv*, jobject, jint maxCohorts) {
    const std::size_t requested =
        maxCohorts <= 0 ? voxel::android_jni::kMinCohorts : static_cast<std::size_t>(maxCohorts);
    const std::size_t capped = std::clamp(
        requested, voxel::android_jni::kMinCohorts, voxel::android_jni::kMaxCohorts);
    auto* session = new voxel::android_jni::AndroidEngineSession(capped);
    return reinterpret_cast<jlong>(session);
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeDestroyEngine(JNIEnv*, jobject, jlong handle) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    delete session;
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeOnThermalStatusChanged(
    JNIEnv*, jobject, jlong handle, jint thermalStatus, jboolean hdr10PlusSupported) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        session->onThermalStatusChanged(
            thermalStatus < 0 ? 0U : static_cast<uint32_t>(thermalStatus),
            hdr10PlusSupported == JNI_TRUE);
    }
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeOnTrimMemory(JNIEnv*, jobject, jlong handle,
                                                                 jint trimLevel) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        session->onTrimMemory(trimLevel < 0 ? 0U : static_cast<uint32_t>(trimLevel));
    }
}

JNIEXPORT jboolean JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeSubmitTroopCommand(
    JNIEnv*, jobject, jlong handle, jint cohortIndex, jfloat targetX, jfloat targetZ,
    jint formationOrdinal) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session == nullptr || cohortIndex < 0) {
        return JNI_FALSE;
    }
    const auto fmt = static_cast<voxel::engine::FormationType>(
        static_cast<uint8_t>(formationOrdinal & 0x03));
    return session->submitTroopCommand(static_cast<std::size_t>(cohortIndex), targetX, targetZ, fmt)
               ? JNI_TRUE
               : JNI_FALSE;
}

JNIEXPORT jint JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeOnUsbStateChanged(
    JNIEnv*, jobject, jlong handle, jboolean isUsbConnected, jboolean isDataConfigured,
    jboolean isTrustedHost, jint activeFunctionMask, jint rapidFlaps15s) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session == nullptr) {
        return 0;
    }
    const voxel::security::usb_guard::UsbPortTelemetry telemetry{
        .isUsbConnected = isUsbConnected == JNI_TRUE,
        .isDataConfigured = isDataConfigured == JNI_TRUE,
        .isTrustedHost = isTrustedHost == JNI_TRUE,
        .activeFunctionMask =
            activeFunctionMask < 0 ? 0U : static_cast<uint32_t>(activeFunctionMask),
        .rapidFlaps15s = rapidFlaps15s < 0 ? 0U : static_cast<uint32_t>(rapidFlaps15s),
    };
    const auto decision = session->onUsbStateChanged(telemetry);
    return static_cast<jint>(decision.action);
}

} // extern "C"
#endif
