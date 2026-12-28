# SPDX-License-Identifier: Apache-2.0
# Preserve JNI entrypoints accessed dynamically by libvoxel_realms_engine.so
-keep class com.voxelrealms.engine.VoxelNativeBridge {
    native <methods>;
}
-keep class com.voxelrealms.engine.VoxelNativeBridge$FrameTelemetry { *; }
-keepclasseswithmembernames class * {
    native <methods>;
}
