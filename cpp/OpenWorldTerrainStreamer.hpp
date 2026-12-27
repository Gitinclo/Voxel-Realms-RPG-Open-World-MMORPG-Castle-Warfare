// SPDX-License-Identifier: Apache-2.0
// OpenWorldTerrainStreamer.hpp - C++20 Cache-Aligned Chunk Streaming, Multi-LOD Mesh Synthesis,
// Frustum Culling, and Android NDK Memory-Trim Optimized Heightmap Engine.

#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <span>
#include <unordered_map>
#include <vector>

#if defined(__ARM_NEON) || defined(__aarch64__)
#include <arm_neon.h>
#endif

namespace voxel::terrain {

inline constexpr float kChunkSizeMeters = 64.0F;
inline constexpr std::size_t kMaxCachedChunksDefault = 128U;
inline constexpr std::size_t kMaxCachedChunksTrimmed = 36U;

enum class TerrainLod : uint8_t {
    Lod0_Ultra = 0,        // 16x16 cells (289 verts) - distance <= 128m
    Lod1_High = 1,         // 8x8 cells (81 verts)    - distance <= 256m
    Lod2_Medium = 2,       // 4x4 cells (25 verts)    - distance <= 512m
    Lod3_Silhouette = 3,   // 2x2 cells (9 verts)     - distance <= 1024m
};

enum class BiomeType : uint8_t {
    Water = 0,
    Plains = 1,
    Forest = 2,
    MountainRock = 3,
    CelestialSnow = 4,
};

struct ChunkCoord final {
    int32_t cx{0};
    int32_t cz{0};

    [[nodiscard]] constexpr bool operator==(const ChunkCoord& o) const noexcept = default;
};

struct ChunkCoordHash final {
    [[nodiscard]] std::size_t operator()(const ChunkCoord& c) const noexcept {
        const uint64_t ux = static_cast<uint64_t>(static_cast<uint32_t>(c.cx));
        const uint64_t uz = static_cast<uint64_t>(static_cast<uint32_t>(c.cz));
        const uint64_t packed = (ux << 32U) | uz;
        // SplitMix64 hash avalanche
        uint64_t z = packed + 0x9E3779B97F4A7C15ULL;
        z = (z ^ (z >> 30U)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27U)) * 0x94D049BB133111EBULL;
        return static_cast<std::size_t>(z ^ (z >> 31U));
    }
};

struct alignas(16) TerrainVertex final {
    float posX{0.0F};
    float posY{0.0F};
    float posZ{0.0F};
    float normalX{0.0F};
    float normalY{1.0F};
    float normalZ{0.0F};
    float weightPlains{1.0F};
    float weightRock{0.0F};
    float weightSnow{0.0F};
    float ambientOcclusion{1.0F};
};

struct Aabb3D final {
    float minX{0.0F};
    float minY{0.0F};
    float minZ{0.0F};
    float maxX{0.0F};
    float maxY{0.0F};
    float maxZ{0.0F};
};

struct FrustumPlane final {
    float nx{0.0F};
    float ny{0.0F};
    float nz{0.0F};
    float d{0.0F};

    [[nodiscard]] float distanceToPoint(float px, float py, float pz) const noexcept {
        return nx * px + ny * py + nz * pz + d;
    }
};

struct CameraFrustum final {
    std::array<FrustumPlane, 6> planes{};

    [[nodiscard]] bool intersectsAabb(const Aabb3D& box) const noexcept {
        for (const auto& plane : planes) {
            // Find positive vertex along plane normal
            const float px = plane.nx > 0.0F ? box.maxX : box.minX;
            const float py = plane.ny > 0.0F ? box.maxY : box.minY;
            const float pz = plane.nz > 0.0F ? box.maxZ : box.minZ;
            if (plane.distanceToPoint(px, py, pz) < 0.0F) {
                return false; // Box is outside this plane
            }
        }
        return true;
    }
};

struct ChunkMeshRecord final {
    ChunkCoord coord{};
    TerrainLod currentLod{TerrainLod::Lod0_Ultra};
    Aabb3D bounds{};
    std::vector<TerrainVertex> vertices{};
    uint64_t lastAccessTick{0ULL};
    bool isVisible{false};
};

struct TerrainStreamerMetrics final {
    std::size_t totalCachedChunks{0U};
    std::size_t visibleChunks{0U};
    std::size_t culledChunks{0U};
    std::size_t generatedChunksThisUpdate{0U};
    std::size_t evictedChunksThisUpdate{0U};
    std::size_t estimatedMemoryBytes{0U};
    float cameraDistanceFarthestVisibleMeters{0.0F};
};

