/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type {
  CraftingDiscipline,
  CultivationNomenclaturePreset,
  PlayerCultivationState,
} from '../types/cultivation';
import {
  calculateEquippedCraftingBonuses,
  createInitialCraftingState,
  evaluateCraftPreview,
  executeCraftRecipe,
  forageCraftingMaterials,
  getRecipesByDiscipline,
  socketSpiritStoneIntoArtifact,
  toggleEquipForgedArtifact,
} from '../game/cultivationDeepSystems';

interface CultivationCraftingPavilionPanelProps {
  cultivation: PlayerCultivationState;
  preset: CultivationNomenclaturePreset;
  zoneDensityMult: number;
  onUpdateCultivation: (next: PlayerCultivationState, feedbackMessage?: string) => void;
  onSyncCraftToServer?: (recipeId: string, focusDialPct: number) => void;
}

export const CultivationCraftingPavilionPanel: React.FC<CultivationCraftingPavilionPanelProps> = ({
  cultivation,
  preset,
  zoneDensityMult,
  onUpdateCultivation,
  onSyncCraftToServer,
}) => {
  const [discipline, setDiscipline] = useState<CraftingDiscipline>('alchemy');
  const [focusDialPct, setFocusDialPct] = useState<number>(65);
  const [feedback, setFeedback] = useState<string | null>(null);

  const crafting = cultivation.crafting ?? createInitialCraftingState();
  const recipes = getRecipesByDiscipline(discipline);
  const activeBonuses = calculateEquippedCraftingBonuses(crafting);

  const handleForage = () => {
    const res = forageCraftingMaterials(cultivation, zoneDensityMult);
    setFeedback(res.message);
    onUpdateCultivation(res.updatedState, res.message);
  };

  const handleCraft = (recipeId: string) => {
    const res = executeCraftRecipe(cultivation, recipeId, focusDialPct);
    setFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
      onSyncCraftToServer?.(recipeId, focusDialPct);
    }
  };

  const handleSocketArtifact = (artifactId: string) => {
    const res = socketSpiritStoneIntoArtifact(cultivation, artifactId);
    setFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
    }
  };

  const handleToggleEquip = (artifactId: string) => {
    const next = toggleEquipForgedArtifact(cultivation, artifactId);
    onUpdateCultivation(next);
  };

  const dialLabel =
    discipline === 'alchemy'
      ? 'Cauldron Flame Heat'
      : discipline === 'talisman'
        ? 'Cinnabar Ink Saturation'
        : 'Hammer Resonance Cadence';

  return (
    <div className="space-y-5">
      {/* Top Discipline Filter & Materials Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setDiscipline('alchemy')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              discipline === 'alchemy'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {preset === 'bilingual' ? 'Alchemy Cauldron (炼丹)' : 'Alchemy Cauldron'}
          </button>
          <button
            type="button"
            onClick={() => setDiscipline('talisman')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              discipline === 'talisman'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {preset === 'bilingual' ? 'Talisman Desk (制符)' : 'Talisman Desk'}
          </button>
          <button
            type="button"
            onClick={() => setDiscipline('artifact')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              discipline === 'artifact'
                ? 'bg-amber-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {preset === 'bilingual' ? 'Artifact Forge (炼器)' : 'Artifact Forge'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
          <span>Herbs {crafting.materials.spiritHerbs}</span>
          <span aria-hidden="true">·</span>
          <span>Beast Cores {crafting.materials.beastCores}</span>
          <span aria-hidden="true">·</span>
          <span>Astral Ores {crafting.materials.astralOres}</span>
          <button
            type="button"
            onClick={handleForage}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-sans font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Forage Zone Materials
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs text-slate-200">
          {feedback}
        </div>
      )}

      {/* Precision Control Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-[220px] flex-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">{dialLabel}</span>
            <span className="font-mono tabular-nums text-amber-300">
              {focusDialPct}% (Sweet Spot ~65%)
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            value={focusDialPct}
            onChange={(e) => setFocusDialPct(Number(e.target.value))}
            aria-label={dialLabel}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-300 flex flex-wrap gap-3">
          <span>Loadout Qi +{activeBonuses.qiRateBonusPct}%</span>
          <span aria-hidden="true">·</span>
          <span>Breakthrough +{activeBonuses.breakthroughBonusPct}%</span>
          <span aria-hidden="true">·</span>
          <span>ATK +{activeBonuses.combatAttackBonusPct}%</span>
          <span aria-hidden="true">·</span>
          <span>DEF +{activeBonuses.combatDefenseBonusPct}%</span>
        </div>
      </div>

      {/* Recipes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recipes.map((recipe) => {
          const preview = evaluateCraftPreview(cultivation, recipe.id, focusDialPct);
          return (
            <div
              key={recipe.id}
              className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="text-xs text-slate-400 font-mono tabular-nums">
                  Expected Purity {preview.expectedPurityPct}% · {preview.gradeLabel}
                </div>
                <h4 className="text-sm font-bold text-white">
                  {preset === 'bilingual'
                    ? `${recipe.name} (${recipe.chineseName})`
                    : recipe.cleanEnglishName}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{recipe.description}</p>
                <div className="text-xs text-emerald-300 font-medium">{recipe.outputLabel}</div>
                <div className="text-xs text-slate-400 font-mono tabular-nums">
                  Cost: {recipe.spiritStoneCost.toLocaleString()} Stones
                  {recipe.materialCosts.spiritHerbs > 0 &&
                    ` · ${recipe.materialCosts.spiritHerbs} Herbs`}
                  {recipe.materialCosts.beastCores > 0 &&
                    ` · ${recipe.materialCosts.beastCores} Cores`}
                  {recipe.materialCosts.astralOres > 0 &&
                    ` · ${recipe.materialCosts.astralOres} Ores`}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCraft(recipe.id)}
                disabled={!preview.canAfford}
                className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap"
              >
                {preview.canAfford
                  ? 'Craft Now'
                  : (preview.missingReason ?? 'Insufficient Materials')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Active Talismans & Forged Artifacts Loadout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Active Inscribed Talismans</h4>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {crafting.activeTalismans.length} active
            </span>
          </div>
          {crafting.activeTalismans.length === 0 ? (
            <p className="text-xs text-slate-400">
              No active talismans inscribed yet. Switch to Talisman Desk to inscribe battle and Qi
              seals.
            </p>
          ) : (
            <div className="space-y-2">
              {crafting.activeTalismans.map((tal) => (
                <div
                  key={tal.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-cyan-200">
                      {preset === 'bilingual' ? `${tal.name} (${tal.chineseName})` : tal.name}
                    </div>
                    <div className="text-slate-400 font-mono tabular-nums">
                      Qi +{tal.qiRateBonusPct}% · Breakthrough +{tal.breakthroughBonusPct}% · ATK +
                      {tal.combatAttackBonusPct}%
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-cyan-300 shrink-0">
                    {tal.chargesRemaining} charges
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">
              Forged Artifacts & Spirit Stone Sockets
            </h4>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              Equipped {crafting.equippedArtifactIds.length}/3
            </span>
          </div>
          {crafting.artifacts.length === 0 ? (
            <p className="text-xs text-slate-400">
              No artifacts forged yet. Visit Artifact Forge to temper weapons, armor relics, and
              socket Spirit Stones.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {crafting.artifacts.map((art) => {
                const isEquipped = crafting.equippedArtifactIds.includes(art.id);
                return (
                  <div
                    key={art.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-amber-200">
                        {preset === 'bilingual' ? `${art.name} (${art.chineseName})` : art.name}
                      </div>
                      <div className="text-slate-400 font-mono tabular-nums">
                        Purity {art.purityPct}% · ATK +{art.attackBonusPct}% · DEF +
                        {art.defenseBonusPct}% · Sockets {art.socketedStones}/{art.maxSockets}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSocketArtifact(art.id)}
                        disabled={art.socketedStones >= art.maxSockets}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-300 font-semibold transition-colors whitespace-nowrap"
                      >
                        Socket Stone
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleEquip(art.id)}
                        className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap ${
                          isEquipped
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {isEquipped ? 'Equipped' : 'Equip'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
