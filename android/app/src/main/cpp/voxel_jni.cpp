// SPDX-License-Identifier: Apache-2.0
// voxel_jni.cpp - Android NDK shared library entrypoint for Voxel Realms RPG C++20 Engine.
// Includes AndroidJniBridge.hpp which exports the core lifecycle & USB Charge-Safe JNI methods,
// and defines supplementary frame-step, HDR luminance, and telemetry JNI entrypoints.

#include "AndroidJniBridge.hpp"

#include <array>
#include <cstdint>

#if defined(__ANDROID__)
#include <jni.h>

extern "C" {

JNIEXPORT jlongArray JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeStepFrameAndGetTelemetry(
    JNIEnv* env, jobject, jlong handle, jfloat frameDeltaSec, jfloat observerX, jfloat observerY,
    jfloat observerZ, jint aoiRadius, jfloat weatherOvercast, jfloat lightningFlash) {
    if (env == nullptr) {
        return nullptr;
    }

    std::array<jlong, 7> telemetryOut{0, 0, 60, 1000, 0, 0, 0};
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        (void)session->runInterpolatedFrame(
            static_cast<float>(frameDeltaSec), static_cast<float>(observerX),
            static_cast<float>(observerY), static_cast<float>(observerZ),
            static_cast<int32_t>(aoiRadius), static_cast<float>(weatherOvercast),
            static_cast<float>(lightningFlash));
        const auto snap = session->getTelemetrySnapshot();
        telemetryOut[0] = static_cast<jlong>(snap.tick);
        telemetryOut[1] = static_cast<jlong>(snap.fixedStepsLastFrame);
        telemetryOut[2] = static_cast<jlong>(snap.targetFps);
        telemetryOut[3] = static_cast<jlong>(snap.hdr10PeakNits);
        telemetryOut[4] = static_cast<jlong>(snap.visibleAoiCohorts);
        telemetryOut[5] = static_cast<jlong>(snap.visibleTerrainChunks);
        telemetryOut[6] = snap.chargeSafeLocked ? 1 : 0;
    }

    jlongArray outArray = env->NewLongArray(static_cast<jsize>(telemetryOut.size()));
    if (outArray != nullptr) {
        env->SetLongArrayRegion(outArray, 0, static_cast<jsize>(telemetryOut.size()),
                                telemetryOut.data());
    }
    return outArray;
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeSetTimeOfDayHours(
    JNIEnv*, jobject, jlong handle, jfloat hours) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        session->setTimeOfDayHours(static_cast<float>(hours));
    }
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeSetDisplayPeakNits(
    JNIEnv*, jobject, jlong handle, jfloat peakNits) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        session->setDisplayPeakNits(static_cast<float>(peakNits));
    }
}

JNIEXPORT void JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeUnlockChargeSafe(
    JNIEnv*, jobject, jlong handle) {
    auto* session = reinterpret_cast<voxel::android_jni::AndroidEngineSession*>(handle);
    if (session != nullptr) {
        session->unlockChargeSafeSession();
    }
}

JNIEXPORT jstring JNICALL
Java_com_voxelrealms_engine_VoxelNativeBridge_nativeGetEngineBuildBanner(
    JNIEnv* env, jobject) {
    if (env == nullptr) {
        return nullptr;
    }
    return env->NewStringUTF("VoxelRealms-Cpp20-NDK/1.6.3 (Vulkan HDR10+ / SoA ECS / 20Hz)");
}

} // extern "C"
#endif
