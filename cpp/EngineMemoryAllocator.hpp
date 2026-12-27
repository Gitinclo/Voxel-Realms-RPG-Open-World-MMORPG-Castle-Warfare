// SPDX-License-Identifier: Apache-2.0
// EngineMemoryAllocator.hpp - C++20 Cache-Aligned Monotonic Scratch Arena & O(1) Slab Pool Allocator
// Designed for zero-fragmentation, deterministic Android NDK ARM64 / Vulkan frame loops.

#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <new>
#include <span>
#include <type_traits>
#include <utility>

namespace voxel::memory {

inline constexpr std::size_t kDefaultCacheLineBytes = 64U;
inline constexpr std::size_t kDefaultScratchArenaBytes = 256U * 1024U; // 256 KiB

[[nodiscard]] constexpr bool isPowerOfTwo(std::size_t value) noexcept {
    return value != 0U && (value & (value - 1U)) == 0U;
}

[[nodiscard]] constexpr std::size_t alignUp(std::size_t offset, std::size_t alignment) noexcept {
    const std::size_t safeAlign = isPowerOfTwo(alignment) ? alignment : kDefaultCacheLineBytes;
    const std::size_t mask = safeAlign - 1U;
    return (offset + mask) & ~mask;
}

struct AlignedByteDeleter final {
    std::size_t alignment{kDefaultCacheLineBytes};

    void operator()(std::byte* ptr) const noexcept {
        if (ptr != nullptr) {
            ::operator delete[](ptr, std::align_val_t{alignment});
        }
    }
};

struct MemoryManagerTelemetry final {
    std::size_t scratchUsedBytes{0U};
    std::size_t scratchPeakBytes{0U};
    std::size_t scratchCapacityBytes{0U};
    std::size_t scratchAllocationCount{0U};
    uint64_t frameResetCount{0ULL};
    float scratchUtilizationPct{0.0F};
};

// ----------------------------------------------------------------------------
// 1. Monotonic Frame Scratch Arena (64-Byte Cache-Line Aligned, O(1) Frame Reset)
// ----------------------------------------------------------------------------
class alignas(kDefaultCacheLineBytes) MonotonicScratchArena final {
  public:
    explicit MonotonicScratchArena(std::size_t capacityBytes = kDefaultScratchArenaBytes)
        : capacity(std::max<std::size_t>(kDefaultCacheLineBytes, alignUp(capacityBytes, kDefaultCacheLineBytes))),
          buffer(static_cast<std::byte*>(
              ::operator new[](capacity, std::align_val_t{kDefaultCacheLineBytes}))) {}

    MonotonicScratchArena(const MonotonicScratchArena&) = delete;
    MonotonicScratchArena& operator=(const MonotonicScratchArena&) = delete;
    MonotonicScratchArena(MonotonicScratchArena&&) noexcept = default;
    MonotonicScratchArena& operator=(MonotonicScratchArena&&) noexcept = default;

    [[nodiscard]] void* allocate(std::size_t bytes,
                                 std::size_t alignment = 16U) noexcept {
        if (bytes == 0U || buffer == nullptr) {
            return nullptr;
        }
        const std::size_t clampedAlign =
            isPowerOfTwo(alignment) ? std::max<std::size_t>(alignment, alignof(std::max_align_t)) : 16U;
        const std::size_t alignedOffset = alignUp(usedBytes, clampedAlign);
        if (alignedOffset > capacity || bytes > (capacity - alignedOffset)) {
            return nullptr;
        }
        void* out = buffer.get() + alignedOffset;
        usedBytes = alignedOffset + bytes;
        peakBytes = std::max(peakBytes, usedBytes);
        ++allocationCount;
        return out;
    }

    template <typename T>
        requires std::is_trivially_destructible_v<T>
    [[nodiscard]] std::span<T> allocateArray(std::size_t count) noexcept {
        if (count == 0U) {
            return {};
        }
        if (count > (capacity / sizeof(T))) {
            return {};
        }
        void* mem = allocate(count * sizeof(T), alignof(T));
        if (mem == nullptr) {
            return {};
        }
        T* typed = static_cast<T*>(mem);
        for (std::size_t i = 0U; i < count; ++i) {
            std::construct_at(typed + i);
        }
        return std::span<T>(typed, count);
    }

    void resetFrame() noexcept {
        usedBytes = 0U;
        allocationCount = 0U;
        ++frameResetCount;
    }

    [[nodiscard]] std::size_t getUsedBytes() const noexcept { return usedBytes; }
    [[nodiscard]] std::size_t getPeakBytes() const noexcept { return peakBytes; }
    [[nodiscard]] std::size_t getCapacityBytes() const noexcept { return capacity; }
    [[nodiscard]] std::size_t getAllocationCount() const noexcept { return allocationCount; }
    [[nodiscard]] uint64_t getFrameResetCount() const noexcept { return frameResetCount; }