// ----------------------------------------------------------------------------
// Deterministic Multi-Octave Fractal Noise Generator for Terrain Heightmaps
// ----------------------------------------------------------------------------
class FractalTerrainNoise final {
public:
    explicit constexpr FractalTerrainNoise(uint32_t seed = 0x5EED1234U) noexcept : masterSeed(seed) {}

    [[nodiscard]] float evaluateElevation(float wx, float wz) const noexcept {
        // Multi-octave fractal synthesis
        const float c1 = sampleOctave(wx * 0.0012F, wz * 0.0012F, masterSeed);        // Continental shape (800m wavelength)
        const float c2 = sampleOctave(wx * 0.0045F, wz * 0.0045F, masterSeed + 101U); // Hills & Valleys (220m wavelength)
        const float c3 = sampleOctave(wx * 0.0180F, wz * 0.0180F, masterSeed + 202U); // Mountain Ridges (55m wavelength)
        const float c4 = sampleOctave(wx * 0.0750F, wz * 0.0750F, masterSeed + 303U); // Crags & Micro-relief (13m)

        // Ridge sharpening for mountain peaks
        const float ridge = 1.0F - std::abs(c3 * 2.0F - 1.0F);

        float elevation = (c1 * 0.55F + c2 * 0.25F + (ridge * ridge) * 0.15F + c4 * 0.05F) * 160.0F;

        // Sea level / river basin carving
        if (elevation < 6.0F) {
            elevation = 6.0F + (elevation - 6.0F) * 0.35F;
        }
        return elevation;
    }

private:
    uint32_t masterSeed;

    [[nodiscard]] static float sampleOctave(float x, float z, uint32_t seed) noexcept {
        const int32_t xi = static_cast<int32_t>(std::floor(x));
        const int32_t zi = static_cast<int32_t>(std::floor(z));
        const float xf = x - static_cast<float>(xi);
        const float zf = z - static_cast<float>(zi);

        // Quintic smoothstep: 6t^5 - 15t^4 + 10t^3
        const float u = xf * xf * xf * (xf * (xf * 6.0F - 15.0F) + 10.0F);
        const float v = zf * zf * zf * (zf * (zf * 6.0F - 15.0F) + 10.0F);

        const float g00 = pseudoRandomGradient(xi, zi, seed, xf, zf);
        const float g10 = pseudoRandomGradient(xi + 1, zi, seed, xf - 1.0F, zf);
        const float g01 = pseudoRandomGradient(xi, zi + 1, seed, xf, zf - 1.0F);
        const float g11 = pseudoRandomGradient(xi + 1, zi + 1, seed, xf - 1.0F, zf - 1.0F);

        const float x1 = g00 + u * (g10 - g00);
        const float x2 = g01 + u * (g11 - g01);
        return (x1 + v * (x2 - x1) + 1.0F) * 0.5F; // normalize to [0..1]
    }

    [[nodiscard]] static float pseudoRandomGradient(int32_t ix, int32_t iz, uint32_t seed, float rx, float rz) noexcept {
        uint32_t h = seed ^ (static_cast<uint32_t>(ix) * 0x85EBCA6BU) ^ (static_cast<uint32_t>(iz) * 0xC2B2AE35U);
        h ^= (h >> 16U);
        h *= 0x7FEB352DU;
        h ^= (h >> 15U);

        // 8 gradient unit directions
        constexpr std::array<float, 8> kGradX{{1.0F, -1.0F, 0.0F, 0.0F, 0.7071F, -0.7071F, 0.7071F, -0.7071F}};
        constexpr std::array<float, 8> kGradZ{{0.0F, 0.0F, 1.0F, -1.0F, 0.7071F, 0.7071F, -0.7071F, -0.7071F}};
        const std::size_t idx = h & 0x07U;
        return kGradX[idx] * rx + kGradZ[idx] * rz;
    }
};

// ----------------------------------------------------------------------------
// High-Performance Open-World Terrain Streamer Core for Android & Vulkan
// ----------------------------------------------------------------------------
class OpenWorldTerrainStreamer final {
public:
    explicit OpenWorldTerrainStreamer(uint32_t worldSeed = 0x5EED9876U,
                                      std::size_t maxCache = kMaxCachedChunksDefault)
        : noiseGen(worldSeed), maxCachedChunks(maxCache) {}

    void setMaxCachedChunks(std::size_t maxChunks) noexcept {
        maxCachedChunks = std::max<std::size_t>(16U, maxChunks);
    }

