// SPDX-License-Identifier: Apache-2.0
// AndroidHdr10Renderer.hpp - C++20 Vulkan 1.3 HDR10+ (Rec.2020 / SMPTE ST 2084 PQ & ST 2094-40)
// and Android NDK Thermal / ADPF / Memory-Trim Adaptive Pipeline Controller.

#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace voxel::render::android_hdr10 {

enum class ColorSpaceMode : uint8_t {
    SdrSrgb = 0,               // VK_COLOR_SPACE_SRGB_NONLINEAR_KHR (100-300 nits)
    Hdr10PqRec2020 = 1,        // VK_COLOR_SPACE_HDR10_ST2084_EXT (1000-4000 nits)
    Hdr10PlusDynamicMeta = 2,  // VK_COLOR_SPACE_HDR10_ST2084_EXT + SMPTE ST 2094-40 metadata
};

enum class AndroidThermalStatus : uint8_t {
    None = 0,
    Light = 1,
    Moderate = 2,
    Severe = 3,
    Critical = 4,
};

struct RgbFloat final {
    float r{0.0F};
    float g{0.0F};
    float b{0.0F};
};

// SMPTE ST 2094-40 Dynamic HDR10+ Per-Frame Metadata Packet (matches Android SurfaceControl / Vulkan)
struct alignas(16) Hdr10PlusDynamicMetadata final {
    float maxCllNits{1000.0F};             // Maximum Content Light Level (100..4000 nits)
    float maxFallNits{400.0F};             // Maximum Frame-Average Light Level
    float targetDisplayPeakNits{1600.0F};  // Flagship Android OLED peak luminance
    float kneePointX{0.68F};               // Tone-mapping roll-off knee
    float kneePointY{0.72F};
    std::array<float, 3> bezierAnchors{{0.25F, 0.55F, 0.85F}};
    uint32_t frameIndex{0U};
};

struct AndroidRenderQualityPolicy final {
    ColorSpaceMode colorSpace{ColorSpaceMode::Hdr10PlusDynamicMeta};
    float renderScale{1.0F};
    uint32_t targetFps{120U};
    uint32_t maxInstancedTroops{25000U};
    bool enableDynamicShadows{true};
    bool enableVolumetricBloom{true};
};

// Linear Rec.709 -> Linear Rec.2020 wide color gamut conversion matrix (ITU-R BT.2087)
[[nodiscard]] constexpr RgbFloat rec709ToRec2020(RgbFloat srgbLinear) noexcept {
    return RgbFloat{
        .r = 0.6274040F * srgbLinear.r + 0.3292820F * srgbLinear.g + 0.0433136F * srgbLinear.b,
        .g = 0.0690970F * srgbLinear.r + 0.9195400F * srgbLinear.g + 0.0113612F * srgbLinear.b,
        .b = 0.0163916F * srgbLinear.r + 0.0880132F * srgbLinear.g + 0.8955950F * srgbLinear.b,
    };
}

// SMPTE ST 2084 Perceptual Quantizer (PQ) inverse EOTF: linear nits [0..10000] -> [0..1]
[[nodiscard]] inline float linearNitsToSt2084Pq(float nits) noexcept {
    const float y = std::clamp(nits / 10000.0F, 0.0F, 1.0F);
    constexpr float m1 = 2610.0F / 16384.0F;
    constexpr float m2 = (2523.0F / 4096.0F) * 128.0F;
    constexpr float c1 = 3424.0F / 4096.0F;
    constexpr float c2 = (2413.0F / 4096.0F) * 32.0F;
    constexpr float c3 = (2392.0F / 4096.0F) * 32.0F;
    const float ym1 = std::pow(y, m1);
    const float num = c1 + c2 * ym1;
    const float den = 1.0F + c3 * ym1;
    return std::pow(std::max(0.0F, num / den), m2);
}

