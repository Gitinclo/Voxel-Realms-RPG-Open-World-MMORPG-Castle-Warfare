// SPDX-License-Identifier: Apache-2.0
// DayNightCycleEngine.hpp - C++20 Astronomical Day/Night Cycle, Atmospheric Scattering,
// and HDR10+ Dynamic Luminance & Rec.2020 Color Calibration for Mobile Vulkan.

#pragma once

#include "AndroidHdr10Renderer.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string_view>

namespace voxel::render::day_night {

inline constexpr float kPi = 3.14159265358979323846F;
inline constexpr float kTwoPi = 6.28318530717958647692F;
inline constexpr float kHalfPi = 1.57079632679489661923F;
inline constexpr float kDegToRad = kPi / 180.0F;
inline constexpr float kRadToDeg = 180.0F / kPi;

enum class DiurnalPhase : uint8_t {
    Dawn = 0,          // 05:00 - 06:30 (Golden hour, low sun, high Rayleigh reddening)
    Morning = 1,       // 06:30 - 11:00 (Ascending warm sun, crisp shadows)
    Noon = 2,          // 11:00 - 13:30 (Zenith sun, peak Rec.2020 PQ 3000-4000 nits)
    Afternoon = 3,     // 13:30 - 17:30 (Warm ambient light, long shadows)
    Sunset = 4,        // 17:30 - 19:30 (Crimson-purple scattering, low direct nits)
    Dusk = 5,          // 19:30 - 21:00 (Nautical twilight, deep indigo sky)
    Night = 6,         // 21:00 - 03:30 (Moonlight & starlight, scotopic blue shift)
    WitchingHour = 7,  // 03:30 - 05:00 (Pre-dawn astral glow, peak celestial Qi)
};

struct Vector3 final {
    float x{0.0F};
    float y{0.0F};
    float z{0.0F};

