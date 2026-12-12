// SPDX-License-Identifier: Apache-2.0
// VoxelNetFramework.hpp - C++20 Zero-Allocation Multiplayer Networking & Bitmasked Delta Protocol
// Mirrors schemas/flatbuffers/voxel_siege_protocol.fbs and src/game/siegeNetProtocol.ts for
// UDP / ENet / KCP mobile transport with quantized kinematics and ACK sliding-window reliability.

#pragma once

#include "VoxelEngineCore.hpp"

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <span>
#include <vector>

namespace voxel::net {

inline constexpr uint8_t kWireProtocolVersion = 2U;
inline constexpr float kQuantizedCoordScale = 100.0F; // 0.01m precision across [-327.68m, +327.67m]
inline constexpr float kTwoPi = 6.28318530717958647692F;

enum class SiegeNetOpcode : uint8_t {
    C2S_TROOP_POSITION_CMD = 0x01U,
    C2S_RALLY_ACTION_CMD = 0x02U,
    S2C_FULL_SIEGE_SNAPSHOT = 0x10U,
    S2C_DELTA_SIEGE_UPDATE = 0x11U,
    S2C_RALLY_STATUS_SYNC = 0x12U,
    S2C_MULTI_REGION_SYNC = 0x13U,
    S2C_COMMAND_REJECTED = 0x14U,
    S2C_SECTOR_PRESENCE = 0x15U,
};

enum class CohortDirtyBit : uint8_t {
    Position = 1U << 0U,
    Velocity = 1U << 1U,
    Facing = 1U << 2U,
    FormationOrPosture = 1U << 3U,
    TroopCounts = 1U << 4U,
    Morale = 1U << 5U,
    RealmSuppression = 1U << 6U,
};

struct QuantizedVec2 final {
    int16_t x{0};
    int16_t z{0};
};

[[nodiscard]] inline int16_t quantizeCoordMeters(float meters) noexcept {
    const float clamped = std::clamp(meters * kQuantizedCoordScale, -32768.0F, 32767.0F);
    return static_cast<int16_t>(std::lround(clamped));
}

[[nodiscard]] inline float dequantizeCoordMeters(int16_t q) noexcept {
    return static_cast<float>(q) / kQuantizedCoordScale;
}

[[nodiscard]] inline uint16_t quantizeAngleRad(float radians) noexcept {
    float wrapped = std::fmod(radians, kTwoPi);
    if (wrapped < 0.0F) {
        wrapped += kTwoPi;
    }
    const float scaled = (wrapped / kTwoPi) * 65535.0F;
    return static_cast<uint16_t>(std::clamp(std::lround(scaled), 0L, 65535L));
}

[[nodiscard]] inline float dequantizeAngleRad(uint16_t q) noexcept {
    return (static_cast<float>(q) / 65535.0F) * kTwoPi;
}

// ----------------------------------------------------------------------------
// 32-Packet Sliding-Window Sequence & ACK Reliability Layer (UDP / KCP / ENet)
// ----------------------------------------------------------------------------
class SequenceAckTracker final {
  public:
    void onPacketReceived(uint32_t seq) noexcept {
        if (!initialized) {
            latestRemoteSeq = seq;
            ackBitfield = 0U;
            initialized = true;
            return;
        }
        const int32_t diff = static_cast<int32_t>(seq - latestRemoteSeq);
        if (diff > 0) {
            const uint32_t shift = static_cast<uint32_t>(diff);
            if (shift >= 32U) {
                ackBitfield = 0U;
            } else {
                ackBitfield = (ackBitfield << shift) | (1U << (shift - 1U));
            }
            latestRemoteSeq = seq;
        } else if (diff < 0) {
            const uint32_t age = static_cast<uint32_t>(-diff);
            if (age <= 32U) {
                ackBitfield |= (1U << (age - 1U));
            }
        }
    }

    [[nodiscard]] bool isAcked(uint32_t seq) const noexcept {
        if (!initialized) {
            return false;
        }
        if (seq == latestRemoteSeq) {
            return true;
        }
        const int32_t diff = static_cast<int32_t>(latestRemoteSeq - seq);
        if (diff <= 0 || diff > 32) {
            return false;
        }
        return (ackBitfield & (1U << static_cast<uint32_t>(diff - 1))) != 0U;
    }

    [[nodiscard]] uint32_t getLatestRemoteSeq() const noexcept { return latestRemoteSeq; }
    [[nodiscard]] uint32_t getAckBitfield() const noexcept { return ackBitfield; }

  private:
    bool initialized{false};
    uint32_t latestRemoteSeq{0U};
    uint32_t ackBitfield{0U};
};

// ----------------------------------------------------------------------------
// Compact Little-Endian Binary Writer & Bounds-Checked Reader
// ----------------------------------------------------------------------------
class BinaryWriter final {
  public:
    explicit BinaryWriter(std::vector<uint8_t>& outBuf) noexcept : buf(outBuf) {}

