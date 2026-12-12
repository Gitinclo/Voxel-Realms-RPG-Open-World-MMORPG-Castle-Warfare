/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive 1,000,000 km BRBGW Spherical Planet Orbital View & Walkable Surface Bridge.
 * Supports smooth exponential zoom from 2,500,000 km orbit down to 1 m walkable surface drop.
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Globe, Layers, MapPin, Rocket, X } from 'lucide-react';
import {
  BRBGW_BAND_LIST,
  BRBGW_PALETTE,
  type BrbgwBandId,
  type BrbgwBandSpec,
  GpuLruTileCache,
  ORBITAL_MAX_ALTITUDE_KM,
  ORBITAL_MIN_ALTITUDE_KM,
  PLANET_RADIUS_KM,
  buildOrbitalBrbgwPlanetMesh,
  computeRteOffsetMeters,
  computeSurfaceAnchorFrame,
  evaluatePlanetaryQuadtreeLod,
  latLonToUnitSphere,
  planetaryCoordsToWorldKm,
  unitSphereToLatLon,
} from '../game/planetaryBrbgwEngine';
import { sound } from '../game/audio';

interface OrbitalPlanetOverlayProps {
  onClose: () => void;
  onLandOnSurface: (band: BrbgwBandSpec) => void;
  initialBandId?: BrbgwBandId;
}

const LOG_MIN = Math.log10(ORBITAL_MIN_ALTITUDE_KM); // -3 (1 meter)
const LOG_MAX = Math.log10(ORBITAL_MAX_ALTITUDE_KM); // ~6.3979 (2,500,000 km)