    [[nodiscard]] constexpr Vector3 operator+(const Vector3& o) const noexcept {
        return Vector3{x + o.x, y + o.y, z + o.z};
    }
    [[nodiscard]] constexpr Vector3 operator*(float s) const noexcept {
        return Vector3{x * s, y * s, z * s};
    }
};

struct CelestialBodyCoord final {
    float azimuthRad{0.0F};    // Angle from North [0..2*pi]
    float elevationRad{0.0F};  // Angle above horizon [-pi/2..pi/2]
    Vector3 directionVector{0.0F, 1.0F, 0.0F};
    bool isAboveHorizon{false};
};

struct AtmosphericScatteringCoefficients final {
    android_hdr10::RgbFloat rayleighSkyColor{0.2F, 0.4F, 0.8F};
    android_hdr10::RgbFloat mieHaloColor{1.0F, 0.9F, 0.7F};
    float opticalDepth{1.0F};
    float turbidity{2.2F};
    float horizonHazeFactor{0.15F};
};

struct DynamicCelestialLighting final {
    float timeOfDayHours{12.0F};
    DiurnalPhase phase{DiurnalPhase::Noon};
    CelestialBodyCoord sun{};
    CelestialBodyCoord moon{};
    float colorTemperatureKelvin{5800.0F};
    android_hdr10::RgbFloat sunDirectColorRec2020{1.0F, 0.98F, 0.92F};
    android_hdr10::RgbFloat skyAmbientColorRec2020{0.18F, 0.28F, 0.55F};
    android_hdr10::RgbFloat moonDirectColorRec2020{0.12F, 0.16F, 0.25F};
    float sunPeakNits{3600.0F};
    float skyAmbientNits{380.0F};
    float moonPeakNits{2.5F};
    float shadowPenumbraSoftness{0.12F};
    float exposureCompensationEv{0.0F};
    AtmosphericScatteringCoefficients atmosphere{};
};

// Converts Correlated Color Temperature (Kelvin) to normalized linear sRGB
// using Planckian black-body locus polynomial approximations (1000K to 15000K).
[[nodiscard]] inline android_hdr10::RgbFloat kelvinToLinearRgb(float kelvin) noexcept {
    const float k = std::clamp(kelvin, 1000.0F, 15000.0F) / 100.0F;
    float r = 0.0F;
    float g = 0.0F;
    float b = 0.0F;

    // Red channel
    if (k <= 66.0F) {
        r = 1.0F;
    } else {
        const float x = k - 60.0F;
        r = 329.698727446F * std::pow(x, -0.1332047592F) / 255.0F;
    }

    // Green channel
    if (k <= 66.0F) {
        const float x = k;
        g = (99.4708025861F * std::log(std::max(1.0F, x)) - 161.1195681661F) / 255.0F;
    } else {
        const float x = k - 60.0F;
        g = 288.1221695283F * std::pow(x, -0.0755148492F) / 255.0F;
    }

    // Blue channel
    if (k >= 66.0F) {
        b = 1.0F;
    } else if (k <= 19.0F) {
        b = 0.0F;
    } else {
        const float x = k - 10.0F;
        b = (138.5177312231F * std::log(std::max(1.0F, x)) - 305.0447927307F) / 255.0F;
    }

    // Gamma 2.2 -> Linear approximation
    return android_hdr10::RgbFloat{
        .r = std::pow(std::clamp(r, 0.0F, 1.0F), 2.2F),
        .g = std::pow(std::clamp(g, 0.0F, 1.0F), 2.2F),
        .b = std::pow(std::clamp(b, 0.0F, 1.0F), 2.2F),
    };
}

// Compute astronomical unit vector from azimuth & elevation
[[nodiscard]] inline Vector3 sphericalToDirectionVector(float azimuthRad, float elevationRad) noexcept {
    const float cosElev = std::cos(elevationRad);
    return Vector3{
        .x = std::sin(azimuthRad) * cosElev,
        .y = std::sin(elevationRad),
        .z = std::cos(azimuthRad) * cosElev,
    };
}

// Maps time of day in hours [0.0..24.0) to DiurnalPhase
[[nodiscard]] constexpr DiurnalPhase getDiurnalPhase(float hours) noexcept {
    const float h = hours >= 24.0F ? std::fmod(hours, 24.0F) : (hours < 0.0F ? 24.0F + std::fmod(hours, 24.0F) : hours);
    if (h >= 5.0F && h < 6.5F) return DiurnalPhase::Dawn;
    if (h >= 6.5F && h < 11.0F) return DiurnalPhase::Morning;
    if (h >= 11.0F && h < 13.5F) return DiurnalPhase::Noon;
    if (h >= 13.5F && h < 17.5F) return DiurnalPhase::Afternoon;
    if (h >= 17.5F && h < 19.5F) return DiurnalPhase::Sunset;
    if (h >= 19.5F && h < 21.0F) return DiurnalPhase::Dusk;
    if (h >= 21.0F || h < 3.5F) return DiurnalPhase::Night;
    return DiurnalPhase::WitchingHour; // 03:30 - 05:00
}

[[nodiscard]] constexpr std::string_view getDiurnalPhaseName(DiurnalPhase phase) noexcept {
    switch (phase) {
        case DiurnalPhase::Dawn: return "Dawn (Golden Hour)";
        case DiurnalPhase::Morning: return "Morning";
        case DiurnalPhase::Noon: return "Noon (Zenith)";
        case DiurnalPhase::Afternoon: return "Afternoon";
        case DiurnalPhase::Sunset: return "Sunset (Crimson Hour)";
        case DiurnalPhase::Dusk: return "Dusk (Twilight)";
        case DiurnalPhase::Night: return "Night (Starlight)";
        case DiurnalPhase::WitchingHour: return "Witching Hour (Astral Qi)";
    }
    return "Unknown";
}

// ----------------------------------------------------------------------------
// High-Performance Dynamic Day and Night Engine Core
// ----------------------------------------------------------------------------
class DayNightCycleEngine final {
public:
    explicit DayNightCycleEngine(float initialHour = 12.0F, float timeSpeedMultiplier = 60.0F) noexcept
        : currentTimeHours(std::clamp(initialHour, 0.0F, 24.0F)),
          timeScale(std::max(0.0F, timeSpeedMultiplier)) {}

    void setTimeOfDayHours(float hours) noexcept {
        currentTimeHours = std::fmod(hours, 24.0F);
        if (currentTimeHours < 0.0F) currentTimeHours += 24.0F;
    }

