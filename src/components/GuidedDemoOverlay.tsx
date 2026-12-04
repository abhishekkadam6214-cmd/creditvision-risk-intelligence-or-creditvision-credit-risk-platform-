/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  Compass,
} from 'lucide-react';
import { GuidedDemoStep } from '../types/credit';

interface GuidedDemoOverlayProps {
  isActive: boolean;
  currentStepIndex: number;
  steps: GuidedDemoStep[];
  isAutoPlaying: boolean;
  secondsRemaining: number;
  onToggleAutoPlay: () => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onSelectStep: (index: number) => void;
  onResetDemoData: () => void;
  onExploreManually: () => void;
}

export const GuidedDemoOverlay: React.FC<GuidedDemoOverlayProps> = ({
  isActive,
  currentStepIndex,
  steps,
  isAutoPlaying,
  secondsRemaining,
  onToggleAutoPlay,
  onNextStep,
  onPrevStep,
  onSelectStep,
  onResetDemoData,
  onExploreManually,
}) => {
  if (!isActive) return null;

  const currentStep = steps[currentStepIndex] || steps[0];

  return (
    <div className="fixed bottom-4 left-4 right-4 lg:left-72 lg:right-8 z-40 bg-[#0F172A] text-white border border-slate-700 rounded-xl shadow-2xl p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-[#1D4ED8] text-white font-mono font-bold">
              GUIDED WALKTHROUGH · STEP {currentStep.stepNumber} OF {steps.length}
            </span>
            <span className="font-mono text-teal-400 font-semibold">
              {currentStep.metricHighlight}
            </span>
            {isAutoPlaying && (
              <span className="text-slate-400 font-mono text-[11px]">
                (Next step in {secondsRemaining}s)
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-bold text-white">
            {currentStep.title}
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {currentStep.narration}
          </p>
          <div className="text-[11px] font-mono text-teal-300 pt-0.5">
            Key Takeaway: {currentStep.keyTakeaway}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onPrevStep}
              disabled={currentStepIndex === 0}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={onToggleAutoPlay}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-blue-600 rounded-lg cursor-pointer"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Auto-Play</span>
                </>
              )}
            </button>

            <button
              onClick={onNextStep}
              disabled={currentStepIndex === steps.length - 1}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onResetDemoData}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Data</span>
            </button>
            <button
              onClick={onExploreManually}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-teal-700 hover:bg-teal-600 text-white rounded cursor-pointer"
            >
              <Compass className="w-3 h-3" />
              <span>Explore Manually</span>
            </button>
          </div>
        </div>
      </div>

      {/* Step Progress Bar */}
      <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-9 gap-1.5">
        {steps.map((s, idx) => (
          <button
            key={s.stepNumber}
            onClick={() => onSelectStep(idx)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              idx === currentStepIndex
                ? 'bg-[#1D4ED8]'
                : idx < currentStepIndex
                  ? 'bg-teal-500'
                  : 'bg-slate-700 hover:bg-slate-600'
            }`}
            title={s.title}
          />
        ))}
      </div>
    </div>
  );
};