    [[nodiscard]] std::size_t getMaxCachedChunks() const noexcept { return maxCachedChunks; }

    // Android low-memory trim handler: prunes memory footprint immediately and returns number of evicted chunks
    std::size_t onTrimMemory(uint32_t androidTrimLevel) noexcept {
        // TRIM_MEMORY_RUNNING_CRITICAL = 15 or higher
        if (androidTrimLevel >= 15U) {
            maxCachedChunks = kMaxCachedChunksTrimmed;
            return evictDistantChunksToFitBudget();
        } else if (androidTrimLevel >= 10U) {
            maxCachedChunks = (kMaxCachedChunksDefault + kMaxCachedChunksTrimmed) / 2U;
            return evictDistantChunksToFitBudget();
        }
        return 0U;
    }

    // Convenient directional camera stream evaluator with built-in frustum plane calculation
    TerrainStreamerMetrics streamTerrain(float camX, float camY, float camZ,
                                        float lookDirX, float lookDirY, float lookDirZ,
                                        float fovDeg = 75.0F,
                                        float streamRadiusMeters = 512.0F) {
        CameraFrustum frustum{};
        const float len = std::sqrt(lookDirX * lookDirX + lookDirY * lookDirY + lookDirZ * lookDirZ);
        const float invLen = len > 1e-4F ? (1.0F / len) : 1.0F;
        const float fwdX = lookDirX * invLen;
        const float fwdY = lookDirY * invLen;
        const float fwdZ = lookDirZ * invLen;

        // Near plane: in front of camera
        frustum.planes[0] = FrustumPlane{fwdX, fwdY, fwdZ, -(fwdX * camX + fwdY * camY + fwdZ * camZ) - 0.5F};
        // Far plane: up to streamRadiusMeters
        frustum.planes[1] = FrustumPlane{-fwdX, -fwdY, -fwdZ, (fwdX * camX + fwdY * camY + fwdZ * camZ) + streamRadiusMeters};

        // Right & Left planes from half FOV angle
        const float halfFovRad = (fovDeg * 0.5F) * (3.14159265F / 180.0F);
        const float cosHalf = std::cos(halfFovRad);
        const float sinHalf = std::sin(halfFovRad);

        // Approximate horizontal right vector (cross fwd with world up (0,1,0))
        float rightX = fwdZ;
        float rightZ = -fwdX;
        const float rightLen = std::sqrt(rightX * rightX + rightZ * rightZ);
        if (rightLen > 1e-4F) {
            rightX /= rightLen;
            rightZ /= rightLen;
        } else {
            rightX = 1.0F;
            rightZ = 0.0F;
        }

        // Left plane normal points inward (towards right + forward)
        const float leftNx = rightX * cosHalf + fwdX * sinHalf;
        const float leftNz = rightZ * cosHalf + fwdZ * sinHalf;
        frustum.planes[2] = FrustumPlane{leftNx, 0.0F, leftNz, -(leftNx * camX + leftNz * camZ)};

        // Right plane normal points inward (towards left + forward)
        const float rightNx = -rightX * cosHalf + fwdX * sinHalf;
        const float rightNz = -rightZ * cosHalf + fwdZ * sinHalf;
        frustum.planes[3] = FrustumPlane{rightNx, 0.0F, rightNz, -(rightNx * camX + rightNz * camZ)};

        // Top and bottom planes (permissive vertical range)
        frustum.planes[4] = FrustumPlane{0.0F, 1.0F, 0.0F, -camY + 300.0F};
        frustum.planes[5] = FrustumPlane{0.0F, -1.0F, 0.0F, camY + 300.0F};

        return updateCameraStreaming(camX, camY, camZ, frustum, streamRadiusMeters);
    }

