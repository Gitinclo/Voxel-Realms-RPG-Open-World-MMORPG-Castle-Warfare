/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Brain,
  ClipboardList,
  CloudRain,
  Compass,
  Cpu,
  Crown,
  Flame,
  Gavel,
  Gift,
  GitBranch,
  Mail,
  Pickaxe,
  Scale,
  Shield,
  ShoppingBag,
  Swords,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type { HudPlatformScaleProfile } from '../../game/hudPlatformScale';
import { sound } from '../../game/audio';

export interface MoreHubDrawerProps {
  hudScale: HudPlatformScaleProfile;
  speciesName: string;
  speciesIcon: string;
  weatherName: string;
  vipBadgeLabel: string;
  vipLoyaltyLevel: number;
  canClaimVipStipend: boolean;
  canClaimDailyLogin: boolean;
  dailyStreakDays: number;
  claimableDailyMissionsCount: number;
  dailyMissionsClaimedCount: number;
  dailyMissionsTotalCount: number;
  isMarketplaceOpen: boolean;
  hasMarketplaceHandler: boolean;
  onClose: () => void;
  onOpenCharacterCreation: () => void;
  onOpenVipSubscription?: () => void;
  onOpenDailyLogin?: () => void;
  onOpenDailyMissions?: () => void;
  onOpenWorldAI?: () => void;
  onOpenWorldBoss: () => void;
  onOpenClan: () => void;
  onOpenResources: () => void;
  onToggleMarketplace: () => void;
  onOpenDungeonArena?: () => void;
  onOpenSecretRealms?: () => void;
  onOpenWeather?: () => void;
  onOpenLeaderboard: () => void;
  onOpenCppCore: () => void;
  onOpenAdminConsole: () => void;
  onOpenLoreHistory?: () => void;
  onOpenCosmologicalAdmin?: () => void;
  onOpenGmail?: () => void;
  onOpenEula?: () => void;
}

