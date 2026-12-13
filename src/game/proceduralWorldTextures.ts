/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

// ============================================================================
// 1024x1024 MULTI-CHANNEL HD PROCEDURAL PBR TEXTURES (Albedo + Normal + Bump)
// ============================================================================

export const textureCache = new Map<string, THREE.CanvasTexture>();

export function getOrCreateCanvasTexture(
  key: string,
  size: number,
  isColorMap: boolean,
  repeat: number,
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 16;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.userData.drawFn = drawFn;
  tex.userData.activeResolutionPx = size;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getGrassAlbedoTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('grass_albedo_1024', 1024, true, 1, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#3cb371');
    grad.addColorStop(0.5, '#43a047');
    grad.addColorStop(1, '#2e7d32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Rich organic clover & soil micro-patches
    for (let p = 0; p < 180; p++) {
      const px = (p * 173) % s;
      const py = (p * 311) % s;
      const rad = 18 + (p % 5) * 8;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(34, 197, 94, 0.25)' : 'rgba(21, 128, 61, 0.28)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6,000 crisp individual grass blades & wildflower specks
    for (let i = 0; i < 6000; i++) {
      const x = (i * 97) % s;
      const y = (i * 181) % s;
      ctx.fillStyle =
        i % 5 === 0
          ? '#1b5e20'
          : i % 5 === 1
            ? '#66bb6a'
            : i % 5 === 2
              ? '#86efac'
              : i % 5 === 3
                ? '#4ade80'
                : '#388e3c';
      ctx.fillRect(x, y, 3, 12);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, s - 6, s - 6);
  });
}

export function getGrassNormalTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('grass_normal_1024', 1024, false, 1, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4800; i++) {
      const x = (i * 97) % s;
      const y = (i * 181) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgb(168, 148, 245)' : 'rgb(92, 110, 245)';
      ctx.fillRect(x, y, 4, 12);
    }
  });
}

export function getStoneMasonryTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('stone_masonry_1024', 1024, true, 1, (ctx, s) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const cols = 4;
      const colW = s / cols;
      const offset = (r % 2) * (colW / 2);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const shade = ((r * 7 + c * 13) % 7) * 5 - 12;
        ctx.fillStyle = `rgb(${118 + shade}, ${136 + shade}, ${152 + shade})`;
        ctx.fillRect(x + 5, y + 5, colW - 10, rowH - 10);

        // Chiseled specular top/left bevel highlight & bottom/right shadow
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 5, y + 5, colW - 10, 7);
        ctx.fillRect(x + 5, y + 5, 7, rowH - 10);
        ctx.fillStyle = 'rgba(15,23,42,0.36)';
        ctx.fillRect(x + 5, y + rowH - 12, colW - 10, 7);
        ctx.fillRect(x + colW - 12, y + 5, 7, rowH - 10);

        // Micro-quarry grain & mineral flecks
        for (let g = 0; g < 18; g++) {
          const gx = x + 14 + ((g * 37 + r * 19) % Math.max(10, colW - 28));
          const gy = y + 14 + ((g * 23 + c * 31) % Math.max(10, rowH - 28));
          ctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.16)';
          ctx.fillRect(gx, gy, 4, 4);
        }
      }
    }
  });
}

export function getStoneNormalMapTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('stone_normal_1024', 1024, false, 1, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const cols = 4;
      const colW = s / cols;
      const offset = (r % 2) * (colW / 2);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        ctx.fillStyle = 'rgb(128, 225, 235)';
        ctx.fillRect(x + 4, y + 4, colW - 8, 10);
        ctx.fillStyle = 'rgb(128, 35, 235)';
        ctx.fillRect(x + 4, y + rowH - 14, colW - 8, 10);
        ctx.fillStyle = 'rgb(40, 128, 235)';
        ctx.fillRect(x + 4, y + 4, 10, rowH - 8);
        ctx.fillStyle = 'rgb(218, 128, 235)';
        ctx.fillRect(x + colW - 14, y + 4, 10, rowH - 8);
      }
    }
  });
}

export function getStoneBumpTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('stone_bump_1024', 1024, false, 1, (ctx, s) => {
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const cols = 4;
      const colW = s / cols;
      const offset = (r % 2) * (colW / 2);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        ctx.fillStyle = '#e5e5e5';
        ctx.fillRect(x + 6, y + 6, colW - 12, rowH - 12);
      }
    }
  });
}

export function getWoodBarkTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('wood_bark_1024', 1024, true, 1, (ctx, s) => {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 220; i++) {
      const x = (i * 17) % s;
      ctx.fillStyle = i % 3 === 0 ? '#3e2723' : i % 3 === 1 ? '#4e342e' : '#6d4c41';
      ctx.fillRect(x, 0, 7, s);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 1, 0, 2, s);
    }
  });
}

export function getWoodNormalTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('wood_normal_1024', 1024, false, 1, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 220; i++) {
      const x = (i * 17) % s;
      ctx.fillStyle = 'rgb(195, 128, 240)';
      ctx.fillRect(x, 0, 3, s);
      ctx.fillStyle = 'rgb(65, 128, 240)';
      ctx.fillRect(x + 3, 0, 3, s);
    }
  });
}

export function getDamascusArmorNormalTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('armor_normal_1024', 1024, false, 2, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    const step = 32;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        const ox = ((y / step) % 2) * (step / 2);
        ctx.strokeStyle = 'rgb(195, 205, 245)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + ox, y, step * 0.48, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = 'rgb(65, 60, 240)';
        ctx.beginPath();
        ctx.arc(x + ox, y + 3, step * 0.48, 0, Math.PI);
        ctx.stroke();
      }
    }
  });
}

export function getGlazedRoofTileTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('roof_tile_1024', 1024, true, 2, (ctx, s) => {
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, 0, s, s);
    const cols = 16;
    const rows = 16;
    const cw = s / cols;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const grad = ctx.createLinearGradient(x, y, x + cw, y);
        grad.addColorStop(0, '#9a3412');
        grad.addColorStop(0.5, '#fb923c');
        grad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 3);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
        ctx.fillRect(x + 2, y + rh - 5, cw - 4, 3);
      }
    }
  });
}

export function getWaterNormalBumpTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('water_normal_1024', 1024, false, 20, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const nx =
          Math.sin((x / s) * Math.PI * 8) * 38 + Math.cos(((x + y) / s) * Math.PI * 16) * 18 + 128;
        const ny =
          Math.cos((y / s) * Math.PI * 8) * 38 + Math.sin(((x - y) / s) * Math.PI * 16) * 18 + 128;
        ctx.fillStyle = `rgb(${Math.floor(nx)},${Math.floor(ny)},245)`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
  });
}

/**
 * Baked Lightmap & Ambient Occlusion Master Texture (Used for Mobile Baked Lighting
 * and PC/Console Hybrid Base Lightmap + Real-time Shadows)
 */
export function getBakedLightmapTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('baked_lightmap_1024', 1024, false, 1, (ctx, s) => {
    const radGrad = ctx.createRadialGradient(
      s * 0.5,
      s * 0.5,
      s * 0.08,
      s * 0.5,
      s * 0.5,
      s * 0.68
    );
    radGrad.addColorStop(0, '#ffffff');
    radGrad.addColorStop(0.65, '#e2e8f0');
    radGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, s, s);

    // Soft baked crevice ambient occlusion around block borders
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, s - 18, s - 18);
  });
}
