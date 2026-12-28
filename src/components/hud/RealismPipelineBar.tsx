/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Layers, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  ALL_REALISM_STAGES_ON,
  FLAT_BASELINE_FLAGS,
  REALISM_PIPELINE_STAGES,
  type RealismStageId,
  type RenderingPipelineFlags,
  buildPipelineFlagsForStep,
  resolvePipelineStatusSummary,
} from '../../game/renderingPipeline10';
import { sound } from '../../game/audio';

export interface RealismPipelineBarProps {
  flags: RenderingPipelineFlags;
  onChangeFlags: React.Dispatch<React.SetStateAction<RenderingPipelineFlags>>;
  onClose: () => void;
}

export const RealismPipelineBar: React.FC<RealismPipelineBarProps> = ({
  flags,
  onChangeFlags,
  onClose,
}) => {
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [focusedStageId, setFocusedStageId] = useState<RealismStageId>('bloom');

  const summary = resolvePipelineStatusSummary(flags);
  const sliderValue = summary.cumulativeStep ?? summary.enabledCount;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      onChangeFlags((prev) => {
        const currentSummary = resolvePipelineStatusSummary(prev);
        const nextStep = ((currentSummary.cumulativeStep ?? 0) + 1) % 11;
        if (nextStep === 0) {
          setFocusedStageId(REALISM_PIPELINE_STAGES[0].id);
          return FLAT_BASELINE_FLAGS;
        }
        setFocusedStageId(REALISM_PIPELINE_STAGES[nextStep - 1].id);
        if (nextStep === 10) {
          setIsAutoPlaying(false);
        }
        return buildPipelineFlagsForStep(nextStep);
      });
    }, 1050);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, onChangeFlags]);

  const activeDescriptor =
    REALISM_PIPELINE_STAGES.find((s) => s.id === focusedStageId) ??
    REALISM_PIPELINE_STAGES[Math.max(0, sliderValue - 1)];

  return (
    <section
      data-testid="realism-pipeline-bar"
      aria-label="10-Stage Realism Pipeline"
      className="fixed bottom-[114px] sm:bottom-[116px] left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-16px)] max-w-4xl pointer-events-auto rounded-2xl bg-slate-950/92 border border-slate-700/90 shadow-2xl px-3 py-2.5 space-y-2"
    >
      {/* Top Bar: Title + Status + Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
          <span
            data-testid="realism-pipeline-status"
            className="text-xs font-mono font-bold text-slate-100 truncate"
          >
            {summary.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="realism-autoplay-btn"
            onClick={() => {
              sound.playSwing();
              if (!isAutoPlaying && sliderValue >= 10) {
                onChangeFlags(FLAT_BASELINE_FLAGS);
                setFocusedStageId(REALISM_PIPELINE_STAGES[0].id);
              }
              setIsAutoPlaying((prev) => !prev);
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              isAutoPlaying
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/60 text-cyan-200'
            }`}
          >
            {isAutoPlaying ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Play 1-10</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="realism-reset-btn"
            onClick={() => {
              sound.playSwing();
              setIsAutoPlaying(false);
              onChangeFlags(FLAT_BASELINE_FLAGS);
              setFocusedStageId(REALISM_PIPELINE_STAGES[0].id);
            }}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-mono font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset 0</span>
          </button>

          <button
            type="button"
            data-testid="realism-max-btn"
            onClick={() => {
              sound.playUpgradeFanfare();
              setIsAutoPlaying(false);
              onChangeFlags(ALL_REALISM_STAGES_ON);
              setFocusedStageId('bloom');
            }}
            className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-400/60 text-emerald-200 text-[11px] font-mono font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Max 10</span>
          </button>

          <button
            type="button"
            data-testid="realism-close-btn"
            aria-label="Close Realism Pipeline Bar"
            onClick={() => {
              sound.playSwing();
              setIsAutoPlaying(false);
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Step Scrubber (0..10 Cumulative Stages) */}
      <div className="flex items-center gap-2.5">
        <span className="text-[10px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
          0 Flat
        </span>
        <input
          type="range"
          min={0}
          max={10}
          step={1}
          value={sliderValue}
          data-testid="realism-step-slider"
          aria-label="Cumulative realism stage step"
          onChange={(e) => {
            const step = Number(e.target.value);
            setIsAutoPlaying(false);
            onChangeFlags(buildPipelineFlagsForStep(step));
            if (step > 0) {
              setFocusedStageId(REALISM_PIPELINE_STAGES[step - 1].id);
            }
          }}
          className="flex-1 h-1.5 accent-cyan-400 bg-slate-800 rounded-lg cursor-pointer"
        />
        <span className="text-[10px] font-mono text-cyan-300 font-bold tabular-nums whitespace-nowrap">
          {sliderValue}/10
        </span>
      </div>

      {/* 10 Individual Realism Layer Toggles */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
        {REALISM_PIPELINE_STAGES.map((stage) => {
          const enabled = flags[stage.id];
          return (
            <button
              key={stage.id}
              type="button"
              data-testid={`realism-stage-btn-${stage.id}`}
              aria-pressed={enabled}
              onClick={() => {
                sound.playSwing();
                setIsAutoPlaying(false);
                setFocusedStageId(stage.id);
                onChangeFlags((prev) => ({
                  ...prev,
                  [stage.id]: !prev[stage.id],
                }));
              }}
              title={`${stage.keywordLabel}: ${stage.summary}`}
              className={`min-h-[36px] px-1 py-1 rounded-lg border text-[9.5px] sm:text-[10.5px] font-mono font-bold transition-colors whitespace-nowrap cursor-pointer ${
                enabled
                  ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
                  : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {stage.stepNumber}.{stage.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Focused Stage Technical Summary */}
      <div className="text-[10px] font-mono text-slate-300 truncate">
        <span className="text-cyan-300 font-bold">{activeDescriptor.keywordLabel}:</span>{' '}
        <span className="text-slate-400">{activeDescriptor.summary}</span>
      </div>
    </section>
  );
};
