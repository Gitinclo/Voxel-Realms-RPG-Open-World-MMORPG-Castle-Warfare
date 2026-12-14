/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import {
  Castle,
  Swords,
  Award,
  Shield,
  Flame,
  Pickaxe,
  Trophy,
  Cpu,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Sparkles,
  Brain,
  Gift,
  Crown,
  Package,
  Settings,
  LayoutGrid,
  Gavel,
  BookOpen,
  GitBranch,
  Mail,
  Scale,
  ShoppingBag,
  AlertTriangle,
  DownloadCloud,
  ClipboardList,
  Pause,
  Globe,
} from 'lucide-react';
import { CharacterAppearance, GameResources, ResourceNode } from '../types/game';
import { WeatherType, WEATHER_CONFIGS } from '../game/weather';
import { formatBigInt } from '../game/math';
import { getSpeciesSpec } from '../game/species';
import { GOD_TELEPORT_SPEC, GodTeleportWaypointId } from '../game/godModeCharacter';
import { ChunkBoundaryProximityEvaluation } from '../game/openWorld3DEngine';
import { getHudPlatformScale } from '../game/hudPlatformScale';
import { APP_RELEASE_TAG } from '../game/releaseMetadata';
import { Minimap } from './Minimap';
import { sound } from '../game/audio';

