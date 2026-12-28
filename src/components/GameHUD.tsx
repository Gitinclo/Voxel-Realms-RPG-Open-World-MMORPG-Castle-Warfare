/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import {
  AlertTriangle,
  Award,
  Castle,
  ChevronDown,
  ChevronUp,
  DownloadCloud,
  LayoutGrid,
  Pickaxe,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
} from 'lucide-react';
import { CharacterAppearance, GameResources, ResourceNode } from '../types/game';
import { WeatherType, WEATHER_CONFIGS } from '../game/weather';
import { getSpeciesSpec } from '../game/species';
import { GodTeleportWaypointId } from '../game/godModeCharacter';
import { ChunkBoundaryProximityEvaluation } from '../game/openWorld3DEngine';
import { getHudPlatformScale } from '../game/hudPlatformScale';
import { Minimap } from './Minimap';
import { TopStatusBar } from './hud/TopStatusBar';
import { MoreHubDrawer } from './hud/MoreHubDrawer';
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
  onOpenDungeonArena?: () => void;
  onOpenSecretRealms?: () => void;
  activeZoneName?: string;
  activeZoneSafe?: boolean;
  onOpenPause?: () => void;
  onOpenOrbitalPlanet?: () => void;
  onOpenUsbShield?: () => void;
  isChargeSafeLocked?: boolean;
  isRealismPipelineOpen?: boolean;
  onToggleRealismPipeline?: () => void;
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
  onOpenDungeonArena,
  onOpenSecretRealms,
  activeZoneName = 'Solara Citadel',
  activeZoneSafe = true,
  onOpenPause,
  onOpenOrbitalPlanet,
  onOpenUsbShield,
  isChargeSafeLocked = false,
  isRealismPipelineOpen = false,
  onToggleRealismPipeline,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isMoreHubOpen, setIsMoreHubOpen] = useState(false);

  const handleToggleMarketplace = () => {
    if (onToggleMarketplace) {
      onToggleMarketplace();
    } else if (onOpenMarketplace) {
      onOpenMarketplace();
    }
  };
  const hasMarketplaceHandler = Boolean(onToggleMarketplace || onOpenMarketplace);

  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const [, setIsDraggingJoystick] = useState(false);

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
      <TopStatusBar
        playerAppearance={playerAppearance}
        castleLevel={castleLevel}
        playerPower={playerPower}
        resources={resources}
        timeOfDayHours={timeOfDayHours}
        timeSpeedMultiplier={timeSpeedMultiplier}
        weather={weather}
        weatherRemainingSec={weatherRemainingSec}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
        onCycleTimeSpeed={onCycleTimeSpeed}
        onOpenWeather={onOpenWeather}
        cultivationRealmName={cultivationRealmName}
        cultivationLayer={cultivationLayer}
        cultivationLifespanLabel={cultivationLifespanLabel}
        onOpenCultivation={onOpenCultivation}
        onOpenCharacterCreation={onOpenCharacterCreation}
        onOpenResources={onOpenResources}
        onOpenCppCore={onOpenCppCore}
        onOpenAdminConsole={onOpenAdminConsole}
        onOpenDailyLogin={onOpenDailyLogin}
        canClaimDailyLogin={canClaimDailyLogin}
        veteranScrollsOwned={veteranScrollsOwned}
        onOpenDailyMissions={onOpenDailyMissions}
        claimableDailyMissionsCount={claimableDailyMissionsCount}
        dailyMissionsClaimedCount={dailyMissionsClaimedCount}
        dailyMissionsTotalCount={dailyMissionsTotalCount}
        graphicsQuality={graphicsQuality}
        onCycleGraphicsQuality={onCycleGraphicsQuality}
        targetPlatform={targetPlatform}
        onToggleTargetPlatform={onToggleTargetPlatform}
        godmode={godmode}
        canFly={canFly}
        isFlying={isFlying}
        flightAltitude={flightAltitude}
        flightSpeedMultiplier={flightSpeedMultiplier}
        onToggleFlight={onToggleFlight}
        canTeleport={canTeleport}
        onTeleportToWaypoint={onTeleportToWaypoint}
        onForwardBlink={onForwardBlink}
        activeZoneName={activeZoneName}
        activeZoneSafe={activeZoneSafe}
        onOpenPause={onOpenPause}
        onOpenOrbitalPlanet={onOpenOrbitalPlanet}
        onOpenUsbShield={onOpenUsbShield}
        isChargeSafeLocked={isChargeSafeLocked}
        isRealismPipelineOpen={isRealismPipelineOpen}
        onToggleRealismPipeline={onToggleRealismPipeline}
        hudScale={hudScale}
      />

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

      {/* Middle Interactive Touch Overlay (Minimap top-left on mobile / bottom-left on desktop + Joystick bottom-left, Quick Actions bottom-right) */}
      <div className="flex-1 flex items-stretch justify-between pointer-events-none pb-2 sm:pb-5 mb-1">
        {/* Left Column: Real-Time Minimap + Virtual Touch Joystick */}
        <div className="flex flex-col items-start justify-between sm:justify-end gap-2">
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
        <div className="pointer-events-auto self-end flex flex-col items-center gap-2 sm:gap-3 mr-0.5 sm:mr-2 mb-1 sm:mb-2">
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
                title="Toggle Sovereign Divine Flight ([F])"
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
                  title="Sovereign Forward Astral Blink (+12m · [T])"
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
        {isMoreHubOpen && !isDockCollapsed && (
          <MoreHubDrawer
            hudScale={hudScale}
            speciesName={activeSpeciesSpec.name}
            speciesIcon={activeSpeciesSpec.icon}
            weatherName={weatherConfig.name}
            vipBadgeLabel={vipBadgeLabel}
            vipLoyaltyLevel={vipLoyaltyLevel}
            canClaimVipStipend={canClaimVipStipend}
            canClaimDailyLogin={canClaimDailyLogin}
            dailyStreakDays={dailyStreakDays}
            claimableDailyMissionsCount={claimableDailyMissionsCount}
            dailyMissionsClaimedCount={dailyMissionsClaimedCount}
            dailyMissionsTotalCount={dailyMissionsTotalCount}
            isMarketplaceOpen={isMarketplaceOpen}
            hasMarketplaceHandler={hasMarketplaceHandler}
            onClose={() => setIsMoreHubOpen(false)}
            onOpenCharacterCreation={onOpenCharacterCreation}
            onOpenVipSubscription={onOpenVipSubscription}
            onOpenDailyLogin={onOpenDailyLogin}
            onOpenDailyMissions={onOpenDailyMissions}
            onOpenWorldAI={onOpenWorldAI}
            onOpenWorldBoss={onOpenWorldBoss}
            onOpenClan={onOpenClan}
            onOpenResources={onOpenResources}
            onToggleMarketplace={handleToggleMarketplace}
            onOpenDungeonArena={onOpenDungeonArena}
            onOpenSecretRealms={onOpenSecretRealms}
            onOpenWeather={onOpenWeather}
            onOpenLeaderboard={onOpenLeaderboard}
            onOpenCppCore={onOpenCppCore}
            onOpenAdminConsole={onOpenAdminConsole}
            onOpenLoreHistory={onOpenLoreHistory}
            onOpenCosmologicalAdmin={onOpenCosmologicalAdmin}
            onOpenGmail={onOpenGmail}
            onOpenEula={onOpenEula}
          />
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
