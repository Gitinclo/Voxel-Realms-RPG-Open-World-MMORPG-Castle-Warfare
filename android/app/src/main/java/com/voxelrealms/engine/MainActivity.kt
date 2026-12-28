// SPDX-License-Identifier: Apache-2.0
package com.voxelrealms.engine

import android.app.Activity
import android.content.ComponentCallbacks2
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.view.Choreographer
import android.view.Display

/**
 * Android companion Activity initializing the C++20 native engine via VoxelNativeBridge,
 * forwarding ADPF thermal status, display HDR capabilities, and ComponentCallbacks2 memory trims.
 */
class MainActivity : Activity(), Choreographer.FrameCallback {

    private var nativeBridge: VoxelNativeBridge? = null
    private var thermalListener: PowerManager.OnThermalStatusChangedListener? = null
    private var hdr10PlusSupported: Boolean = false
    private var lastFrameNanos: Long = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        hdr10PlusSupported = detectHdr10PlusSupport()

        val bridge = VoxelNativeBridge().apply {
            initialize(maxCohorts = 16_384)
            setDisplayPeakNits(if (hdr10PlusSupported) 1600f else 400f)
        }
        nativeBridge = bridge

        val powerManager = getSystemService(PowerManager::class.java)
        if (powerManager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            bridge.onThermalStatusChanged(powerManager.currentThermalStatus, hdr10PlusSupported)
            val listener = PowerManager.OnThermalStatusChangedListener { status ->
                nativeBridge?.onThermalStatusChanged(status, hdr10PlusSupported)
            }
            thermalListener = listener
            powerManager.addThermalStatusListener(listener)
        }
    }

    override fun onResume() {
        super.onResume()
        lastFrameNanos = 0L
        Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onPause() {
        Choreographer.getInstance().removeFrameCallback(this)
        super.onPause()
    }

    override fun doFrame(frameTimeNanos: Long) {
        val dtSec = if (lastFrameNanos == 0L) {
            1f / 60f
        } else {
            ((frameTimeNanos - lastFrameNanos).coerceIn(1_000_000L, 250_000_000L)) / 1_000_000_000f
        }
        lastFrameNanos = frameTimeNanos

        nativeBridge?.stepFrame(
            frameDeltaSec = dtSec,
            observerX = 0f,
            observerY = 12f,
            observerZ = 18f,
        )
        Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_MODERATE) {
            nativeBridge?.onTrimMemory(level)
        }
    }

    override fun onDestroy() {
        val powerManager = getSystemService(PowerManager::class.java)
        val listener = thermalListener
        if (powerManager != null && listener != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            powerManager.removeThermalStatusListener(listener)
        }
        thermalListener = null
        nativeBridge?.close()
        nativeBridge = null
        super.onDestroy()
    }

    private fun detectHdr10PlusSupport(): Boolean {
        val currentDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            display
        } else {
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay
        } ?: return false

        val supportedTypes = currentDisplay.hdrCapabilities?.supportedHdrTypes ?: return false
        return supportedTypes.any {
            it == Display.HdrCapabilities.HDR_TYPE_HDR10_PLUS ||
                it == Display.HdrCapabilities.HDR_TYPE_HDR10
        }
    }
}