function altitudeToSlider(altitudeKm: number): number {
  const clamped = Math.max(ORBITAL_MIN_ALTITUDE_KM, Math.min(ORBITAL_MAX_ALTITUDE_KM, altitudeKm));
  return ((Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100;
}

function sliderToAltitude(sliderVal: number): number {
  const t = Math.max(0, Math.min(1, sliderVal / 100));
  return Math.pow(10, LOG_MIN + t * (LOG_MAX - LOG_MIN));
}

function formatAltitude(altitudeKm: number): string {
  if (altitudeKm < 1) {
    return `${Math.max(1, Math.round(altitudeKm * 1_000)).toLocaleString()} m`;
  }
  if (altitudeKm < 100) {
    return `${altitudeKm.toFixed(1)} km`;
  }
  return `${Math.round(altitudeKm).toLocaleString()} km`;
}

export const OrbitalPlanetOverlay: React.FC<OrbitalPlanetOverlayProps> = ({
  onClose,
  onLandOnSurface,
  initialBandId = 'green',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedBandId, setSelectedBandId] = useState<BrbgwBandId>(initialBandId);
  const [altitudeKm, setAltitudeKm] = useState<number>(1_200_000);
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(false);
  const [isDescending, setIsDescending] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState(() => {
    const spec = BRBGW_PALETTE[initialBandId];
    const lod = evaluatePlanetaryQuadtreeLod({
      altitudeKm: 1_200_000,
      observerUnitDir: latLonToUnitSphere(spec.defaultLatDeg, spec.defaultLonDeg),
    });
    return {
      latDeg: spec.defaultLatDeg,
      lonDeg: spec.defaultLonDeg,
      activeNodes: lod.leaves.length,
      maxDepth: lod.maxDepthReached,
      pixelsPerKm2: lod.localPixelsPerKm2,
      metersPerPixel: lod.metersPerPixel,
      rteJitterMeters: 0,
      cachedTiles: 0,
    };
  });

  const selectedBand = BRBGW_PALETTE[selectedBandId];

  // Shared mutable camera state between React controls and WebGL loop
  const orbitStateRef = useRef({
    latDeg: BRBGW_PALETTE[initialBandId].defaultLatDeg,
    lonDeg: BRBGW_PALETTE[initialBandId].defaultLonDeg,
    targetLatDeg: BRBGW_PALETTE[initialBandId].defaultLatDeg,
    targetLonDeg: BRBGW_PALETTE[initialBandId].defaultLonDeg,
    altitudeKm: 1_200_000,
    targetAltitudeKm: 1_200_000,
    descending: false,
    descentStartMs: 0,
    descentStartAltKm: 1_200_000,
    selectedBandId: initialBandId,
    autoSpin: true,
  });

  const onLandRef = useRef(onLandOnSurface);
  onLandRef.current = onLandOnSurface;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !orbitStateRef.current.descending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl =
          (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
          (probe.getContext('webgl') as WebGLRenderingContext | null);
        if (!gl) return true;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg
          ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER));
        return /SwiftShader|Software|llvmpipe|Mesa OffScreen/i.test(rendererStr);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040712');

    const camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.1, 400);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.replaceChildren(renderer.domElement);

    // Subtle PBR environment reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Solar key + deep space fill lighting
    const sunLight = new THREE.DirectionalLight('#fff4e0', 2.35);
    sunLight.position.set(32, 18, 22);
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.55);
    scene.add(hemiLight);

    // Deep-space starfield backdrop
    const starCount = isSoftwareGl ? 450 : 1200;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = ((i * 7919) % 1000) / 1000;
      const v = ((i * 6271) % 1000) / 1000;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 120 + (i % 45);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#cbd5e1',
      size: 0.42,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.78,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Build 6-face seamless BRBGW Cube-Sphere Planet + Rayleigh/Mie Atmosphere
    const RENDER_RADIUS = 10;
    const planetBundle = buildOrbitalBrbgwPlanetMesh({
      renderRadius: RENDER_RADIUS,
      subdivisionsPerFace: isSoftwareGl ? 22 : 36,
      seed: 20261211,
    });
    scene.add(planetBundle.planetGroup);

    // Bounded LRU GPU tile tracker (demonstrates deterministic cache hygiene on tab hide)
    const tileCache = new GpuLruTileCache<{ dispose: () => void }>(512);

    // Pointer drag orbit + beacon click raycasting + wheel zoom
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let movedDistance = 0;
    let prevX = 0;
    let prevY = 0;

    const dom = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (orbitStateRef.current.descending) return;
      isDragging = true;
      movedDistance = 0;
      prevX = e.clientX;
      prevY = e.clientY;
      orbitStateRef.current.autoSpin = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || orbitStateRef.current.descending) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      movedDistance += Math.hypot(dx, dy);

      orbitStateRef.current.targetLonDeg -= dx * 0.32;
      orbitStateRef.current.targetLatDeg = Math.max(
        -82,
        Math.min(82, orbitStateRef.current.targetLatDeg + dy * 0.28)
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (movedDistance < 6 && !orbitStateRef.current.descending) {
        const rect = dom.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          planetBundle.beaconMeshes.map((b) => b.mesh),
          false
        );
        if (hits.length > 0) {
          const hitBand = hits[0].object.userData?.bandId as BrbgwBandId | undefined;
          if (hitBand && BRBGW_PALETTE[hitBand]) {
            const spec = BRBGW_PALETTE[hitBand];
            orbitStateRef.current.selectedBandId = hitBand;
            orbitStateRef.current.targetLatDeg = spec.defaultLatDeg;
            orbitStateRef.current.targetLonDeg = spec.defaultLonDeg;
            setSelectedBandId(hitBand);
            sound.playSwing();
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (orbitStateRef.current.descending) return;
      e.preventDefault();
      const factor = Math.exp(e.deltaY * 0.0018);
      const nextAlt = Math.max(
        ORBITAL_MIN_ALTITUDE_KM,
        Math.min(ORBITAL_MAX_ALTITUDE_KM, orbitStateRef.current.targetAltitudeKm * factor)
      );
      orbitStateRef.current.targetAltitudeKm = nextAlt;
      setAltitudeKm(nextAlt);
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    let glContextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      glContextLost = true;
      setContextLost(true);
      tileCache.disposeAll();
    };
    const onContextRestored = () => {
      glContextLost = false;
      setContextLost(false);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        tileCache.evictTo(0);
        renderer.renderLists.dispose();
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    dom.addEventListener('webglcontextlost', onContextLost, false);
    dom.addEventListener('webglcontextrestored', onContextRestored, false);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let animId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastTelemetryPushMs = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      animId = window.setTimeout(cb, 32);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const st = orbitStateRef.current;

      if (st.descending) {
        const elapsed = now - st.descentStartMs;
        const progress = Math.min(1, elapsed / 900);
        const eased = 1 - Math.pow(1 - progress, 3);
        const startLog = Math.log10(Math.max(ORBITAL_MIN_ALTITUDE_KM, st.descentStartAltKm));
        const endLog = Math.log10(ORBITAL_MIN_ALTITUDE_KM);
        st.altitudeKm = Math.pow(10, startLog + (endLog - startLog) * eased);
        st.targetAltitudeKm = st.altitudeKm;

        if (progress >= 1) {
          st.descending = false;
          setIsDescending(false);
          onLandRef.current(BRBGW_PALETTE[st.selectedBandId]);
          return;
        }
      } else {
        if (st.autoSpin) {
          st.targetLonDeg += dt * 4.5;
        }
        st.altitudeKm += (st.targetAltitudeKm - st.altitudeKm) * Math.min(1, dt * 8);
      }

      st.latDeg += (st.targetLatDeg - st.latDeg) * Math.min(1, dt * 7);
      st.lonDeg += (st.targetLonDeg - st.lonDeg) * Math.min(1, dt * 7);

      // Map logarithmic orbital altitude (1 m .. 2,500,000 km) cleanly to orbital camera distance
      const normLog =
        (Math.log10(Math.max(ORBITAL_MIN_ALTITUDE_KM, st.altitudeKm)) - LOG_MIN) /
        (LOG_MAX - LOG_MIN);
      const cameraDistance = RENDER_RADIUS + 0.72 + Math.pow(normLog, 1.45) * 26.5;
      const unitDir = latLonToUnitSphere(st.latDeg, st.lonDeg);
      camera.position.set(
        unitDir.x * cameraDistance,
        unitDir.y * cameraDistance,
        unitDir.z * cameraDistance
      );
      camera.lookAt(0, 0, 0);

      // Gentle beacon spin
      for (const item of planetBundle.beaconMeshes) {
        item.mesh.rotation.y += dt * 1.4;
        const isSelected = item.band === st.selectedBandId;
        const scale = isSelected ? 1.35 : 0.92;
        item.mesh.scale.setScalar(scale);
      }

      // Throttled telemetry & quadtree LOD evaluation (4 Hz)
      if (now - lastTelemetryPushMs > 250) {
        lastTelemetryPushMs = now;
        const lod = evaluatePlanetaryQuadtreeLod({
          altitudeKm: st.altitudeKm,
          observerUnitDir: unitDir,
        });
        for (const node of lod.leaves.slice(0, 24)) {
          if (!tileCache.get(node.id)) {
            tileCache.set(node.id, { dispose: () => undefined });
          }
        }
        const anchor = computeSurfaceAnchorFrame(st.latDeg, st.lonDeg);
        const obsWorldKm = planetaryCoordsToWorldKm(st.latDeg, st.lonDeg, st.altitudeKm);
        const rte = computeRteOffsetMeters(anchor.originKm, obsWorldKm);
        const normalizedLatLon = unitSphereToLatLon(unitDir);
        setAltitudeKm(st.altitudeKm);
        setTelemetry({
          latDeg: normalizedLatLon.latDeg,
          lonDeg: normalizedLatLon.lonDeg,
          activeNodes: lod.leaves.length,
          maxDepth: lod.maxDepthReached,
          pixelsPerKm2: lod.localPixelsPerKm2,
          metersPerPixel: lod.metersPerPixel,
          rteJitterMeters: Math.round(Math.hypot(rte.x, rte.y, rte.z)),
          cachedTiles: tileCache.size(),
        });
      }

      if (!glContextLost) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        animId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      if (isSoftwareGl) {
        clearTimeout(animId);
      } else {
        cancelAnimationFrame(animId);
      }
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      tileCache.disposeAll();
      planetBundle.dispose();
      starGeo.dispose();
      starMat.dispose();
      envRT.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  const handleSelectBand = (spec: BrbgwBandSpec) => {
    if (isDescending) return;
    sound.playSwing();
    setSelectedBandId(spec.id);
    orbitStateRef.current.selectedBandId = spec.id;
    orbitStateRef.current.targetLatDeg = spec.defaultLatDeg;
    orbitStateRef.current.targetLonDeg = spec.defaultLonDeg;
    orbitStateRef.current.autoSpin = false;
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isDescending) return;
    const nextAlt = sliderToAltitude(Number(e.target.value));
    orbitStateRef.current.targetAltitudeKm = nextAlt;
    setAltitudeKm(nextAlt);
  };

  const handleDropToSurface = () => {
    if (isDescending) return;
    sound.playUpgradeFanfare();
    orbitStateRef.current.targetLatDeg = selectedBand.defaultLatDeg;
    orbitStateRef.current.targetLonDeg = selectedBand.defaultLonDeg;
    orbitStateRef.current.autoSpin = false;
    orbitStateRef.current.descending = true;
    orbitStateRef.current.descentStartMs = performance.now();
    orbitStateRef.current.descentStartAltKm = orbitStateRef.current.altitudeKm;
    setIsDescending(true);
  };

  return (
    <div
      data-testid="orbital-planet-overlay"
      className="fixed inset-0 z-50 bg-slate-950 select-none overflow-hidden"
    >
      {/* Full-bleed WebGL 1,000,000 km BRBGW Spherical Planet Canvas */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 space-y-2">
            <div className="text-sm font-bold text-amber-300">Graphics Context Paused</div>
            <p className="text-xs text-slate-300">
              Restoring orbital planet buffers automatically. You can also drop straight to the
              walkable voxel surface below.
            </p>
          </div>
        </div>
      )}

      {/* Compact Top Bar — Single Row, Solid Surface (No backdrop-filter over WebGL) */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-700/80 shadow-xl min-w-0">
          <Globe className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-cinzel font-bold text-amber-300 truncate">
              BRBGW Planetary Orbit · R = {(PLANET_RADIUS_KM / 1_000_000).toFixed(0)},000,000 km
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate tabular-nums">
              Alt {formatAltitude(altitudeKm)} · {telemetry.latDeg.toFixed(1)}°,{' '}
              {telemetry.lonDeg.toFixed(1)}° · Quadtree {telemetry.activeNodes} nodes (L
              {telemetry.maxDepth})
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="orbital-planet-close-btn"
          onClick={onClose}
          disabled={isDescending}
          className="pointer-events-auto min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-xl cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Return to Surface</span>
        </button>
      </div>

      {/* Collapsible Bottom Orbital Control Dock (No backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-24px)] max-w-3xl pointer-events-none">
        <div className="pointer-events-auto rounded-2xl bg-slate-950/94 border border-slate-700/85 shadow-2xl overflow-hidden">
          {/* Dock Header Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/90">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                style={{ backgroundColor: selectedBand.hex }}
              />
              <span className="text-xs font-bold text-slate-100 truncate">
                {selectedBand.realmTitle}
              </span>
              <span className="hidden sm:inline text-[10px] font-mono text-slate-400 tabular-nums">
                ({selectedBand.spawnCoords.x}m, {selectedBand.spawnCoords.z}m)
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="orbital-planet-drop-btn"
                onClick={handleDropToSurface}
                disabled={isDescending}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>{isDescending ? 'Descending…' : 'Drop to Walkable Surface'}</span>
              </button>

              <button
                type="button"
                data-testid="orbital-planet-dock-toggle"
                onClick={() => setIsDockCollapsed((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {isDockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Show Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Hide Controls</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!isDockCollapsed && (
            <div className="p-3 space-y-3">
              {/* 5 BRBGW Landing Zone Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {BRBGW_BAND_LIST.map((spec) => {
                  const active = spec.id === selectedBandId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      data-testid={`orbital-band-${spec.id}`}
                      onClick={() => handleSelectBand(spec)}
                      className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-1.5 min-w-0 ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-amber-200'
                          : 'bg-slate-900/90 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-white/30 shrink-0"
                        style={{ backgroundColor: spec.hex }}
                      />
                      <span className="text-[11px] font-bold truncate">
                        {spec.id.toUpperCase()}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Logarithmic Orbital Altitude Zoom Slider (1 m -> 2,500,000 km) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-300 shrink-0">
                  <Compass className="w-3.5 h-3.5 text-sky-400" />
                  <span>Altitude:</span>
                  <span className="font-bold text-amber-300 tabular-nums w-24">
                    {formatAltitude(altitudeKm)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={altitudeToSlider(altitudeKm)}
                  onChange={handleSliderChange}
                  aria-label="Orbital altitude zoom"
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-emerald-400" />
                    {telemetry.pixelsPerKm2.toLocaleString()} px/km²
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    {telemetry.metersPerPixel} m/px
                  </span>
                  <span className="hidden md:inline">LRU {telemetry.cachedTiles}/512</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