export const MoreHubDrawer: React.FC<MoreHubDrawerProps> = ({
  hudScale,
  speciesName,
  speciesIcon,
  weatherName,
  vipBadgeLabel,
  vipLoyaltyLevel,
  canClaimVipStipend,
  canClaimDailyLogin,
  dailyStreakDays,
  claimableDailyMissionsCount,
  dailyMissionsClaimedCount,
  dailyMissionsTotalCount,
  isMarketplaceOpen,
  hasMarketplaceHandler,
  onClose,
  onOpenCharacterCreation,
  onOpenVipSubscription,
  onOpenDailyLogin,
  onOpenDailyMissions,
  onOpenWorldAI,
  onOpenWorldBoss,
  onOpenClan,
  onOpenResources,
  onToggleMarketplace,
  onOpenDungeonArena,
  onOpenSecretRealms,
  onOpenWeather,
  onOpenLeaderboard,
  onOpenCppCore,
  onOpenAdminConsole,
  onOpenLoreHistory,
  onOpenCosmologicalAdmin,
  onOpenGmail,
  onOpenEula,
}) => {
  const { classes: hc } = hudScale;

  const launch = (fn?: () => void, isWeather = false) => {
    if (isWeather) {
      sound.playWeatherChange();
    } else {
      sound.playSwing();
    }
    onClose();
    fn?.();
  };

  return (
    <div
      data-testid="dock-more-hub-drawer"
      className={`w-full mb-2 p-2.5 sm:p-3 max-h-[55vh] overflow-y-auto rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl grid ${hc.moreDrawerGrid}`}
    >
      {onOpenDungeonArena && (
        <button
          type="button"
          data-testid="dock-dungeon-arena-btn"
          onClick={() => launch(onOpenDungeonArena)}
          className={`${hc.moreTileBtn} rounded-xl bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/50 text-amber-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
        >
          <Swords className={`${hc.moreTileIcon} text-amber-400`} />
          <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
            Raids &amp; PvP
          </span>
          <span className={`${hc.moreTileSub} font-mono text-amber-300`}>Dungeon Arena</span>
        </button>
      )}

      {onOpenSecretRealms && (
        <button
          type="button"
          data-testid="dock-secret-realms-btn"
          onClick={() => launch(onOpenSecretRealms)}
          className={`${hc.moreTileBtn} rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-500/50 text-emerald-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
        >
          <Compass className={`${hc.moreTileIcon} text-emerald-400`} />
          <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
            Secret Realms
          </span>
          <span className={`${hc.moreTileSub} font-mono text-emerald-300`}>Auction</span>
        </button>
      )}

      <button
        type="button"
        data-testid="dock-species-btn"
        onClick={() => launch(onOpenCharacterCreation)}
        className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-200 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
      >
        <UserCheck className={`${hc.moreTileIcon} text-cyan-400`} />
        <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
          {speciesIcon} {speciesName.split(' (')[0]}
        </span>
        <span className={`${hc.moreTileSub} font-mono text-cyan-300`}>Avatar</span>
      </button>

      {onOpenVipSubscription && (
        <button
          type="button"
          onClick={() => launch(onOpenVipSubscription)}
          data-testid="dock-vip-pass-btn"
          className={`${hc.moreTileBtn} rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
            canClaimVipStipend
              ? 'bg-amber-500/25 border-amber-300 text-amber-100'
              : 'bg-slate-900 hover:bg-slate-800 border-amber-500/40 text-amber-300'
          }`}
        >
          <Crown className={`${hc.moreTileIcon} text-amber-400`} />
          <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
            {vipBadgeLabel}
          </span>
          <span className={`${hc.moreTileSub} font-mono text-amber-300 tabular-nums`}>
            {canClaimVipStipend ? 'STIPEND!' : `Lv.${vipLoyaltyLevel}`}
          </span>
        </button>
      )}

      {onOpenDailyLogin && (
        <button
          type="button"
          onClick={() => launch(onOpenDailyLogin)}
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
          onClick={() => launch(onOpenDailyMissions)}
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
        onClick={() => launch(onOpenWorldAI)}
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
        onClick={() => launch(onOpenWorldBoss)}
        className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-purple-500/40 text-purple-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
      >
        <Flame className={`${hc.moreTileIcon} text-purple-400`} />
        <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>Rally</span>
        <span className={`${hc.moreTileSub} font-mono text-purple-200`}>1T Cap</span>
      </button>

      <button
        type="button"
        onClick={() => launch(onOpenClan)}
        className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-blue-500/40 text-blue-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
      >
        <Shield className={`${hc.moreTileIcon} text-blue-400`} />
        <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>Clan</span>
        <span className={`${hc.moreTileSub} font-mono text-blue-200`}>Territory</span>
      </button>

      <button
        type="button"
        onClick={() => launch(onOpenResources)}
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
          onClick={() => launch(onToggleMarketplace)}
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
        onClick={() => launch(onOpenWeather, true)}
        className={`${hc.moreTileBtn} rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
      >
        <CloudRain className={`${hc.moreTileIcon} text-cyan-400`} />
        <span className={`${hc.moreTileTitle} font-bold font-cinzel whitespace-nowrap`}>
          Weather
        </span>
        <span className={`${hc.moreTileSub} font-mono text-cyan-200`}>
          {weatherName.split(' ')[0]}
        </span>
      </button>

      <button
        type="button"
        onClick={() => launch(onOpenLeaderboard)}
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
        data-testid="dock-cpp-btn"
        onClick={() => launch(onOpenCppCore)}
        className={`${hc.moreTileBtn} rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer`}
      >
        <Cpu className={`${hc.moreTileIcon} text-emerald-400`} />
        <span className={`${hc.moreTileTitle} font-bold font-mono whitespace-nowrap`}>C++ 20+</span>
        <span className={`${hc.moreTileSub} font-mono text-emerald-400`}>Engine</span>
      </button>

      <button
        type="button"
        data-testid="dock-gm-mod-btn"
        onClick={() => launch(onOpenAdminConsole)}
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
          onClick={() => launch(onOpenLoreHistory)}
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
          onClick={() => launch(onOpenCosmologicalAdmin)}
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
          onClick={() => launch(onOpenGmail)}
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
          onClick={() => launch(onOpenEula)}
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
  );
};
