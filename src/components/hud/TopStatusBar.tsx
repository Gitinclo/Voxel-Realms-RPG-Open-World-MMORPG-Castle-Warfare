/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Cpu,
  Globe,
  Layers,
  Moon,
  Package,
  Pause,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CharacterAppearance, GameResources } from '../../types/game';
import { WEATHER_CONFIGS, type WeatherType } from '../../game/weather';
import { formatBigInt } from '../../game/math';
import { GOD_TELEPORT_SPEC, type GodTeleportWaypointId } from '../../game/godModeCharacter';
import type { HudPlatformScaleProfile } from '../../game/hudPlatformScale';
import { APP_RELEASE_TAG } from '../../game/releaseMetadata';
import { sound } from '../../game/audio';

export interface TopStatusBarProps {
  playerAppearance: CharacterAppearance;
  castleLevel: number;
  playerPower: bigint;
  resources: GameResources;
  timeOfDayHours: number;
  timeSpeedMultiplier: number;
  weather: WeatherType;
  weatherRemainingSec: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onCycleTimeSpeed: () => void;
  onOpenWeather?: () => void;
  cultivationRealmName: string;
  cultivationLayer: number;
  cultivationLifespanLabel?: string;
  onOpenCultivation: () => void;
  onOpenCharacterCreation: () => void;
  onOpenResources: () => void;
  onOpenCppCore: () => void;
  onOpenAdminConsole: () => void;
  onOpenDailyLogin?: () => void;
  canClaimDailyLogin: boolean;
  veteranScrollsOwned: number;
  onOpenDailyMissions?: () => void;
  claimableDailyMissionsCount: number;
  dailyMissionsClaimedCount: number;
  dailyMissionsTotalCount: number;
  graphicsQuality: 'ultra' | 'high' | 'balanced';
  onCycleGraphicsQuality?: () => void;
  targetPlatform: 'pc_console' | 'mobile';
  onToggleTargetPlatform?: () => void;
  godmode?: boolean;
  canFly: boolean;
  isFlying: boolean;
  flightAltitude: number;
  flightSpeedMultiplier: number;
  onToggleFlight?: () => void;
  canTeleport: boolean;
  onTeleportToWaypoint?: (waypointId: GodTeleportWaypointId) => void;
  onForwardBlink?: () => void;
  activeZoneName: string;
  activeZoneSafe: boolean;
  onOpenPause?: () => void;
  onOpenOrbitalPlanet?: () => void;
  onOpenUsbShield?: () => void;
  isChargeSafeLocked: boolean;
  isRealismPipelineOpen?: boolean;
  onToggleRealismPipeline?: () => void;
  hudScale: HudPlatformScaleProfile;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  playerAppearance,
  castleLevel,
  playerPower,
  resources,
  timeOfDayHours,
  timeSpeedMultiplier,
  weather,
  weatherRemainingSec,
  isMuted,
  onToggleMute,
  onCycleTimeSpeed,
  onOpenWeather,
  cultivationRealmName,
  cultivationLayer,
  cultivationLifespanLabel,
  onOpenCultivation,
  onOpenCharacterCreation,
  onOpenResources,
  onOpenCppCore,
  onOpenAdminConsole,
  onOpenDailyLogin,
  canClaimDailyLogin,
  veteranScrollsOwned,
  onOpenDailyMissions,
  claimableDailyMissionsCount,
  dailyMissionsClaimedCount,
  dailyMissionsTotalCount,
  graphicsQuality,
  onCycleGraphicsQuality,
  targetPlatform,
  onToggleTargetPlatform,
  godmode,
  canFly,
  isFlying,
  flightAltitude,
  flightSpeedMultiplier,
  onToggleFlight,
  canTeleport,
  onTeleportToWaypoint,
  onForwardBlink,
  activeZoneName,
  activeZoneSafe,
  onOpenPause,
  onOpenOrbitalPlanet,
  onOpenUsbShield,
  isChargeSafeLocked,
  isRealismPipelineOpen = false,
  onToggleRealismPipeline,
  hudScale,
}) => {
  const [isInventoryDrawerOpen, setIsInventoryDrawerOpen] = useState(false);
  const [isEngineSettingsOpen, setIsEngineSettingsOpen] = useState(false);
  const [isTeleportMenuOpen, setIsTeleportMenuOpen] = useState(false);

  const { classes: hc } = hudScale;
  const formattedHours = Math.floor(timeOfDayHours);
  const formattedMinutes = Math.floor((timeOfDayHours % 1) * 60);
  const timeString = `${String(formattedHours).padStart(2, '0')}:${String(formattedMinutes).padStart(2, '0')}`;
  const isNight = timeOfDayHours < 6 || timeOfDayHours >= 18;
  const weatherConfig = WEATHER_CONFIGS[weather] || WEATHER_CONFIGS.clear;

  return (
    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-1.5 sm:gap-2">
      {/* Top Row: Lord Identity Card + Primary Currencies & Expandable Inventory Drawer */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 w-full lg:w-auto">
        {/* Lord Identity Card */}
        <div className="pointer-events-auto px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-2xl bg-slate-950/92 border border-slate-800 shadow-xl flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              sound.playSwing();
              onOpenCharacterCreation();
            }}
            className="relative group p-0.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
            title="Open Character & Species Customization"
            aria-label="Open Character & Species Customization"
          >
            <div
              className={`${hc.avatarBox} rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white font-bold`}
            >
              {playerAppearance.name.charAt(0)}
            </div>
            <span
              className={`absolute -bottom-1 -right-1 ${hc.armorTierBadge} rounded bg-cyan-500 text-slate-950 font-bold font-mono`}
            >
              T{playerAppearance.armorTier}
            </span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`${hc.clanTagText} font-mono font-bold text-amber-400`}>
                [{playerAppearance.clanTag}]
              </span>
              <span
                className={`${hc.playerNameText} font-bold text-white font-cinzel truncate max-w-[130px] sm:max-w-none`}
              >
                {playerAppearance.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  onOpenCultivation();
                }}
                className={`${hc.badgeText} rounded-md bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/40 font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer max-w-[195px] sm:max-w-none`}
                title={
                  cultivationLifespanLabel
                    ? `Open Cultivation Cave Abode & Dantian · ${cultivationLifespanLabel}`
                    : 'Open Cultivation Cave Abode & Dantian'
                }
              >
                <Sparkles className={`${hc.badgeIcon} text-amber-400 shrink-0`} />
                <span className="truncate tabular-nums">
                  {cultivationRealmName} L{cultivationLayer}/15
                </span>
              </button>
              {canFly && onToggleFlight && (
                <button
                  type="button"
                  data-testid="hud-flight-toggle-btn"
                  onClick={() => {
                    sound.playSwing();
                    onToggleFlight();
                  }}
                  className={`hidden sm:flex ${hc.badgeText} rounded-md font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                    isFlying
                      ? 'bg-emerald-950/90 hover:bg-emerald-900 text-emerald-200 border-emerald-400 shadow-sm shadow-emerald-500/30'
                      : 'bg-slate-900 hover:bg-slate-800 text-cyan-200 border-cyan-500/40'
                  }`}
                  title="Toggle Sovereign Divine Flight ([F] · E/Space Ascend · Q/Shift Descend)"
                >
                  <span>🕊️</span>
                  <span>
                    {isFlying
                      ? `FLYING ${flightAltitude.toFixed(1)}m (${flightSpeedMultiplier}x)`
                      : 'FLY [F]'}
                  </span>
                </button>
              )}
              {canTeleport && (
                <div className="relative">
                  <button
                    type="button"
                    data-testid="hud-teleport-toggle-btn"
                    onClick={() => {
                      sound.playSwing();
                      setIsTeleportMenuOpen((prev) => !prev);
                    }}
                    className={`${hc.badgeText} rounded-md font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                      isTeleportMenuOpen
                        ? 'bg-cyan-950/95 text-cyan-200 border-cyan-400 shadow-sm shadow-cyan-500/30'
                        : 'bg-slate-900 hover:bg-slate-800 text-cyan-200 border-cyan-500/50'
                    }`}
                    title="Open Sovereign Divine Teleportation Waypoints ([T] Forward Blink)"
                  >
                    <span>⚡</span>
                    <span className="hidden sm:inline">TELEPORT [T]</span>
                    <span className="sm:hidden">TP</span>
                  </button>

                  {isTeleportMenuOpen && (
                    <div
                      data-testid="hud-teleport-menu"
                      className="absolute left-0 top-full mt-2 w-72 p-2.5 rounded-2xl bg-slate-950/95 border border-cyan-500/50 shadow-2xl z-50 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-cyan-300 border-b border-slate-800 pb-1">
                        <span>⚡ SOVEREIGN TELEPORTATION</span>
                        <span className="text-amber-300">0ms CD · Shift+Click</span>
                      </div>

                      {onForwardBlink && (
                        <button
                          type="button"
                          data-testid="hud-teleport-menu-blink-btn"
                          onClick={() => {
                            sound.playSwing();
                            onForwardBlink();
                            setIsTeleportMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-400/60 text-cyan-100 text-[11px] font-mono font-bold flex items-center justify-between cursor-pointer"
                        >
                          <span>⚡ Forward Astral Blink (+12m)</span>
                          <span className="text-amber-300">[T]</span>
                        </button>
                      )}

                      <div className="grid grid-cols-1 gap-1 max-h-56 overflow-y-auto pr-0.5">
                        {GOD_TELEPORT_SPEC.waypoints.map((wp) => (
                          <button
                            key={wp.id}
                            type="button"
                            data-testid={`hud-teleport-wp-${wp.id}`}
                            onClick={() => {
                              sound.playSwing();
                              onTeleportToWaypoint?.(wp.id);
                              setIsTeleportMenuOpen(false);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-left flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="text-[11px] font-bold text-white truncate">
                              {wp.icon} {wp.label}
                            </span>
                            <span className="text-[9px] font-mono text-cyan-300 shrink-0">
                              ({wp.x}, {wp.y}, {wp.z})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div
              className={`flex items-center gap-1.5 mt-0.5 ${hc.statsText} text-slate-400 font-mono`}
            >
              <span
                className="text-emerald-400 font-bold tabular-nums"
                data-testid="hud-player-might"
              >
                {formatBigInt(playerPower)} Might
              </span>
              <span>·</span>
              <span className="text-cyan-400 font-bold" data-testid="hud-castle-level">
                Castle Lv.{castleLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Primary Currencies Bar (3 Primary Currencies + Expandable Inventory Drawer) */}
        <div
          className={`pointer-events-auto relative flex items-center justify-between sm:justify-start ${hc.currencyBar} rounded-2xl bg-slate-950/92 border border-slate-800 shadow-xl w-full sm:w-auto min-w-0`}
          data-testid="hud-primary-resources"
        >
          <button
            type="button"
            onClick={onOpenResources}
            className={`flex items-center ${hc.currencyItemBtn} rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer min-w-0`}
            title="Copper Coins (Primary Currency)"
          >
            <span className={`${hc.currencyEmoji} shrink-0`}>🪙</span>
            <span className={`${hc.currencyValue} font-mono font-bold text-amber-200 tabular-nums`}>
              {formatBigInt(resources.copper)}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenResources}
            className={`flex items-center ${hc.currencyItemBtn} rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer min-w-0`}
            title="Grain Provisions (Primary Currency)"
          >
            <span className={`${hc.currencyEmoji} shrink-0`}>🌾</span>
            <span
              className={`${hc.currencyValue} font-mono font-bold text-emerald-200 tabular-nums`}
            >
              {formatBigInt(resources.grain)}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenResources}
            className={`flex items-center ${hc.currencyItemBtn} rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer min-w-0`}
            title="Diamond Gems (Primary Currency)"
          >
            <span className={`${hc.currencyEmoji} shrink-0`}>💎</span>
            <span
              className={`${hc.currencyValue} font-mono font-bold text-cyan-300 tabular-nums`}
              data-testid="hud-diamond-count"
            >
              {formatBigInt(resources.diamond)}
            </span>
          </button>

          {/* Expandable Secondary Resources & Scrolls Inventory Drawer Trigger */}
          <button
            type="button"
            data-testid="hud-inventory-drawer-toggle"
            aria-expanded={isInventoryDrawerOpen}
            onClick={() => {
              sound.playSwing();
              setIsInventoryDrawerOpen((prev) => !prev);
              setIsEngineSettingsOpen(false);
            }}
            className={`relative flex items-center ${hc.topActionButton} rounded-xl border font-mono font-bold transition-colors cursor-pointer shrink-0 ${
              isInventoryDrawerOpen
                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
            title="Toggle Secondary Resources & Scrolls Inventory Drawer"
          >
            <Package className={`${hc.topActionIcon} text-amber-400`} />
            <span>Bag</span>
            {canClaimDailyLogin && (
              <span className="px-1 rounded bg-amber-400 text-slate-950 text-[9px] font-mono font-black">
                !
              </span>
            )}
            {isInventoryDrawerOpen ? (
              <ChevronUp className="hidden sm:block w-3 h-3 text-slate-400" />
            ) : (
              <ChevronDown className="hidden sm:block w-3 h-3 text-slate-400" />
            )}
          </button>

          {/* Expandable Inventory Drawer Popover (Wood, Steel, Oil, Scrolls) */}
          {isInventoryDrawerOpen && (
            <div
              data-testid="hud-inventory-drawer"
              className="absolute right-0 top-full mt-2 w-64 p-3 rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl z-50 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 border-b border-slate-800 pb-1.5">
                <span>SECONDARY MATERIALS &amp; SCROLLS</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryDrawerOpen(false);
                    onOpenResources();
                  }}
                  className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  Harvest →
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryDrawerOpen(false);
                    onOpenResources();
                  }}
                  className="flex flex-col items-center p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                  title="Wood supplies"
                >
                  <span className="text-sm">🌲</span>
                  <span className="text-[10px] text-slate-400">Wood</span>
                  <span className="text-xs font-mono font-bold text-slate-100 tabular-nums">
                    {formatBigInt(resources.wood)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryDrawerOpen(false);
                    onOpenResources();
                  }}
                  className="flex flex-col items-center p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                  title="Steel supplies"
                >
                  <span className="text-sm">⚔️</span>
                  <span className="text-[10px] text-slate-400">Steel</span>
                  <span className="text-xs font-mono font-bold text-slate-100 tabular-nums">
                    {formatBigInt(resources.steel)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryDrawerOpen(false);
                    onOpenResources();
                  }}
                  className="flex flex-col items-center p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                  title="Oil supplies"
                >
                  <span className="text-sm">🛢️</span>
                  <span className="text-[10px] text-slate-400">Oil</span>
                  <span className="text-xs font-mono font-bold text-slate-100 tabular-nums">
                    {formatBigInt(resources.oil)}
                  </span>
                </button>
              </div>

              {onOpenDailyLogin && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSwing();
                    setIsInventoryDrawerOpen(false);
                    onOpenDailyLogin();
                  }}
                  data-testid="hud-daily-login-btn"
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    canClaimDailyLogin
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
                    <span>📜</span>
                    <span>
                      {veteranScrollsOwned} Scroll{veteranScrollsOwned === 1 ? '' : 's'}
                    </span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-mono font-black">
                    {canClaimDailyLogin ? 'CLAIM' : 'OPEN'}
                  </span>
                </button>
              )}

              {onOpenDailyMissions && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSwing();
                    setIsInventoryDrawerOpen(false);
                    onOpenDailyMissions();
                  }}
                  data-testid="hud-daily-missions-btn"
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    claimableDailyMissionsCount > 0
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                      : 'bg-slate-900 border-cyan-500/40 text-cyan-200 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
                    <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
                    <span>
                      Missions ({dailyMissionsClaimedCount}/{dailyMissionsTotalCount})
                    </span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 text-[10px] font-mono font-black">
                    {claimableDailyMissionsCount > 0
                      ? `CLAIM ${claimableDailyMissionsCount}`
                      : 'OPEN'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Merged World Status Widget (Zone + Weather + Clock + Audio + Orbital + Shield + Pause + Engine Settings) */}
      <div
        className="pointer-events-auto relative flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-1 sm:gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-2xl bg-slate-950/92 border border-slate-800 shadow-xl w-full sm:w-auto max-w-full self-start lg:self-auto"
        data-testid="hud-merged-status-bar"
      >
        <div
          className={`flex items-center gap-1 pr-1.5 border-r border-slate-800 ${hc.statusZoneText} font-cinzel ${
            activeZoneSafe ? 'text-emerald-300' : 'text-amber-200'
          } whitespace-nowrap min-w-0`}
        >
          <span className="hidden sm:inline truncate max-w-[140px]">{activeZoneName}</span>
          <span className="hidden sm:inline text-slate-500">·</span>
          <span
            className={`font-mono text-[10px] ${activeZoneSafe ? 'text-amber-400' : 'text-rose-400'}`}
          >
            {activeZoneSafe ? 'Safe' : 'Wild'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playWeatherChange();
            if (onOpenWeather) onOpenWeather();
          }}
          className={`flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 ${hc.statusChipText} font-mono text-cyan-200 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
          title={`Open Weather Observatory · ${weatherConfig.name}`}
        >
          <span className="text-xs">{weatherConfig.icon}</span>
          <span className={`hidden sm:inline font-bold text-white ${hc.statusChipText}`}>
            {weatherConfig.name}
          </span>
          <span className="text-[10px] text-cyan-400 font-bold tabular-nums">
            {Math.ceil(weatherRemainingSec)}s
          </span>
        </button>

        <button
          type="button"
          onClick={onCycleTimeSpeed}
          className={`flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 ${hc.statusChipText} font-mono text-slate-200 transition-colors cursor-pointer whitespace-nowrap tabular-nums`}
          title="Click to accelerate day/night cycle"
        >
          {isNight ? (
            <Moon className={`${hc.statusClockIcon} text-indigo-400`} />
          ) : (
            <Sun className={`${hc.statusClockIcon} text-amber-400`} />
          )}
          <span>{timeString}</span>
          <span className="text-[10px] text-amber-400 font-bold">{timeSpeedMultiplier}x</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`${hc.statusIconButton} rounded-lg bg-slate-900/90 border border-slate-700/80 hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0`}
          aria-label={isMuted ? 'Unmute game audio' : 'Mute game audio'}
        >
          {isMuted ? (
            <VolumeX className={`${hc.statusIcon} text-red-400`} />
          ) : (
            <Volume2 className={`${hc.statusIcon} text-emerald-400`} />
          )}
        </button>

        {onOpenOrbitalPlanet && (
          <button
            type="button"
            data-testid="hud-orbital-planet-btn"
            aria-label="Open 1,000,000 km BRBGW Orbital Planet View"
            onClick={() => {
              sound.playSwing();
              onOpenOrbitalPlanet();
            }}
            className={`${hc.statusIconButton} rounded-lg bg-slate-900/90 border border-sky-500/45 hover:bg-sky-950/70 text-sky-300 cursor-pointer shrink-0`}
            title="Launch 1,000,000 km BRBGW Orbital Planet View & Biome Drop"
          >
            <Globe className={hc.statusIcon} />
          </button>
        )}

        {onOpenUsbShield && (
          <button
            type="button"
            data-testid="hud-usb-shield-btn"
            aria-label={
              isChargeSafeLocked
                ? 'USB Shield: Charge-Safe Lock Active'
                : 'Open USB & Charge-Safe Defense Shield'
            }
            onClick={() => {
              sound.playSwing();
              onOpenUsbShield();
            }}
            className={`${hc.statusIconButton} rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isChargeSafeLocked
                ? 'bg-amber-950/90 border-amber-400 text-amber-200 hover:bg-amber-900/90'
                : 'bg-slate-900/90 border-emerald-500/45 hover:bg-emerald-950/70 text-emerald-300'
            }`}
            title={
              isChargeSafeLocked
                ? 'Charge-Safe Lock Active — Click to manage USB Shield or unlock'
                : 'USB & Charge-Safe Defense Shield (Anti-Juice-Jacking)'
            }
          >
            <Shield className={hc.statusIcon} />
          </button>
        )}

        {onOpenPause && (
          <button
            type="button"
            data-testid="hud-pause-btn"
            aria-label="Pause Realm and Open Ascendant Arsenal"
            onClick={() => {
              sound.playSwing();
              onOpenPause();
            }}
            className={`${hc.statusIconButton} rounded-lg bg-slate-900/90 border border-purple-500/45 hover:bg-purple-950/70 text-purple-200 cursor-pointer shrink-0`}
            title="Pause Realm, Switch Class, Gold Provisions & Causality v2 [Esc]"
          >
            <Pause className={hc.statusIcon} />
          </button>
        )}

        <button
          type="button"
          data-testid="hud-engine-settings-toggle"
          aria-expanded={isEngineSettingsOpen}
          aria-label="Engine & Graphics Settings"
          onClick={() => {
            sound.playSwing();
            setIsEngineSettingsOpen((prev) => !prev);
            setIsInventoryDrawerOpen(false);
          }}
          className={`${hc.statusIconButton} rounded-lg border transition-colors cursor-pointer shrink-0 ${
            isEngineSettingsOpen || godmode
              ? 'bg-purple-500/25 border-purple-400 text-purple-200'
              : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800'
          }`}
          title="Toggle Technical Engine Stats, Graphics Quality, Platform Overrides & GM Console"
        >
          <Settings className={hc.statusIcon} />
        </button>

        {isEngineSettingsOpen && (
          <div
            data-testid="hud-engine-settings-drawer"
            className="absolute right-0 top-full mt-2 w-72 p-3 rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl z-50 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums font-bold text-slate-400 border-b border-slate-800 pb-1.5">
              <span>ARCHITECT PIPELINE (17/11/2026)</span>
              <span className="text-emerald-400">{APP_RELEASE_TAG} · 60 FPS</span>
            </div>

            {onCycleGraphicsQuality && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  onCycleGraphicsQuality();
                }}
                data-testid="hud-graphics-quality-btn"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-purple-500/40 hover:border-purple-400 text-[11px] font-mono font-bold text-purple-200 hover:bg-slate-800 transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">
                    {graphicsQuality === 'ultra'
                      ? 'NEXT-GEN ULTRA (BC7 4K · LOD 0 · 245K POLY)'
                      : graphicsQuality === 'high'
                        ? 'HIGH (BC7 2K · LOD 0/1 · 142K POLY)'
                        : 'BALANCED (60 FPS · 78K POLY)'}
                  </span>
                </span>
              </button>
            )}

            {onToggleTargetPlatform && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  onToggleTargetPlatform();
                }}
                data-testid="hud-platform-override-btn"
                className={`w-full px-3 py-2 rounded-xl border text-[11px] font-mono font-bold transition-all flex items-center justify-between cursor-pointer ${
                  targetPlatform === 'pc_console'
                    ? 'bg-slate-900 border-cyan-500/40 hover:border-cyan-400 text-cyan-200'
                    : 'bg-amber-950/70 border-amber-400/50 hover:border-amber-300 text-amber-200'
                }`}
              >
                <span>Platform &amp; HUD Scale:</span>
                <span>
                  {targetPlatform === 'pc_console' ? 'PC/PS5 [1.0x HUD]' : 'MOBILE [1.15x HUD]'}
                </span>
              </button>
            )}

            {onToggleRealismPipeline && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsEngineSettingsOpen(false);
                  onToggleRealismPipeline();
                }}
                data-testid="hud-realism-pipeline-btn"
                aria-pressed={isRealismPipelineOpen}
                className={`w-full px-3 py-2 rounded-xl border text-[11px] font-mono font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isRealismPipelineOpen
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                    : 'bg-slate-900 border-cyan-500/40 hover:border-cyan-400 text-cyan-200 hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>10-Stage Realism Pipeline</span>
                </span>
                <span className="text-[10px] whitespace-nowrap">
                  {isRealismPipelineOpen ? 'Open' : 'Launch'}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsEngineSettingsOpen(false);
                  onOpenCppCore();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                <span>Architect</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsEngineSettingsOpen(false);
                  onOpenAdminConsole();
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-black border transition-all cursor-pointer ${
                  godmode
                    ? 'bg-red-600 text-white border-red-400'
                    : 'bg-slate-900 text-amber-300 border-red-500/50 hover:border-amber-400'
                }`}
              >
                GM{godmode ? ' [GOD]' : ' Console'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