    [[nodiscard]] float getTimeOfDayHours() const noexcept { return currentTimeHours; }

    void setTimeSpeedMultiplier(float speed) noexcept {
        timeScale = std::max(0.0F, speed);
    }

    [[nodiscard]] float getTimeSpeedMultiplier() const noexcept { return timeScale; }

    void advanceSimulationTime(float dtSeconds) noexcept {
        const float deltaHours = (dtSeconds * timeScale) / 3600.0F;
        currentTimeHours += deltaHours;
        if (currentTimeHours >= 24.0F) {
            currentTimeHours = std::fmod(currentTimeHours, 24.0F);
        }
    }

    // Evaluates complete astronomical lighting state for the current time and optional weather overcast
    [[nodiscard]] DynamicCelestialLighting evaluateLighting(float weatherOvercast = 0.0F,
                                                            float lightningFlash = 0.0F) const noexcept {
        DynamicCelestialLighting lighting{};
        lighting.timeOfDayHours = currentTimeHours;
        lighting.phase = getDiurnalPhase(currentTimeHours);

        // 1. Solar orbital calculations
        // Noon (12:00) = peak elevation (approx +68 deg at mid-latitude)
        // Midnight (00:00) = nadir (-68 deg)
        // Dawn (06:00) = horizon crossing (+0 deg), Sunset (18:00) = horizon setting (+0 deg)
        const float solarTimeRad = ((currentTimeHours - 6.0F) / 12.0F) * kPi;
        const float baseSolarElevation = std::sin(solarTimeRad) * (68.0F * kDegToRad);
        const float baseSolarAzimuth = std::fmod((currentTimeHours / 24.0F) * kTwoPi + kPi, kTwoPi);

        lighting.sun.elevationRad = baseSolarElevation;
        lighting.sun.azimuthRad = baseSolarAzimuth;
        lighting.sun.directionVector = sphericalToDirectionVector(baseSolarAzimuth, baseSolarElevation);
        lighting.sun.isAboveHorizon = baseSolarElevation > -0.05F;

        // 2. Lunar orbital calculations (opposite phase + 15 degree inclination offset)
        const float lunarHour = std::fmod(currentTimeHours + 12.0F, 24.0F);
        const float lunarTimeRad = ((lunarHour - 6.0F) / 12.0F) * kPi;
        const float baseLunarElevation = std::sin(lunarTimeRad) * (58.0F * kDegToRad);
        const float baseLunarAzimuth = std::fmod(baseSolarAzimuth + kPi, kTwoPi);

        lighting.moon.elevationRad = baseLunarElevation;
        lighting.moon.azimuthRad = baseLunarAzimuth;
        lighting.moon.directionVector = sphericalToDirectionVector(baseLunarAzimuth, baseLunarElevation);
        lighting.moon.isAboveHorizon = baseLunarElevation > -0.05F;

        // 3. Correlated Color Temperature & Atmospheric Rayleigh Scattering
        // High sun = 5800K to 6500K neutral white; Low sun at sunrise/sunset = 2000K to 2800K deep orange/gold;
        // Night sky ambient = 9500K to 12000K scotopic blue
        const float sinElevation = std::sin(std::max(0.0F, baseSolarElevation));
        float kelvin = 2200.0F + sinElevation * 4200.0F; // 2200K at horizon -> 6400K at zenith
        if (!lighting.sun.isAboveHorizon) {
            // Nighttime starlight / moonlight color temperature
            kelvin = 8500.0F + std::clamp(-baseSolarElevation * 2.0F, 0.0F, 1.0F) * 3500.0F; // up to 12000K
        }
        lighting.colorTemperatureKelvin = kelvin;

        // 4. Color in Rec.2020 Wide Color Gamut
        const android_hdr10::RgbFloat sunLinearSrgb = kelvinToLinearRgb(kelvin);
        lighting.sunDirectColorRec2020 = android_hdr10::rec709ToRec2020(sunLinearSrgb);

        // Sky ambient color: rich blue during daytime with horizon golden tint
        const android_hdr10::RgbFloat skyDayLinear{0.22F, 0.44F, 0.88F};
        const android_hdr10::RgbFloat skySunsetLinear{0.78F, 0.32F, 0.18F};
        const android_hdr10::RgbFloat skyNightLinear{0.04F, 0.07F, 0.16F};

        android_hdr10::RgbFloat blendedSkyLinear = skyNightLinear;
        if (lighting.sun.isAboveHorizon) {
            const float dayWeight = std::clamp(baseSolarElevation / (30.0F * kDegToRad), 0.0F, 1.0F);
            blendedSkyLinear.r = skySunsetLinear.r * (1.0F - dayWeight) + skyDayLinear.r * dayWeight;
            blendedSkyLinear.g = skySunsetLinear.g * (1.0F - dayWeight) + skyDayLinear.g * dayWeight;
            blendedSkyLinear.b = skySunsetLinear.b * (1.0F - dayWeight) + skyDayLinear.b * dayWeight;
        }
        lighting.skyAmbientColorRec2020 = android_hdr10::rec709ToRec2020(blendedSkyLinear);

        // Moon direct color: cool silver-blue
        lighting.moonDirectColorRec2020 = android_hdr10::rec709ToRec2020(android_hdr10::RgbFloat{0.18F, 0.24F, 0.38F});

        // 5. HDR10+ Peak Luminance & Nit Calibration
        // Direct sun: 100 nits near horizon to 3800 nits at noon clear zenith
        const float cloudCoverFactor = std::clamp(1.0F - weatherOvercast * 0.75F, 0.15F, 1.0F);
        if (lighting.sun.isAboveHorizon) {
            lighting.sunPeakNits = std::clamp(
                (150.0F + sinElevation * 3650.0F) * cloudCoverFactor,
                50.0F,
                4000.0F
            );
            lighting.skyAmbientNits = std::clamp((80.0F + sinElevation * 340.0F), 20.0F, 500.0F);
        } else {
            lighting.sunPeakNits = 0.0F;
            lighting.skyAmbientNits = 2.5F; // Starlight ambient
        }

        // Moonlight peak nits (0.2 nits to 3.5 nits in HDR10+)
        if (lighting.moon.isAboveHorizon) {
            const float moonSin = std::sin(std::max(0.0F, baseLunarElevation));
            lighting.moonPeakNits = std::clamp(0.4F + moonSin * 3.1F, 0.1F, 5.0F);
        } else {
            lighting.moonPeakNits = 0.0F;
        }

        // Lightning flash modifier: surges peak scene luminance instantly up to 4000 nits
        if (lightningFlash > 0.001F) {
            const float flashIntensity = std::clamp(lightningFlash, 0.0F, 1.0F);
            lighting.sunPeakNits = std::max(lighting.sunPeakNits, 3800.0F * flashIntensity);
            lighting.skyAmbientNits = std::max(lighting.skyAmbientNits, 1200.0F * flashIntensity);
            lighting.skyAmbientColorRec2020 = android_hdr10::rec709ToRec2020(android_hdr10::RgbFloat{0.75F, 0.88F, 1.0F});
        }

        // 6. Penumbra & Exposure calculations
        lighting.shadowPenumbraSoftness = std::clamp(0.08F + (1.0F - sinElevation) * 0.35F + weatherOvercast * 0.45F, 0.05F, 0.95F);
        lighting.exposureCompensationEv = std::clamp(sinElevation * 2.5F - 1.2F, -2.0F, 2.0F);

        // 7. Atmospheric scattering properties
        lighting.atmosphere.opticalDepth = std::clamp(1.0F + (1.0F - sinElevation) * 2.8F, 1.0F, 4.5F);
        lighting.atmosphere.turbidity = 2.0F + weatherOvercast * 4.5F;
        lighting.atmosphere.horizonHazeFactor = std::clamp(0.12F + (1.0F - sinElevation) * 0.28F, 0.10F, 0.50F);

        return lighting;
    }

private:
    float currentTimeHours{12.0F};
    float timeScale{60.0F}; // 1 real sec = 60 game secs (24 min = 1 full game day)
};

} // namespace voxel::render::day_night