interface GameHUDProps {
  playerAppearance: CharacterAppearance;
  castleLevel: number;
  playerPower: bigint;
  playerExp: bigint;
  resources: GameResources;
  timeOfDayHours: number;
  timeSpeedMultiplier: number;
  weather?: WeatherType;
  weatherRemainingSec?: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onCycleTimeSpeed: () => void;
  onOpenWeather?: () => void;
  cultivationRealmName?: string;
  cultivationLayer?: number;
  cultivationLifespanLabel?: string;
  onOpenCultivation: () => void;
  onOpenWorldAI?: () => void;
  onOpenCastle: () => void;
  onOpenTroops: () => void;
  onOpenCharacterCreation: () => void;
  onOpenHeroes: () => void;
  onOpenClan: () => void;
  onOpenWorldBoss: () => void;
  onOpenResources: () => void;
  onOpenLeaderboard: () => void;
  onOpenCppCore: () => void;
  onOpenAdminConsole: () => void;
  onOpenLoreHistory?: () => void;
  onOpenCosmologicalAdmin?: () => void;
  onOpenGmail?: () => void;
  onOpenEula?: () => void;
  onOpenDailyLogin?: () => void;
  canClaimDailyLogin?: boolean;
  dailyStreakDays?: number;
  veteranScrollsOwned?: number;
  onOpenDailyMissions?: () => void;
  claimableDailyMissionsCount?: number;
  dailyMissionsClaimedCount?: number;
  dailyMissionsTotalCount?: number;
  onOpenVipSubscription?: () => void;
  vipBadgeLabel?: string;
  canClaimVipStipend?: boolean;
  vipLoyaltyLevel?: number;
  graphicsQuality?: 'ultra' | 'high' | 'balanced';
  onCycleGraphicsQuality?: () => void;
  targetPlatform?: 'pc_console' | 'mobile';
  onToggleTargetPlatform?: () => void;
  godmode?: boolean;
  canFly?: boolean;
  isFlying?: boolean;
  flightAltitude?: number;
  flightSpeedMultiplier?: number;
  onToggleFlight?: () => void;
  onAdjustFlightAltitude?: (deltaMeters: number) => void;
  canTeleport?: boolean;
  onTeleportToWaypoint?: (waypointId: GodTeleportWaypointId) => void;
  onForwardBlink?: () => void;
  onTouchMove?: (delta: { x: number; y: number }) => void;
  onTouchEnd?: () => void;
  onActionClick?: (action: 'attack' | 'gather' | 'jump') => void;
  playerX?: number;
  playerZ?: number;
  resourceNodes?: ResourceNode[];
  onSelectResourceNode?: (node: ResourceNode) => void;
  boundaryStatus?: ChunkBoundaryProximityEvaluation;
  streamedChunkCount?: number;
  onFetchNewAreaData?: () => void;
  isMarketplaceOpen?: boolean;
  onToggleMarketplace?: () => void;
  onOpenMarketplace?: () => void;
  activeZoneName?: string;
  activeZoneSafe?: boolean;
  onOpenPause?: () => void;
  onOpenOrbitalPlanet?: () => void;
  onOpenUsbShield?: () => void;
  isChargeSafeLocked?: boolean;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  playerAppearance,
  castleLevel,
  playerPower,
  playerExp: _playerExp,
  resources,
  timeOfDayHours,
  timeSpeedMultiplier,
  weather = 'clear',
  weatherRemainingSec = 60,
  isMuted,
  onToggleMute,
  onCycleTimeSpeed,
  onOpenWeather,
  cultivationRealmName = 'M01 Qi Sensing',
  cultivationLayer = 1,
  cultivationLifespanLabel,
  onOpenCultivation,
  onOpenWorldAI,
  onOpenCastle,
  onOpenTroops,
  onOpenCharacterCreation,
  onOpenHeroes,
  onOpenClan,
  onOpenWorldBoss,
  onOpenResources,
  onOpenLeaderboard,
  onOpenCppCore,
  onOpenAdminConsole,
  onOpenLoreHistory,
  onOpenCosmologicalAdmin,
  onOpenGmail,
  onOpenEula,
  onOpenDailyLogin,
  canClaimDailyLogin = false,
  dailyStreakDays = 0,
  veteranScrollsOwned = 0,
  onOpenDailyMissions,
  claimableDailyMissionsCount = 0,
  dailyMissionsClaimedCount = 0,
  dailyMissionsTotalCount = 5,
  onOpenVipSubscription,
  vipBadgeLabel = 'VIP 0',
  canClaimVipStipend = false,
  vipLoyaltyLevel = 1,
  graphicsQuality = 'ultra',
  onCycleGraphicsQuality,
  targetPlatform = 'pc_console',
  onToggleTargetPlatform,
  godmode,
  canFly = false,
  isFlying = false,
  flightAltitude = 8.5,
  flightSpeedMultiplier = 2.5,
  onToggleFlight,
  onAdjustFlightAltitude,
  canTeleport = false,
  onTeleportToWaypoint,
  onForwardBlink,
  onTouchMove,
  onTouchEnd,
  onActionClick,
  playerX = 0,
  playerZ = 18,
  resourceNodes = [],
  onSelectResourceNode,
  boundaryStatus,
  streamedChunkCount = 9,
  onFetchNewAreaData,
  isMarketplaceOpen = false,
  onToggleMarketplace,
  onOpenMarketplace,
  activeZoneName = 'Solara Citadel',
  activeZoneSafe = true,
  onOpenPause,
  onOpenOrbitalPlanet,
  onOpenUsbShield,
  isChargeSafeLocked = false,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isInventoryDrawerOpen, setIsInventoryDrawerOpen] = useState(false);
  const [isEngineSettingsOpen, setIsEngineSettingsOpen] = useState(false);
  const [isMoreHubOpen, setIsMoreHubOpen] = useState(false);
  const [isTeleportMenuOpen, setIsTeleportMenuOpen] = useState(false);

  const handleToggleMarketplace = () => {
    if (onToggleMarketplace) {
      onToggleMarketplace();
    } else if (onOpenMarketplace) {
      onOpenMarketplace();
    }
  };
  const hasMarketplaceHandler = Boolean(onToggleMarketplace || onOpenMarketplace);

  // Touch joystick tracking
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const [, setIsDraggingJoystick] = useState(false);

  const formattedHours = Math.floor(timeOfDayHours);
  const formattedMinutes = Math.floor((timeOfDayHours % 1) * 60);
  const timeString = `${String(formattedHours).padStart(2, '0')}:${String(formattedMinutes).padStart(2, '0')}`;
  const isNight = timeOfDayHours < 6 || timeOfDayHours >= 18;
  const weatherConfig = WEATHER_CONFIGS[weather] || WEATHER_CONFIGS.clear;
  const activeSpeciesSpec = getSpeciesSpec(playerAppearance.species);

  const handleJoystickTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    setIsDraggingJoystick(true);
    handleJoystickMove(e);
  };

  const handleJoystickMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!joystickBaseRef.current) return;
    const rect = joystickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = 36;

    const clampedDist = Math.min(dist, maxDist);
    const angle = Math.atan2(dy, dx);
    const posX = Math.cos(angle) * clampedDist;
    const posY = Math.sin(angle) * clampedDist;

    setJoystickPos({ x: posX, y: posY });

    if (onTouchMove) {
      onTouchMove({ x: posX / maxDist, y: posY / maxDist });
    }
  };

  const handleJoystickTouchEnd = () => {
    setIsDraggingJoystick(false);
    setJoystickPos({ x: 0, y: 0 });
    if (onTouchEnd) onTouchEnd();
  };

  const hasMoreAlert = canClaimVipStipend || canClaimDailyLogin || claimableDailyMissionsCount > 0;
  const isNearChunkEdge = Boolean(boundaryStatus?.isNearChunkEdge);
  const hudScale = getHudPlatformScale(targetPlatform);
  const { classes: hc } = hudScale;

  return (
    <div
      data-testid="game-hud-root"
      data-hud-platform={hudScale.platform}
      data-hud-text-scale={String(hudScale.textScaleFactor)}
      data-screen-shake={isNearChunkEdge ? 'active' : 'idle'}
      style={
        isNearChunkEdge && boundaryStatus
          ? {
              transform: `translate(${(boundaryStatus.shakeOffsetX * 10).toFixed(2)}px, ${(boundaryStatus.shakeOffsetY * 10).toFixed(2)}px)`,
            }
          : undefined
      }
      className="absolute inset-0 z-30 pointer-events-none select-none overflow-hidden flex flex-col justify-between p-2 sm:p-4 transition-transform duration-75"
    >
      {/* Consolidated Top Header Bar */}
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
              title="Open Character Creation Centre"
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
                  data-testid="hud-species-badge-btn"
                  onClick={() => {
                    sound.playSwing();
                    onOpenCharacterCreation();
                  }}
                  className={`hidden md:flex ${hc.badgeText} rounded-md bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-500/40 font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
                  title={`Species / Race: ${activeSpeciesSpec.name} (${activeSpeciesSpec.primaryBuffSummary})`}
                >
                  <span>{activeSpeciesSpec.icon}</span>
                  <span>{activeSpeciesSpec.name.split(' (')[0]}</span>
                </button>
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
                {onOpenVipSubscription && (
                  <button
                    type="button"
                    data-testid="hud-vip-badge-btn"
                    onClick={() => {
                      sound.playSwing();
                      onOpenVipSubscription();
                    }}
                    className={`hidden md:flex ${hc.badgeText} rounded-md bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/60 font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
                    title="Open Imperial VIP Member Subscription & Daily Stipend Chest"
                  >
                    <Crown className={`${hc.badgeIcon} text-amber-400`} />
                    <span>{vipBadgeLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="hud-gm-mod-badge-btn"
                  onClick={() => {
                    sound.playSwing();
                    onOpenAdminConsole();
                  }}
                  className={`hidden md:flex ${hc.badgeText} rounded-md bg-red-950/90 hover:bg-red-900 text-red-200 border border-red-500/60 font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
                  title="Open Administration, GM, Moderator Control & Contact (creatergame31@gmail.com)"
                >
                  <Gavel className={`${hc.badgeIcon} text-red-400`} />
                  <span>GM · MOD</span>
                </button>
                {onOpenCosmologicalAdmin && (
                  <button
                    type="button"
                    data-testid="hud-cosmology-admin-btn"
                    onClick={() => {
                      sound.playSwing();
                      onOpenCosmologicalAdmin();
                    }}
                    className={`hidden lg:flex ${hc.badgeText} rounded-md bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60 font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
                    title="Open 6-Tier Cosmological Hierarchy D3 Interactive Tree Visualizer"
                  >
                    <GitBranch className={`${hc.badgeIcon} text-cyan-400`} />
                    <span>6-Tier D3</span>
                  </button>
                )}
                {onOpenEula && (
                  <button
                    type="button"
                    data-testid="hud-eula-btn"
                    onClick={() => {
                      sound.playSwing();
                      onOpenEula();
                    }}
                    className={`hidden lg:flex ${hc.badgeText} rounded-md bg-slate-900 hover:bg-slate-800 text-amber-200 border border-amber-400/50 font-mono font-bold items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
                    title="Open End User License Agreement (EULA v1.5.0 · 17/11/2026)"
                  >
                    <Scale className={`${hc.badgeIcon} text-amber-400`} />
                    <span>EULA</span>
                  </button>
                )}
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
                    title="Toggle Sovereign Divine Flight (creatergame31@gmail.com · Hotkey [F] · E/Space Ascend · Q/Shift Descend)"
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
                      title="Open Sovereign Divine Teleportation Waypoints (creatergame31@gmail.com · [T] Forward Blink · Shift+Click 3D Scene)"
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
                <span className="text-cyan-400 font-bold">Castle Lv.{castleLevel}</span>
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
              <span
                className={`${hc.currencyValue} font-mono font-bold text-amber-200 tabular-nums`}
              >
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

            {hasMarketplaceHandler && (
              <button
                type="button"
                data-testid="hud-marketplace-btn"
                aria-pressed={isMarketplaceOpen}
                onClick={() => {
                  sound.playSwing();
                  handleToggleMarketplace();
                }}
                className={`flex items-center ${hc.topActionButton} rounded-xl border font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isMarketplaceOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-md shadow-amber-500/40'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200'
                }`}
                title="Toggle Merchant Guild & Imperial Marketplace [M]"
              >
                <ShoppingBag
                  className={`${hc.topActionIcon} ${isMarketplaceOpen ? 'text-slate-950' : 'text-amber-400'}`}
                />
                <span className="hidden sm:inline">Merchant Guild</span>
                <span className="sm:hidden">Guild</span>
              </button>
            )}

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
                  <span>SECONDARY MATERIALS & SCROLLS</span>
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

        {/* Merged World Status Widget (Zone + Weather + Clock + Audio + Collapsible Engine Settings) */}
        <div
          className="pointer-events-auto relative flex items-center justify-between sm:justify-end gap-1 sm:gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-2xl bg-slate-950/92 border border-slate-800 shadow-xl w-full sm:w-auto max-w-full self-start lg:self-auto"
          data-testid="hud-merged-status-bar"
        >
          {/* Compact Dynamic Zone Label */}
          <div
            className={`flex items-center gap-1 pr-1.5 border-r border-slate-800 ${hc.statusZoneText} font-cinzel ${
              activeZoneSafe ? 'text-emerald-300' : 'text-amber-200'
            } whitespace-nowrap min-w-0`}
          >
            <span className="truncate max-w-[92px] sm:max-w-[140px]">{activeZoneName}</span>
            <span className="text-slate-500">·</span>
            <span
              className={`font-mono text-[10px] ${activeZoneSafe ? 'text-amber-400' : 'text-rose-400'}`}
            >
              {activeZoneSafe ? 'Safe' : 'Wild'}
            </span>
          </div>

          {/* Weather Indicator */}
          <button
            type="button"
            onClick={() => {
              sound.playWeatherChange();
              if (onOpenWeather) onOpenWeather();
            }}
            className={`flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 ${hc.statusChipText} font-mono text-cyan-200 transition-colors cursor-pointer whitespace-nowrap min-w-0`}
            title="Open Weather Observatory"
          >
            <span className="text-xs">{weatherConfig.icon}</span>
            <span
              className={`font-bold text-white ${hc.statusChipText} truncate max-w-[78px] sm:max-w-none`}
            >
              {weatherConfig.name}
            </span>
            <span className="text-[10px] text-cyan-400 font-bold tabular-nums">
              {Math.ceil(weatherRemainingSec)}s
            </span>
          </button>

          {/* In-Game Clock */}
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

          {/* Sound Toggle */}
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

          {/* 1,000,000 km BRBGW Orbital Planet View Toggle */}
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

          {/* USB & Charge-Safe Defense Shield Toggle */}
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

          {/* Pause & Ascendant Arsenal Button */}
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

          {/* Collapsible Technical Metrics & Engine Settings Toggle */}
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

          {/* Collapsible Engine & Debug Settings Menu Popover */}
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

      {/* Charge-Safe Lockdown Notice Bar (Shown only while account lock is engaged) */}
      {isChargeSafeLocked && onOpenUsbShield && (
        <div
          data-testid="hud-charge-safe-banner"
          role="status"
          className="pointer-events-auto mx-auto mt-1 max-w-xl w-full px-4 py-2 rounded-xl bg-slate-950/92 border border-amber-400/50 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-medium text-amber-100 truncate">
              Charge-Safe Lock active — Economy, VIP, and Account Export writes are frozen.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSwing();
              onOpenUsbShield();
            }}
            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Manage Shield
          </button>
        </div>
      )}

      {/* Chunk Boundary Visual Warning & Area Data Fetch Prompt Banner */}
      {isNearChunkEdge && boundaryStatus && (
        <div
          data-testid="hud-chunk-boundary-warning"
          role="alert"
          className="pointer-events-auto mx-auto mt-1 max-w-xl w-full px-4 py-2.5 rounded-2xl bg-amber-950/95 border-2 border-amber-400 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold font-cinzel text-amber-100">
                Approaching {boundaryStatus.approachingDirection} Chunk Edge (
                {boundaryStatus.distanceToEdgeMeters.toFixed(1)}m)
              </div>
              <div className="text-[11px] font-mono text-amber-200/90 truncate">
                Seismic Frontier Tremor Active · Prompting Fetch for Sector [
                {boundaryStatus.targetChunkKey}]
              </div>
            </div>
          </div>

          {onFetchNewAreaData && (
            <button
              type="button"
              data-testid="hud-fetch-area-data-btn"
              onClick={() => {
                sound.playUpgradeFanfare();
                onFetchNewAreaData();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-mono font-black flex items-center gap-1.5 shadow-md cursor-pointer shrink-0 whitespace-nowrap"
            >
              <DownloadCloud className="w-4 h-4" />
              <span>Fetch New Area Data</span>
            </button>
          )}
        </div>
      )}

      {/* Middle Interactive Touch Overlay (Minimap + Virtual Joystick on Left, Quick Actions on Right) */}
      <div className="flex-1 flex items-end justify-between pointer-events-none pb-2 sm:pb-5 mb-1">
        {/* Left Column: Real-Time Minimap + Virtual Touch Joystick */}
        <div className="flex flex-col items-start gap-2">
          <Minimap
            playerX={playerX}
            playerZ={playerZ}
            resourceNodes={resourceNodes}
            boundaryStatus={boundaryStatus}
            streamedChunkCount={streamedChunkCount}
            targetPlatform={targetPlatform}
            onSelectResourceNode={onSelectResourceNode}
            onSelectCastle={onOpenCastle}
            onFetchNewAreaData={onFetchNewAreaData}
          />

          {/* On-screen Virtual Joystick (Bottom Left) */}
          <div
            ref={joystickBaseRef}
            onMouseDown={handleJoystickTouchStart}
            onTouchStart={handleJoystickTouchStart}
            onTouchMove={handleJoystickMove}
            onTouchEnd={handleJoystickTouchEnd}
            className={`pointer-events-auto relative ${hc.joystickBase} rounded-full bg-slate-950/80 border-2 border-slate-700/80 flex items-center justify-center touch-none select-none sm:opacity-90 hover:opacity-100 shadow-xl`}
            title="Virtual D-Pad (Touch / Drag to move hero)"
          >
            <div
              className={`absolute inset-0 flex items-center justify-center ${hc.joystickLabel} text-slate-400 font-mono font-bold`}
            >
              MOVE
            </div>
            <div
              className={`${hc.joystickKnob} rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg shadow-amber-500/30 transition-transform duration-75`}
              style={{
                transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)`,
              }}
            />
          </div>
        </div>

        {/* Enlarged Quick Action Touch Buttons + Sovereign Divine Flight Pod (Bottom Right) */}
        <div className="pointer-events-auto flex flex-col items-center gap-2 sm:gap-3 mr-0.5 sm:mr-2 mb-1 sm:mb-2">
          {canFly && onToggleFlight && (
            <div
              data-testid="hud-flight-control-pod"
              className="flex flex-col items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/92 border border-emerald-500/50 shadow-xl"
            >
              <button
                type="button"
                data-testid="hud-flight-ascend-btn"
                onClick={() => {
                  sound.playSwing();
                  onAdjustFlightAltitude?.(4.5);
                }}
                className={`${hc.flightStepBtn} rounded-lg bg-slate-900 hover:bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono font-bold flex items-center justify-center gap-0.5 active:scale-95 cursor-pointer`}
                title="Ascend Altitude (+4.5m · E / Space)"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>+Alt</span>
              </button>

              <button
                type="button"
                data-testid="hud-flight-action-btn"
                onClick={() => {
                  sound.playSwing();
                  onToggleFlight();
                }}
                className={`${hc.flightToggleBtn} rounded-full border-2 flex flex-col items-center justify-center transition-all active:scale-90 cursor-pointer ${
                  isFlying
                    ? 'bg-emerald-600/95 hover:bg-emerald-500 border-amber-300 text-white shadow-lg shadow-emerald-500/40'
                    : 'bg-slate-900 hover:bg-slate-800 border-cyan-400/70 text-cyan-200'
                }`}
                title="Toggle Sovereign Divine Flight (creatergame31@gmail.com · Hotkey [F])"
              >
                <span className="text-sm leading-none">🕊️</span>
                <span className="text-[10px] font-mono font-black leading-tight mt-0.5">
                  {isFlying ? `${Math.round(flightAltitude)}m` : 'FLY'}
                </span>
              </button>

              <button
                type="button"
                data-testid="hud-flight-descend-btn"
                onClick={() => {
                  sound.playSwing();
                  onAdjustFlightAltitude?.(-4.5);
                }}
                className={`${hc.flightStepBtn} rounded-lg bg-slate-900 hover:bg-amber-950 border border-amber-500/40 text-amber-300 font-mono font-bold flex items-center justify-center gap-0.5 active:scale-95 cursor-pointer`}
                title="Descend Altitude (-4.5m · Q / Shift)"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>-Alt</span>
              </button>

              {canTeleport && onForwardBlink && (
                <button
                  type="button"
                  data-testid="hud-teleport-blink-btn"
                  onClick={() => {
                    sound.playSwing();
                    onForwardBlink();
                  }}
                  className={`${hc.flightStepBtn} rounded-lg bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-400/60 text-cyan-200 font-mono font-bold flex items-center justify-center gap-0.5 active:scale-95 cursor-pointer`}
                  title="Sovereign Forward Astral Blink (+12m · Hotkey [T])"
                >
                  <span>⚡</span>
                  <span>Blink</span>
                </button>
              )}
            </div>
          )}

          {hasMarketplaceHandler && (
            <button
              type="button"
              data-testid="hud-merchant-guild-btn"
              aria-label="Toggle Merchant Guild Marketplace"
              aria-pressed={isMarketplaceOpen}
              onClick={() => {
                sound.playSwing();
                handleToggleMarketplace();
              }}
              className={`relative ${hc.merchantActionBtn} rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-90 cursor-pointer shadow-xl ${
                isMarketplaceOpen
                  ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 border-white text-slate-950 shadow-amber-400/50 ring-2 ring-amber-300'
                  : 'bg-gradient-to-br from-amber-600/95 via-amber-700/95 to-slate-950 hover:from-amber-500 hover:to-amber-700 border-amber-300/90 text-amber-100 shadow-amber-950/90'
              }`}
              title="Toggle Merchant Guild & Imperial Marketplace (Hotkey [M])"
            >
              <span
                className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-md text-[8px] font-mono font-black border ${
                  isMarketplaceOpen
                    ? 'bg-emerald-400 text-slate-950 border-white'
                    : 'bg-slate-950 text-amber-300 border-amber-400/70'
                }`}
              >
                {isMarketplaceOpen ? 'OPEN' : 'GUILD'}
              </span>
              <ShoppingBag
                className={`${hc.merchantActionIcon} ${isMarketplaceOpen ? 'text-slate-950' : 'text-amber-300'}`}
              />
              <span
                className={`${hc.merchantActionLabel} font-cinzel font-black leading-none tracking-tight text-center ${
                  isMarketplaceOpen ? 'text-slate-950' : 'text-amber-100'
                }`}
              >
                Merchant
              </span>
              <span
                className={`${hc.merchantActionSubLabel} font-mono font-bold leading-none ${
                  isMarketplaceOpen ? 'text-slate-900' : 'text-amber-300'
                }`}
              >
                Guild
              </span>
            </button>
          )}

          <button
            type="button"
            data-testid="hud-action-attack-btn"
            onClick={() => onActionClick?.('attack')}
            className={`${hc.attackActionBtn} rounded-full bg-rose-600/95 hover:bg-rose-500 border-2 border-rose-300/90 shadow-xl shadow-rose-950/80 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer`}
            aria-label="Attack Target"
          >
            <Swords className={hc.attackActionIcon} />
          </button>
          <button
            type="button"
            data-testid="hud-action-gather-btn"
            onClick={() => onActionClick?.('gather')}
            className={`${hc.gatherActionBtn} rounded-full bg-emerald-600/95 hover:bg-emerald-500 border-2 border-emerald-300/90 shadow-xl shadow-emerald-950/80 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer`}
            aria-label="Gather Node"
          >
            <Pickaxe className={hc.gatherActionIcon} />
          </button>
        </div>
      </div>

      {/* Unified Bottom Control Dock (5 Square Icon Tabs + Expandable Command Hub Drawer) */}
      <div className="pointer-events-auto mx-auto w-full max-w-md sm:max-w-lg flex flex-col items-center relative">
        {/* Pop-up More / Kingdom Command Hub Drawer */}
        {isMoreHubOpen && !isDockCollapsed && (
          <div
            data-testid="dock-more-hub-drawer"
            className={`w-full mb-2 p-2.5 sm:p-3 max-h-[55vh] overflow-y-auto rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl grid ${hc.moreDrawerGrid}`}
          >
            {onOpenVipSubscription && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenVipSubscription();
                }}
                data-testid="dock-vip-pass-btn"
                className={`${hc.moreTileBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                  canClaimVipStipend
                    ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                    : 'bg-slate-900 hover:bg-slate-800 border-amber-500/40 text-amber-300'
                }`}
              >
                <Crown className={`${hc.moreTileIcon} text-amber-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  VIP Pass
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300 tabular-nums`}>
                  {canClaimVipStipend ? 'STIPEND!' : `Lv.${vipLoyaltyLevel}`}
                </span>
              </button>
            )}

            {onOpenDailyLogin && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenDailyLogin();
                }}
                data-testid="dock-daily-login-btn"
                className={`${hc.moreTileBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                  canClaimDailyLogin
                    ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                    : 'bg-slate-900 hover:bg-slate-800 border-amber-500/40 text-amber-200'
                }`}
              >
                <Gift className={`${hc.moreTileIcon} text-amber-300`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Daily Login
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300 tabular-nums`}>
                  {canClaimDailyLogin ? 'READY!' : `${dailyStreakDays}d`}
                </span>
              </button>
            )}

            {onOpenDailyMissions && (
              <button
                type="button"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenDailyMissions();
                }}
                data-testid="dock-daily-missions-btn"
                className={`${hc.moreTileBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                  claimableDailyMissionsCount > 0
                    ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100'
                    : 'bg-slate-900 hover:bg-slate-800 border-cyan-500/40 text-cyan-200'
                }`}
              >
                <ClipboardList className={`${hc.moreTileIcon} text-cyan-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Missions
                </span>
                <span className={`${hc.moreTileSub} font-mono text-cyan-300 tabular-nums`}>
                  {claimableDailyMissionsCount > 0
                    ? `CLAIM (${claimableDailyMissionsCount})`
                    : `${dailyMissionsClaimedCount}/${dailyMissionsTotalCount}`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenWorldAI?.();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Brain className={`${hc.moreTileIcon} text-cyan-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                World AI
              </span>
              <span className={`${hc.moreTileSub} font-mono text-cyan-300`}>Lv1000</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenWorldBoss();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-purple-500/40 text-purple-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Flame className={`${hc.moreTileIcon} text-purple-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                Rally
              </span>
              <span className={`${hc.moreTileSub} font-mono text-purple-200`}>1T Cap</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenClan();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-blue-500/40 text-blue-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Shield className={`${hc.moreTileIcon} text-blue-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                Clan
              </span>
              <span className={`${hc.moreTileSub} font-mono text-blue-200`}>Territory</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenResources();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Pickaxe className={`${hc.moreTileIcon} text-emerald-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                Harvest
              </span>
              <span className={`${hc.moreTileSub} font-mono text-emerald-200`}>Lv 1-10</span>
            </button>

            {hasMarketplaceHandler && (
              <button
                type="button"
                data-testid="dock-marketplace-btn"
                aria-pressed={isMarketplaceOpen}
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  handleToggleMarketplace();
                }}
                className={`${hc.moreTileBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                  isMarketplaceOpen
                    ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                    : 'bg-amber-950/75 hover:bg-amber-900/75 border-amber-400/60 text-amber-200'
                }`}
              >
                <ShoppingBag className={`${hc.moreTileIcon} text-amber-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Merchant Guild
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300`}>Marketplace</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playWeatherChange();
                setIsMoreHubOpen(false);
                onOpenWeather?.();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <CloudRain className={`${hc.moreTileIcon} text-cyan-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                Weather
              </span>
              <span className={`${hc.moreTileSub} font-mono text-cyan-200`}>
                {weatherConfig.name.split(' ')[0]}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenLeaderboard();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Trophy className={`${hc.moreTileIcon} text-amber-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                Rankings
              </span>
              <span className={`${hc.moreTileSub} font-mono text-slate-400`}>Top 10</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenCppCore();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Cpu className={`${hc.moreTileIcon} text-emerald-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-mono whitespace-nowrap`}>
                C++ 20+
              </span>
              <span className={`${hc.moreTileSub} font-mono text-emerald-400`}>Engine</span>
            </button>

            <button
              type="button"
              data-testid="dock-gm-mod-btn"
              onClick={() => {
                sound.playSwing();
                setIsMoreHubOpen(false);
                onOpenAdminConsole();
              }}
              className={`${hc.moreTileBtn} rounded-xl bg-red-950/70 hover:bg-red-900/70 border border-red-500/50 text-red-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
            >
              <Gavel className={`${hc.moreTileIcon} text-red-400`} />
              <span className={`${hc.moreTileTitle} font-bold font-mono whitespace-nowrap`}>
                GM / Mod
              </span>
              <span className={`${hc.moreTileSub} font-mono text-amber-300`}>Admin</span>
            </button>

            {onOpenLoreHistory && (
              <button
                type="button"
                data-testid="dock-lore-history-btn"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenLoreHistory();
                }}
                className={`${hc.moreTileBtn} rounded-xl bg-fuchsia-950/70 hover:bg-fuchsia-900/70 border border-fuchsia-500/50 text-fuchsia-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
              >
                <BookOpen className={`${hc.moreTileIcon} text-fuchsia-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Lore &amp; History
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300`}>7 Epochs</span>
              </button>
            )}

            {onOpenCosmologicalAdmin && (
              <button
                type="button"
                data-testid="dock-cosmology-admin-btn"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenCosmologicalAdmin();
                }}
                className={`${hc.moreTileBtn} rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/50 text-cyan-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
              >
                <GitBranch className={`${hc.moreTileIcon} text-cyan-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Cosmology D3
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300`}>6-Tier Tree</span>
              </button>
            )}

            {onOpenGmail && (
              <button
                type="button"
                data-testid="dock-gmail-btn"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenGmail();
                }}
                className={`${hc.moreTileBtn} rounded-xl bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/50 text-amber-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
              >
                <Mail className={`${hc.moreTileIcon} text-amber-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  Gmail
                </span>
                <span className={`${hc.moreTileSub} font-mono text-amber-300`}>Dispatch</span>
              </button>
            )}

            {onOpenEula && (
              <button
                type="button"
                data-testid="dock-eula-btn"
                onClick={() => {
                  sound.playSwing();
                  setIsMoreHubOpen(false);
                  onOpenEula();
                }}
                className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/45 text-amber-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
              >
                <Scale className={`${hc.moreTileIcon} text-amber-400`} />
                <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
                  EULA
                </span>
                <span className={`${hc.moreTileSub} font-mono text-slate-400`}>Legal</span>
              </button>
            )}
          </div>
        )}

        {/* Collapse / Expand Toggle */}
        <button
          type="button"
          onClick={() => {
            sound.playSwing();
            setIsDockCollapsed(!isDockCollapsed);
            setIsMoreHubOpen(false);
          }}
          className={`${hc.dockCollapseBtn} rounded-t-xl bg-slate-950/92 border-t border-x border-slate-700 font-mono font-bold text-slate-300 flex items-center gap-1 hover:text-white transition-colors cursor-pointer`}
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Show Command Dock
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Zen Mode
            </>
          )}
        </button>

        {/* 5 Square Icon Tabs (No Horizontal Overflow on Mobile Portrait) */}
        <div
          data-testid="hud-bottom-tab-bar"
          className={`w-full px-2 py-1.5 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl grid grid-cols-5 gap-1.5 sm:gap-2 transition-all duration-200 ${
            isDockCollapsed
              ? 'translate-y-24 opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <button
            type="button"
            data-testid="dock-castle-btn"
            onClick={() => {
              sound.playSwing();
              setIsMoreHubOpen(false);
              onOpenCastle();
            }}
            className={`${hc.dockTabBtn} rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
          >
            <Castle className={`${hc.dockTabIcon} text-amber-400`} />
            <span
              className={`${hc.dockTabLabel} font-bold font-cinzel leading-none whitespace-nowrap`}
            >
              Castle
            </span>
          </button>

          <button
            type="button"
            data-testid="dock-barracks-btn"
            onClick={() => {
              sound.playSwing();
              setIsMoreHubOpen(false);
              onOpenTroops();
            }}
            className={`${hc.dockTabBtn} rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
          >
            <Swords className={`${hc.dockTabIcon} text-rose-400`} />
            <span
              className={`${hc.dockTabLabel} font-bold font-cinzel leading-none whitespace-nowrap`}
            >
              Barracks
            </span>
          </button>

          <button
            type="button"
            data-testid="dock-cultivate-btn"
            onClick={() => {
              sound.playSwing();
              setIsMoreHubOpen(false);
              onOpenCultivation();
            }}
            className={`${hc.dockTabBtn} rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-100 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
          >
            <Sparkles className={`${hc.dockTabIcon} text-amber-300`} />
            <span
              className={`${hc.dockTabLabel} font-bold font-cinzel leading-none whitespace-nowrap`}
            >
              Cultivate
            </span>
          </button>

          <button
            type="button"
            data-testid="dock-heroes-btn"
            onClick={() => {
              sound.playSwing();
              setIsMoreHubOpen(false);
              onOpenHeroes();
            }}
            className={`${hc.dockTabBtn} rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
          >
            <Award className={`${hc.dockTabIcon} text-indigo-400`} />
            <span
              className={`${hc.dockTabLabel} font-bold font-cinzel leading-none whitespace-nowrap`}
            >
              Heroes
            </span>
          </button>

          <button
            type="button"
            data-testid="dock-more-hub-btn"
            aria-expanded={isMoreHubOpen}
            onClick={() => {
              sound.playSwing();
              setIsMoreHubOpen((prev) => !prev);
            }}
            className={`relative ${hc.dockTabBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
              isMoreHubOpen
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            <LayoutGrid className={`${hc.dockTabIcon} text-cyan-400`} />
            <span
              className={`${hc.dockTabLabel} font-bold font-cinzel leading-none whitespace-nowrap`}
            >
              More
            </span>
            {hasMoreAlert && (
              <span className="absolute top-1 right-1.5 px-1 rounded bg-amber-400 text-slate-950 text-[8px] font-mono font-black">
                !
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