    void writeU8(uint8_t v) { buf.push_back(v); }

    void writeU16(uint16_t v) {
        buf.push_back(static_cast<uint8_t>(v & 0xFFU));
        buf.push_back(static_cast<uint8_t>((v >> 8U) & 0xFFU));
    }

    void writeI16(int16_t v) { writeU16(static_cast<uint16_t>(v)); }

    void writeU32(uint32_t v) {
        buf.push_back(static_cast<uint8_t>(v & 0xFFU));
        buf.push_back(static_cast<uint8_t>((v >> 8U) & 0xFFU));
        buf.push_back(static_cast<uint8_t>((v >> 16U) & 0xFFU));
        buf.push_back(static_cast<uint8_t>((v >> 24U) & 0xFFU));
    }

    void writeU64(uint64_t v) {
        for (uint32_t shift = 0U; shift < 64U; shift += 8U) {
            buf.push_back(static_cast<uint8_t>((v >> shift) & 0xFFULL));
        }
    }

  private:
    std::vector<uint8_t>& buf;
};

class BinaryReader final {
  public:
    explicit BinaryReader(std::span<const uint8_t> data) noexcept : view(data) {}

    [[nodiscard]] bool hasBytes(std::size_t count) const noexcept {
        return offset + count <= view.size();
    }

    [[nodiscard]] std::optional<uint8_t> readU8() noexcept {
        if (!hasBytes(1U)) {
            return std::nullopt;
        }
        return view[offset++];
    }

    [[nodiscard]] std::optional<uint16_t> readU16() noexcept {
        if (!hasBytes(2U)) {
            return std::nullopt;
        }
        const uint16_t v = static_cast<uint16_t>(view[offset]) |
                           static_cast<uint16_t>(static_cast<uint16_t>(view[offset + 1U]) << 8U);
        offset += 2U;
        return v;
    }

    [[nodiscard]] std::optional<int16_t> readI16() noexcept {
        const auto raw = readU16();
        if (!raw.has_value()) {
            return std::nullopt;
        }
        return static_cast<int16_t>(*raw);
    }

    [[nodiscard]] std::optional<uint32_t> readU32() noexcept {
        if (!hasBytes(4U)) {
            return std::nullopt;
        }
        const uint32_t v = static_cast<uint32_t>(view[offset]) |
                           (static_cast<uint32_t>(view[offset + 1U]) << 8U) |
                           (static_cast<uint32_t>(view[offset + 2U]) << 16U) |
                           (static_cast<uint32_t>(view[offset + 3U]) << 24U);
        offset += 4U;
        return v;
    }

    [[nodiscard]] std::optional<uint64_t> readU64() noexcept {
        if (!hasBytes(8U)) {
            return std::nullopt;
        }
        uint64_t v = 0ULL;
        for (std::size_t i = 0U; i < 8U; ++i) {
            v |= (static_cast<uint64_t>(view[offset + i]) << (i * 8U));
        }
        offset += 8U;
        return v;
    }