    // Updates camera position, evaluates frustum culling, streams necessary chunks, and returns metrics
    TerrainStreamerMetrics updateCameraStreaming(float camX, float camY, float camZ,
                                                const CameraFrustum& frustum,
                                                float streamRadiusMeters = 512.0F) {
        ++currentTick;
        std::size_t generatedCount = 0U;
        std::size_t visibleCount = 0U;
        std::size_t culledCount = 0U;
        float farthestDist = 0.0F;

        const int32_t centerCx = static_cast<int32_t>(std::floor(camX / kChunkSizeMeters));
        const int32_t centerCz = static_cast<int32_t>(std::floor(camZ / kChunkSizeMeters));
        const int32_t chunkRadius = static_cast<int32_t>(std::ceil(streamRadiusMeters / kChunkSizeMeters));

        // 1. Stream or update LOD for all chunks in the streaming radius
        for (int32_t dz = -chunkRadius; dz <= chunkRadius; ++dz) {
            for (int32_t dx = -chunkRadius; dx <= chunkRadius; ++dx) {
                const ChunkCoord coord{centerCx + dx, centerCz + dz};
                const float chunkCenterX = (static_cast<float>(coord.cx) + 0.5F) * kChunkSizeMeters;
                const float chunkCenterZ = (static_cast<float>(coord.cz) + 0.5F) * kChunkSizeMeters;

                const float distSq = (chunkCenterX - camX) * (chunkCenterX - camX) +
                                     (chunkCenterZ - camZ) * (chunkCenterZ - camZ);
                const float dist = std::sqrt(distSq);

                if (dist > streamRadiusMeters) {
                    continue; // Beyond streaming sphere
                }

                // Determine target LOD based on distance
                const TerrainLod targetLod = selectLodForDistance(dist);

                auto it = chunkCache.find(coord);
                if (it == chunkCache.end()) {
                    // Check capacity before generating
                    if (chunkCache.size() >= maxCachedChunks) {
                        evictOldestChunk();
                    }
                    ChunkMeshRecord newChunk = generateChunkMesh(coord, targetLod);
                    newChunk.lastAccessTick = currentTick;
                    it = chunkCache.emplace(coord, std::move(newChunk)).first;
                    ++generatedCount;
                } else if (it->second.currentLod != targetLod) {
                    // Re-tessellate at updated LOD level
                    it->second = generateChunkMesh(coord, targetLod);
                    it->second.lastAccessTick = currentTick;
                } else {
                    it->second.lastAccessTick = currentTick;
                }

                // 2. Frustum Culling against chunk AABB
                const bool visible = frustum.intersectsAabb(it->second.bounds);
                it->second.isVisible = visible;

                if (visible) {
                    ++visibleCount;
                    farthestDist = std::max(farthestDist, dist);
                } else {
                    ++culledCount;
                }
            }
        }

        // 3. Evict excess chunks beyond budget
        const std::size_t evictedCount = evictDistantChunksToFitBudget();

        // 4. Calculate total memory
        std::size_t totalBytes = 0U;
        for (const auto& [coord, mesh] : chunkCache) {
            (void)coord;
            totalBytes += sizeof(ChunkMeshRecord) + mesh.vertices.size() * sizeof(TerrainVertex);
        }

        (void)camY;
        return TerrainStreamerMetrics{
            .totalCachedChunks = chunkCache.size(),
            .visibleChunks = visibleCount,
            .culledChunks = culledCount,
            .generatedChunksThisUpdate = generatedCount,
            .evictedChunksThisUpdate = evictedCount,
            .estimatedMemoryBytes = totalBytes,
            .cameraDistanceFarthestVisibleMeters = farthestDist,
        };
    }

    [[nodiscard]] const std::unordered_map<ChunkCoord, ChunkMeshRecord, ChunkCoordHash>&
    getLoadedChunks() const noexcept {
        return chunkCache;
    }

    // Zero-copy export of visible chunk vertices into a contiguous destination span for GPU upload
    std::size_t exportVisibleMeshVertices(std::span<TerrainVertex> outSpan) const noexcept {
        std::size_t written = 0U;
        for (const auto& [coord, mesh] : chunkCache) {
            (void)coord;
            if (!mesh.isVisible || mesh.vertices.empty()) continue;
            const std::size_t count = std::min(mesh.vertices.size(), outSpan.size() - written);
            std::copy_n(mesh.vertices.data(), count, outSpan.data() + written);
            written += count;
            if (written >= outSpan.size()) break;
        }
        return written;
    }

    [[nodiscard]] float getElevationAt(float worldX, float worldZ) const noexcept {
        return noiseGen.evaluateElevation(worldX, worldZ);
    }

private:
    FractalTerrainNoise noiseGen;
    std::size_t maxCachedChunks{kMaxCachedChunksDefault};
    uint64_t currentTick{0ULL};
    std::unordered_map<ChunkCoord, ChunkMeshRecord, ChunkCoordHash> chunkCache;

    [[nodiscard]] static constexpr TerrainLod selectLodForDistance(float dist) noexcept {
        if (dist <= 128.0F) return TerrainLod::Lod0_Ultra;
        if (dist <= 256.0F) return TerrainLod::Lod1_High;
        if (dist <= 512.0F) return TerrainLod::Lod2_Medium;
        return TerrainLod::Lod3_Silhouette;
    }

