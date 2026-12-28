/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Terminal, Copy, Check } from 'lucide-react';
import { CPP_ENGINE_SPEC, CPP_CODE_MODULES, CppCodeModule } from '../../game/cppEngine';
import { sound } from '../../game/audio';

export const CppCodeModulesTab: React.FC = () => {
  const [selectedModuleId, setSelectedModuleId] = useState<CppCodeModule['id']>('core_ecs_aoi');
  const [copied, setCopied] = useState(false);

  const activeModule =
    CPP_CODE_MODULES.find((m) => m.id === selectedModuleId) || CPP_CODE_MODULES[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeModule.code);
    setCopied(true);
    sound.playSwing();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5" role="tabpanel" aria-label="C++20 Code Modules">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {CPP_CODE_MODULES.map((mod) => {
            const isSelected = mod.id === selectedModuleId;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  sound.playButton();
                  setSelectedModuleId(mod.id);
                }}
                className={`px-3 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="text-xs font-bold font-mono">{mod.title}</div>
                <div className="text-[10px] text-slate-400">{mod.filename}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-cyan-400" /> {activeModule.filename} —{' '}
            <span className="text-slate-400">{activeModule.subtitle}</span>
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-xs font-mono text-emerald-300 flex items-center gap-1.5 border border-emerald-500/40 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied C++20 Header' : 'Copy C++20 Code'}
          </button>
        </div>
        <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300/95 overflow-x-auto max-h-[380px] leading-relaxed">
          <code>{activeModule.code}</code>
        </pre>
      </div>

      <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/80 space-y-2">
        <h3 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
          C++20 Android Open-World Architecture &amp; Cultivation Systems Implemented
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
          {CPP_ENGINE_SPEC.features.map((feat, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold shrink-0">✓</span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