  private:
    std::span<const uint8_t> view;
    std::size_t offset{0U};
};

struct DecodedCohortDelta final {
    uint32_t entityId{0U};
    uint8_t dirtyMask{0U};
    QuantizedVec2 pos{};
    QuantizedVec2 vel{};
    uint16_t facing{0U};
    uint8_t packedFormationPosture{0U};
    uint64_t troopCount{0ULL};
    uint8_t moralePct{100U};
};

struct DecodedDeltaFrame final {
    uint8_t version{0U};
    SiegeNetOpcode opcode{SiegeNetOpcode::S2C_DELTA_SIEGE_UPDATE};
    uint32_t serverTick{0U};
    uint32_t ackSeq{0U};
    uint32_t ackBits{0U};
    std::vector<DecodedCohortDelta> deltas;
};

// Encodes ONLY dirty cohorts inside the observer's Spatial AOI neighborhood using bitmasked fields
inline std::vector<uint8_t>
encodeAoiDeltaFrame(const voxel::engine::SoaCohortStore& store,
                    std::span<const std::size_t> aoiEntityIndices, uint32_t serverTick,
                    uint32_t ackSeq, uint32_t ackBits, bool forceFullSnapshot = false) {
    std::vector<uint8_t> packet;
    packet.reserve(16U + aoiEntityIndices.size() * 18U);
    BinaryWriter w(packet);

    // 14-byte header: version(1) + opcode(1) + tick(4) + ackSeq(4) + ackBits(4) + count(2)
    w.writeU8(kWireProtocolVersion);
    w.writeU8(static_cast<uint8_t>(forceFullSnapshot ? SiegeNetOpcode::S2C_FULL_SIEGE_SNAPSHOT
                                                     : SiegeNetOpcode::S2C_DELTA_SIEGE_UPDATE));
    w.writeU32(serverTick);
    w.writeU32(ackSeq);
    w.writeU32(ackBits);

    // Reserve 2-byte count slot and backfill after filtering
    const std::size_t countPos = packet.size();
    w.writeU16(0U);

    uint16_t written = 0U;
    for (const std::size_t idx : aoiEntityIndices) {
        if (idx >= store.size()) {
            continue;
        }
        const uint8_t mask = forceFullSnapshot ? uint8_t{0x3FU} : store.dirtyMask[idx];
        if (mask == 0U) {
            continue;
        }
        w.writeU32(store.entityIds[idx]);
        w.writeU8(mask);

        if ((mask & static_cast<uint8_t>(CohortDirtyBit::Position)) != 0U) {
            w.writeI16(quantizeCoordMeters(store.posX[idx]));
            w.writeI16(quantizeCoordMeters(store.posZ[idx]));
        }
        if ((mask & static_cast<uint8_t>(CohortDirtyBit::Velocity)) != 0U) {
            w.writeI16(quantizeCoordMeters(store.velX[idx]));
            w.writeI16(quantizeCoordMeters(store.velZ[idx]));
        }
        if ((mask & static_cast<uint8_t>(CohortDirtyBit::Facing)) != 0U) {
            w.writeU16(quantizeAngleRad(store.facingRad[idx]));
        }
        if ((mask & static_cast<uint8_t>(CohortDirtyBit::FormationOrPosture)) != 0U) {
            const uint8_t packed =
                static_cast<uint8_t>((static_cast<uint8_t>(store.formation[idx]) << 4U) |
                                     (static_cast<uint8_t>(store.posture[idx]) & 0x0FU));
            w.writeU8(packed);
        }
        if ((mask & static_cast<uint8_t>(CohortDirtyBit::TroopCounts)) != 0U) {
            w.writeU64(store.troopCount[idx]);
        }
        if ((mask & static_cast<uint8_t>(CohortDirtyBit::Morale)) != 0U) {
            w.writeU8(store.moralePct[idx]);
        }
        ++written;
    }

    packet[countPos] = static_cast<uint8_t>(written & 0xFFU);
    packet[countPos + 1U] = static_cast<uint8_t>((written >> 8U) & 0xFFU);
    return packet;
}

[[nodiscard]] inline std::optional<DecodedDeltaFrame>
decodeAoiDeltaFrame(std::span<const uint8_t> bytes) {
    BinaryReader r(bytes);
    const auto ver = r.readU8();
    const auto op = r.readU8();
    const auto tick = r.readU32();
    const auto ackSeq = r.readU32();
    const auto ackBits = r.readU32();
    const auto count = r.readU16();
    if (!ver || !op || !tick || !ackSeq || !ackBits || !count || *ver != kWireProtocolVersion) {
        return std::nullopt;
    }

    DecodedDeltaFrame frame{};
    frame.version = *ver;
    frame.opcode = static_cast<SiegeNetOpcode>(*op);
    frame.serverTick = *tick;
    frame.ackSeq = *ackSeq;
    frame.ackBits = *ackBits;
    frame.deltas.reserve(*count);

    for (uint16_t i = 0U; i < *count; ++i) {
        const auto eid = r.readU32();
        const auto mask = r.readU8();
        if (!eid || !mask) {
            return std::nullopt;
        }
        DecodedCohortDelta d{};
        d.entityId = *eid;
        d.dirtyMask = *mask;

        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::Position)) != 0U) {
            const auto qx = r.readI16();
            const auto qz = r.readI16();
            if (!qx || !qz) {
                return std::nullopt;
            }
            d.pos = QuantizedVec2{*qx, *qz};
        }
        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::Velocity)) != 0U) {
            const auto vx = r.readI16();
            const auto vz = r.readI16();
            if (!vx || !vz) {
                return std::nullopt;
            }
            d.vel = QuantizedVec2{*vx, *vz};
        }
        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::Facing)) != 0U) {
            const auto ang = r.readU16();
            if (!ang) {
                return std::nullopt;
            }
            d.facing = *ang;
        }
        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::FormationOrPosture)) != 0U) {
            const auto fp = r.readU8();
            if (!fp) {
                return std::nullopt;
            }
            d.packedFormationPosture = *fp;
        }
        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::TroopCounts)) != 0U) {
            const auto cnt = r.readU64();
            if (!cnt) {
                return std::nullopt;
            }
            d.troopCount = *cnt;
        }
        if ((*mask & static_cast<uint8_t>(CohortDirtyBit::Morale)) != 0U) {
            const auto morale = r.readU8();
            if (!morale) {
                return std::nullopt;
            }
            d.moralePct = *morale;
        }
        frame.deltas.push_back(d);
    }

    return frame;
}

} // namespace voxel::net
