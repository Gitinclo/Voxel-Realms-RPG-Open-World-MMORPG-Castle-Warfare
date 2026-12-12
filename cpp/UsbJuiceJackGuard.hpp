// SPDX-License-Identifier: Apache-2.0
// UsbJuiceJackGuard.hpp - Android NDK C++20 Anti-Juice-Jacking & USB Data-Line Guard
// Evaluates Android ACTION_USB_STATE / UsbManager function flags (MTP, PTP, ADB, Accessory, HID)
// and VBUS handshake oscillation to trigger Charge-Safe session lockdown on compromised ports.

#pragma once

#include <algorithm>
#include <cstdint>

namespace voxel::security::usb_guard {

enum class UsbFunctionBit : uint32_t {
    ChargeOnly = 0U,
    DataConfigured = 1U << 0U,
    MtpFileTransfer = 1U << 1U,
    PtpMedia = 1U << 2U,
    AdbDebugging = 1U << 3U,
    UsbAccessory = 1U << 4U,
    ExternalHid = 1U << 5U,
    RndisTether = 1U << 6U,
};

constexpr uint32_t kHighRiskHostMask = static_cast<uint32_t>(UsbFunctionBit::AdbDebugging) |
                                       static_cast<uint32_t>(UsbFunctionBit::UsbAccessory) |
                                       static_cast<uint32_t>(UsbFunctionBit::ExternalHid);

constexpr uint32_t kDataTransferMask = static_cast<uint32_t>(UsbFunctionBit::DataConfigured) |
                                       static_cast<uint32_t>(UsbFunctionBit::MtpFileTransfer) |
                                       static_cast<uint32_t>(UsbFunctionBit::PtpMedia) |
                                       static_cast<uint32_t>(UsbFunctionBit::RndisTether);

constexpr uint32_t kRapidFlapThreshold = 4U;

enum class UsbGuardAction : uint8_t {
    Allow = 0U,
    WarnUntrustedPort = 1U,
    FreezeSensitiveOps = 2U,
    RevokeSessionImmediately = 3U,
};

struct UsbPortTelemetry final {
    bool isUsbConnected{false};
    bool isDataConfigured{false};
    bool isTrustedHost{false};
    uint32_t activeFunctionMask{0U};
    uint32_t rapidFlaps15s{0U};
};

struct UsbGuardDecision final {
    UsbGuardAction action{UsbGuardAction::Allow};
    bool shouldLockSession{false};
    bool shouldRevokeSession{false};
    uint32_t riskScore{0U};
};

[[nodiscard]] inline UsbGuardDecision evaluateAndroidUsbJuiceJackRisk(
    const UsbPortTelemetry& telemetry) noexcept {
    if (!telemetry.isUsbConnected && telemetry.rapidFlaps15s < kRapidFlapThreshold) {
        return UsbGuardDecision{
            .action = UsbGuardAction::Allow,
            .shouldLockSession = false,
            .shouldRevokeSession = false,
            .riskScore = 0U,
        };
    }

    const bool hasHighRiskInterface = (telemetry.activeFunctionMask & kHighRiskHostMask) != 0U;
    const bool hasDataInterface =
        telemetry.isDataConfigured || ((telemetry.activeFunctionMask & kDataTransferMask) != 0U);
    const bool hasRapidFlap = telemetry.rapidFlaps15s >= kRapidFlapThreshold;

    if (!telemetry.isTrustedHost && hasHighRiskInterface) {
        return UsbGuardDecision{
            .action = UsbGuardAction::RevokeSessionImmediately,
            .shouldLockSession = true,
            .shouldRevokeSession = true,
            .riskScore = hasRapidFlap ? 100U : 95U,
        };
    }

    if ((!telemetry.isTrustedHost && hasDataInterface) || hasRapidFlap) {
        uint32_t score = 70U;
        if (hasDataInterface && hasRapidFlap) {
            score = 88U;
        } else if (hasRapidFlap) {
            score = 78U;
        }
        return UsbGuardDecision{
            .action = UsbGuardAction::FreezeSensitiveOps,
            .shouldLockSession = true,
            .shouldRevokeSession = false,
            .riskScore = std::min<uint32_t>(score, 100U),
        };
    }

    if (telemetry.isUsbConnected && !telemetry.isTrustedHost) {
        return UsbGuardDecision{
            .action = UsbGuardAction::WarnUntrustedPort,
            .shouldLockSession = false,
            .shouldRevokeSession = false,
            .riskScore = 25U,
        };
    }

    return UsbGuardDecision{
        .action = UsbGuardAction::Allow,
        .shouldLockSession = false,
        .shouldRevokeSession = false,
        .riskScore = 0U,
    };
}

} // namespace voxel::security::usb_guard