// ACES Filmic wide-gamut tone mapper calibrated for HDR10+ headroom
[[nodiscard]] inline RgbFloat toneMapAcesHdr10Plus(RgbFloat sceneLinearRec709,
                                                   const Hdr10PlusDynamicMetadata& meta) noexcept {
    const RgbFloat wide = rec709ToRec2020(sceneLinearRec709);
    const float peakScale = std::clamp(meta.targetDisplayPeakNits, 100.0F, 4000.0F);
    const auto aces = [peakScale](float x) noexcept -> float {
        const float v = std::max(0.0F, x);
        constexpr float a = 2.51F;
        constexpr float b = 0.03F;
        constexpr float c = 2.43F;
        constexpr float d = 0.59F;
        constexpr float e = 0.14F;
        const float mapped = std::clamp((v * (a * v + b)) / (v * (c * v + d) + e), 0.0F, 1.0F);
        return linearNitsToSt2084Pq(mapped * peakScale);
    };
    return RgbFloat{
        .r = aces(wide.r),
        .g = aces(wide.g),
        .b = aces(wide.b),
    };
}

// Computes per-frame SMPTE ST 2094-40 dynamic metadata from scene peak & average nits
[[nodiscard]] inline Hdr10PlusDynamicMetadata
buildDynamicFrameMetadata(float scenePeakNits, float sceneAverageNits, float displayPeakNits,
                          uint32_t frameIndex) noexcept {
    const float clampedPeak = std::clamp(displayPeakNits, 200.0F, 4000.0F);
    const float clampedCll = std::clamp(scenePeakNits, 100.0F, clampedPeak);
    const float clampedFall = std::clamp(sceneAverageNits, 20.0F, clampedCll);
    const float headroomRatio = clampedCll / std::max(100.0F, clampedPeak);
    return Hdr10PlusDynamicMetadata{
        .maxCllNits = clampedCll,
        .maxFallNits = clampedFall,
        .targetDisplayPeakNits = clampedPeak,
        .kneePointX = std::clamp(0.55F + headroomRatio * 0.25F, 0.50F, 0.85F),
        .kneePointY = std::clamp(0.60F + headroomRatio * 0.20F, 0.55F, 0.90F),
        .bezierAnchors = std::array<float, 3>{{0.24F, 0.56F, 0.86F}},
        .frameIndex = frameIndex,
    };
}

// Android Dynamic Performance Framework (ADPF) thermal-aware policy selector
[[nodiscard]] constexpr AndroidRenderQualityPolicy
evaluateAndroidThermalPolicy(AndroidThermalStatus thermal, bool displaySupportsHdr10Plus,
                             bool lowMemoryTrimRequested) noexcept {
    const ColorSpaceMode mode =
        displaySupportsHdr10Plus ? ColorSpaceMode::Hdr10PlusDynamicMeta : ColorSpaceMode::SdrSrgb;
    if (lowMemoryTrimRequested || thermal == AndroidThermalStatus::Critical) {
        return AndroidRenderQualityPolicy{
            .colorSpace = ColorSpaceMode::SdrSrgb,
            .renderScale = 0.65F,
            .targetFps = 30U,
            .maxInstancedTroops = 4000U,
            .enableDynamicShadows = false,
            .enableVolumetricBloom = false,
        };
    }
    if (thermal == AndroidThermalStatus::Severe) {
        return AndroidRenderQualityPolicy{
            .colorSpace = mode,
            .renderScale = 0.78F,
            .targetFps = 60U,
            .maxInstancedTroops = 10000U,
            .enableDynamicShadows = false,
            .enableVolumetricBloom = true,
        };
    }
    if (thermal == AndroidThermalStatus::Moderate) {
        return AndroidRenderQualityPolicy{
            .colorSpace = mode,
            .renderScale = 0.90F,
            .targetFps = 90U,
            .maxInstancedTroops = 18000U,
            .enableDynamicShadows = true,
            .enableVolumetricBloom = true,
        };
    }
    return AndroidRenderQualityPolicy{
        .colorSpace = mode,
        .renderScale = 1.0F,
        .targetFps = 120U,
        .maxInstancedTroops = 25000U,
        .enableDynamicShadows = true,
        .enableVolumetricBloom = true,
    };
}

} // namespace voxel::render::android_hdr10
