// SPDX-License-Identifier: Apache-2.0
package com.voxelrealms.engine

import java.util.concurrent.atomic.AtomicLong

/**
 * Kotlin JNI bridge connecting Android Activity lifecycle, ADPF thermal status,
 * ComponentCallbacks2 memory trim events, and USB Charge-Safe hardware telemetry
 * directly to the C++20 native shared library (`libvoxel_realms_engine.so`).
 */
class VoxelNativeBridge : AutoCloseable {

    private val nativeHandle = AtomicLong(0L)

    data class FrameTelemetry(
        val tick: Long,
        val fixedStepsLastFrame: Long,
        val targetFps: Long,
        val hdr10PeakNits: Long,
        val visibleAoiCohorts: Long,
        val visibleTerrainChunks: Long,
        val chargeSafeLocked: Boolean,
    )

    fun initialize(maxCohorts: Int = 16_384) {
        val current = nativeHandle.get()
        if (current != 0L) return
        val created = nativeInitEngine(maxCohorts.coerceIn(256, 65_536))
        if (!nativeHandle.compareAndSet(0L, created)) {
            nativeDestroyEngine(created)
        }
    }

    fun onThermalStatusChanged(thermalStatus: Int, hdr10PlusSupported: Boolean) {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeOnThermalStatusChanged(handle, thermalStatus, hdr10PlusSupported)
        }
    }

    fun onTrimMemory(trimLevel: Int) {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeOnTrimMemory(handle, trimLevel)
        }
    }

    fun submitTroopCommand(
        cohortIndex: Int,
        targetX: Float,
        targetZ: Float,
        formationOrdinal: Int,
    ): Boolean {
        val handle = nativeHandle.get()
        if (handle == 0L) return false
        return nativeSubmitTroopCommand(handle, cohortIndex, targetX, targetZ, formationOrdinal)
    }

    fun advanceDayNight(dtSeconds: Float, weatherOvercast: Float = 0f, lightningFlash: Float = 0f) {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeAdvanceDayNight(handle, dtSeconds, weatherOvercast, lightningFlash)
        }
    }

    fun setTimeOfDayHours(hours: Float) {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeSetTimeOfDayHours(handle, hours)
        }
    }

    fun setDisplayPeakNits(peakNits: Float) {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeSetDisplayPeakNits(handle, peakNits)
        }
    }

    fun getTerrainElevation(worldX: Float, worldZ: Float): Float {
        val handle = nativeHandle.get()
        if (handle == 0L) return 0f
        return nativeGetTerrainElevation(handle, worldX, worldZ)
    }

    fun onUsbStateChanged(
        isUsbConnected: Boolean,
        isDataConfigured: Boolean,
        isTrustedHost: Boolean,
        activeFunctionMask: Int,
        rapidFlaps15s: Int,
    ): Int {
        val handle = nativeHandle.get()
        if (handle == 0L) return 0
        return nativeOnUsbStateChanged(
            handle,
            isUsbConnected,
            isDataConfigured,
            isTrustedHost,
            activeFunctionMask,
            rapidFlaps15s,
        )
    }

    fun unlockChargeSafe() {
        val handle = nativeHandle.get()
        if (handle != 0L) {
            nativeUnlockChargeSafe(handle)
        }
    }

    fun stepFrame(
        frameDeltaSec: Float,
        observerX: Float,
        observerY: Float,
        observerZ: Float,
        aoiRadius: Int = 4,
        weatherOvercast: Float = 0f,
        lightningFlash: Float = 0f,
    ): FrameTelemetry {
        val handle = nativeHandle.get()
        if (handle == 0L) {
            return FrameTelemetry(0L, 0L, 60L, 1000L, 0L, 0L, false)
        }
        val raw = nativeStepFrameAndGetTelemetry(
            handle,
            frameDeltaSec,
            observerX,
            observerY,
            observerZ,
            aoiRadius,
            weatherOvercast,
            lightningFlash,
        )
        return FrameTelemetry(
            tick = raw.getOrElse(0) { 0L },
            fixedStepsLastFrame = raw.getOrElse(1) { 0L },
            targetFps = raw.getOrElse(2) { 60L },
            hdr10PeakNits = raw.getOrElse(3) { 1000L },
            visibleAoiCohorts = raw.getOrElse(4) { 0L },
            visibleTerrainChunks = raw.getOrElse(5) { 0L },
            chargeSafeLocked = raw.getOrElse(6) { 0L } != 0L,
        )
    }

    fun getBuildBanner(): String = nativeGetEngineBuildBanner()

    override fun close() {
        val handle = nativeHandle.getAndSet(0L)
        if (handle != 0L) {
            nativeDestroyEngine(handle)
        }
    }

    // Native declarations matched 1:1 with cpp/AndroidJniBridge.hpp + voxel_jni.cpp
    external fun nativeInitEngine(maxCohorts: Int): Long
    external fun nativeDestroyEngine(handle: Long)
    external fun nativeOnThermalStatusChanged(
        handle: Long,
        thermalStatus: Int,
        hdr10PlusSupported: Boolean,
    )
    external fun nativeOnTrimMemory(handle: Long, trimLevel: Int)
    external fun nativeSubmitTroopCommand(
        handle: Long,
        cohortIndex: Int,
        targetX: Float,
        targetZ: Float,
        formationOrdinal: Int,
    ): Boolean
    external fun nativeAdvanceDayNight(
        handle: Long,
        dtSeconds: Float,
        weatherOvercast: Float,
        lightningFlash: Float,
    )
    external fun nativeGetTerrainElevation(handle: Long, worldX: Float, worldZ: Float): Float
    external fun nativeOnUsbStateChanged(
        handle: Long,
        isUsbConnected: Boolean,
        isDataConfigured: Boolean,
        isTrustedHost: Boolean,
        activeFunctionMask: Int,
        rapidFlaps15s: Int,
    ): Int

    external fun nativeStepFrameAndGetTelemetry(
        handle: Long,
        frameDeltaSec: Float,
        observerX: Float,
        observerY: Float,
        observerZ: Float,
        aoiRadius: Int,
        weatherOvercast: Float,
        lightningFlash: Float,
    ): LongArray
    external fun nativeSetTimeOfDayHours(handle: Long, hours: Float)
    external fun nativeSetDisplayPeakNits(handle: Long, peakNits: Float)
    external fun nativeUnlockChargeSafe(handle: Long)
    external fun nativeGetEngineBuildBanner(): String

    companion object {
        init {
            System.loadLibrary("voxel_realms_engine")
        }
    }
}