    [[nodiscard]] ChunkMeshRecord generateChunkMesh(ChunkCoord coord, TerrainLod lod) const {
        ChunkMeshRecord record{};
        record.coord = coord;
        record.currentLod = lod;

        // Subdivisions per chunk edge based on LOD
        uint32_t subdivisions = 16U; // LOD 0 = 16x16 quads (17x17 verts)
        switch (lod) {
            case TerrainLod::Lod0_Ultra: subdivisions = 16U; break;
            case TerrainLod::Lod1_High: subdivisions = 8U; break;
            case TerrainLod::Lod2_Medium: subdivisions = 4U; break;
            case TerrainLod::Lod3_Silhouette: subdivisions = 2U; break;
        }

        const uint32_t vertCountPerEdge = subdivisions + 1U;
        const std::size_t totalVerts = static_cast<std::size_t>(vertCountPerEdge * vertCountPerEdge);
        record.vertices.resize(totalVerts);

        const float step = kChunkSizeMeters / static_cast<float>(subdivisions);
        const float originX = static_cast<float>(coord.cx) * kChunkSizeMeters;
        const float originZ = static_cast<float>(coord.cz) * kChunkSizeMeters;

        float minY = 1e9F;
        float maxY = -1e9F;

        for (uint32_t iz = 0U; iz < vertCountPerEdge; ++iz) {
            for (uint32_t ix = 0U; ix < vertCountPerEdge; ++ix) {
                const std::size_t vIdx = iz * vertCountPerEdge + ix;
                const float wx = originX + static_cast<float>(ix) * step;
                const float wz = originZ + static_cast<float>(iz) * step;
                const float wy = noiseGen.evaluateElevation(wx, wz);

                minY = std::min(minY, wy);
                maxY = std::max(maxY, wy);

                // Compute normal via central difference
                constexpr float eps = 0.5F;
                const float hL = noiseGen.evaluateElevation(wx - eps, wz);
                const float hR = noiseGen.evaluateElevation(wx + eps, wz);
                const float hD = noiseGen.evaluateElevation(wx, wz - eps);
                const float hU = noiseGen.evaluateElevation(wx, wz + eps);

                const float nx = (hL - hR) / (2.0F * eps);
                const float nz = (hD - hU) / (2.0F * eps);
                const float ny = 1.0F;
                const float invLen = 1.0F / std::sqrt(nx * nx + ny * ny + nz * nz);

                // Biome weight splatting based on elevation & slope
                const float slope = 1.0F - (ny * invLen); // 0 = flat, 1 = vertical cliff
                float weightRock = std::clamp((slope - 0.25F) * 3.0F + (wy - 90.0F) * 0.02F, 0.0F, 1.0F);
                float weightSnow = std::clamp((wy - 120.0F) * 0.035F, 0.0F, 1.0F);
                float weightPlains = std::clamp(1.0F - weightRock - weightSnow, 0.0F, 1.0F);

                // Ambient occlusion approximation: valleys are darker
                const float ao = std::clamp(1.0F - (hL + hR + hD + hU - 4.0F * wy) * 0.08F, 0.45F, 1.0F);

                record.vertices[vIdx] = TerrainVertex{
                    .posX = wx,
                    .posY = wy,
                    .posZ = wz,
                    .normalX = nx * invLen,
                    .normalY = ny * invLen,
                    .normalZ = nz * invLen,
                    .weightPlains = weightPlains,
                    .weightRock = weightRock,
                    .weightSnow = weightSnow,
                    .ambientOcclusion = ao,
                };
            }
        }

        record.bounds = Aabb3D{
            .minX = originX,
            .minY = minY - 1.0F,
            .minZ = originZ,
            .maxX = originX + kChunkSizeMeters,
            .maxY = maxY + 1.0F,
            .maxZ = originZ + kChunkSizeMeters,
        };
        return record;
    }

    void evictOldestChunk() {
        if (chunkCache.empty()) return;
        auto oldestIt = chunkCache.begin();
        uint64_t oldestTick = oldestIt->second.lastAccessTick;
        for (auto it = chunkCache.begin(); it != chunkCache.end(); ++it) {
            if (it->second.lastAccessTick < oldestTick) {
                oldestTick = it->second.lastAccessTick;
                oldestIt = it;
            }
        }
        chunkCache.erase(oldestIt);
    }

    std::size_t evictDistantChunksToFitBudget() {
        std::size_t evicted = 0U;
        while (chunkCache.size() > maxCachedChunks) {
            evictOldestChunk();
            ++evicted;
        }
        return evicted;
    }
};

} // namespace voxel::terrain