    [[nodiscard]] MemoryManagerTelemetry getTelemetry() const noexcept {
        const float util =
            capacity > 0U
                ? (static_cast<float>(usedBytes) / static_cast<float>(capacity)) * 100.0F
                : 0.0F;
        return MemoryManagerTelemetry{
            .scratchUsedBytes = usedBytes,
            .scratchPeakBytes = peakBytes,
            .scratchCapacityBytes = capacity,
            .scratchAllocationCount = allocationCount,
            .frameResetCount = frameResetCount,
            .scratchUtilizationPct = util,
        };
    }

  private:
    std::size_t capacity{0U};
    std::unique_ptr<std::byte[], AlignedByteDeleter> buffer;
    std::size_t usedBytes{0U};
    std::size_t peakBytes{0U};
    std::size_t allocationCount{0U};
    uint64_t frameResetCount{0ULL};
};

// ----------------------------------------------------------------------------
// 2. O(1) Fixed-Slab Pool Allocator (Deterministic Slot Reuse, Double-Free Guard)
// ----------------------------------------------------------------------------
template <typename T, std::size_t Capacity>
    requires(Capacity > 0U)
class alignas(kDefaultCacheLineBytes) FixedSlabPoolAllocator final {
  public:
    FixedSlabPoolAllocator() noexcept { resetAll(); }

    ~FixedSlabPoolAllocator() { resetAll(); }

    FixedSlabPoolAllocator(const FixedSlabPoolAllocator&) = delete;
    FixedSlabPoolAllocator& operator=(const FixedSlabPoolAllocator&) = delete;
    FixedSlabPoolAllocator(FixedSlabPoolAllocator&&) = delete;
    FixedSlabPoolAllocator& operator=(FixedSlabPoolAllocator&&) = delete;

    template <typename... Args>
    [[nodiscard]] T* acquire(Args&&... args) noexcept(std::is_nothrow_constructible_v<T, Args...>) {
        if (freeStackTop == 0U) {
            return nullptr;
        }
        const std::size_t slotIdx = static_cast<std::size_t>(freeSlots[--freeStackTop]);
        inUse[slotIdx] = true;
        ++activeObjects;
        T* ptr = slotPtr(slotIdx);
        std::construct_at(ptr, std::forward<Args>(args)...);
        return ptr;
    }

    bool release(T* ptr) noexcept {
        if (ptr == nullptr) {
            return false;
        }
        const auto baseAddr = reinterpret_cast<std::uintptr_t>(storage.data());
        const auto ptrAddr = reinterpret_cast<std::uintptr_t>(ptr);
        const std::uintptr_t totalBytes = static_cast<std::uintptr_t>(Capacity) * kSlotStrideBytes;
        if (ptrAddr < baseAddr || ptrAddr >= (baseAddr + totalBytes)) {
            return false;
        }
        const std::uintptr_t offset = ptrAddr - baseAddr;
        if ((offset % kSlotStrideBytes) != 0U) {
            return false;
        }
        const std::size_t slotIdx = static_cast<std::size_t>(offset / kSlotStrideBytes);
        if (!inUse[slotIdx]) {
            return false; // Double-free guard
        }
        std::destroy_at(ptr);
        inUse[slotIdx] = false;
        --activeObjects;
        freeSlots[freeStackTop++] = static_cast<uint32_t>(slotIdx);
        return true;
    }

    void resetAll() noexcept {
        for (std::size_t i = 0U; i < Capacity; ++i) {
            if (inUse[i]) {
                std::destroy_at(slotPtr(i));
                inUse[i] = false;
            }
            freeSlots[i] = static_cast<uint32_t>(Capacity - 1U - i);
        }
        freeStackTop = Capacity;
        activeObjects = 0U;
    }

    [[nodiscard]] std::size_t activeCount() const noexcept { return activeObjects; }
    [[nodiscard]] std::size_t freeCount() const noexcept { return Capacity - activeObjects; }
    [[nodiscard]] constexpr std::size_t capacity() const noexcept { return Capacity; }

  private:
    static constexpr std::size_t kSlotStrideBytes = alignUp(sizeof(T), alignof(T));

    struct alignas(alignof(T)) RawSlot final {
        std::array<std::byte, kSlotStrideBytes> bytes{};
    };

    static_assert(sizeof(RawSlot) == kSlotStrideBytes,
                  "RawSlot size must equal kSlotStrideBytes for O(1) pointer arithmetic");

    [[nodiscard]] T* slotPtr(std::size_t index) noexcept {
        return std::launder(reinterpret_cast<T*>(storage[index].bytes.data()));
    }

    std::array<RawSlot, Capacity> storage{};
    std::array<uint32_t, Capacity> freeSlots{};
    std::array<bool, Capacity> inUse{};
    std::size_t freeStackTop{Capacity};
    std::size_t activeObjects{0U};
};

} // namespace voxel::memory
