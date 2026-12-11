import React from 'react';
import { BookOpen, Calendar, Coins, Settings, Volume2, VolumeX, Wrench } from 'lucide-react';
import { getActiveDailyMission } from '../game/rules';
import type { GamePhase, PlayerSaveState, TutorialStep } from '../game/types';

interface Props {
  phase: GamePhase;
  save: PlayerSaveState;
  tutorialStep: TutorialStep;
  canClaimDaily: boolean;
  canClaimMission: boolean;
  onToggleMute: () => void;
  onOpenSheet: (sheet: 'upgrades' | 'book' | 'daily' | 'kit') => void;
  tensionTrackRef: React.RefObject<HTMLDivElement | null>;
  tensionFillRef: React.RefObject<HTMLDivElement | null>;
  tensionLabelRef: React.RefObject<HTMLSpanElement | null>;
  depthLabelRef: React.RefObject<HTMLSpanElement | null>;
}

export const HudOverlay: React.FC<Props> = ({
  phase,
  save,
  tutorialStep,
  canClaimDaily,
  canClaimMission,
  onToggleMute,
  onOpenSheet,
  tensionTrackRef,
  tensionFillRef,
  tensionLabelRef,
  depthLabelRef,
}) => {
  const mission = getActiveDailyMission(save);
  const showPlayHud = phase !== 'TITLE';
  const showBottomDock = phase === 'CAST_READY';

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Compact HUD Bar */}
      {showPlayHud && (
        <div className="flex items-start justify-between gap-2">
          {/* Coins & River Readout */}
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#78350F]/20 px-3 py-1.5 shadow-sm">
            <Coins className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#78350F]/70">
                Coins
              </div>
              <div
                data-testid="coins-balance"
                className="font-display text-lg font-bold text-[#1E293B] tabular-nums"
              >
                {save.coins}
              </div>
            </div>
          </div>

          {/* Compact Daily Mission Progress */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSheet('daily');
            }}
            className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#78350F]/20 px-3 py-1.5 shadow-sm min-h-[44px] active:scale-95 transition-transform"
            aria-label="Open daily mission and rewards"
          >
            <div className="text-left leading-tight">
              <div className="text-[10px] font-semibold text-[#0E7490] truncate max-w-[130px]">
                {mission.title}
              </div>
              <div className="text-xs font-bold text-[#1E293B] tabular-nums">
                {save.dailyMissionClaimed
                  ? 'Claimed'
                  : `${save.dailyMissionProgress}/${mission.target}`}
              </div>
            </div>
          </button>

          {/* Right Utility Buttons */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.soundMuted ? 'Unmute sound' : 'Mute sound'}
              className="w-11 h-11 rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#78350F]/20 flex items-center justify-center text-[#334155] shadow-sm active:scale-95 transition-transform"
            >
              {save.soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSheet('kit');
              }}
              aria-label="Open settings, analytics, and Unity Play Store kit"
              className="w-11 h-11 rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#78350F]/20 flex items-center justify-center text-[#334155] shadow-sm active:scale-95 transition-transform"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Middle Playfield: Tension Gauge (Right Edge) & Near-Textless 20s Tutorial Cues */}
      <div className="relative flex-1 flex items-center justify-center">
        {/* Visual-first 20s Tutorial Overlay */}
        {!save.tutorialDone && phase !== 'TITLE' && tutorialStep !== 'DONE' && (
          <div
            data-testid="tutorial-overlay"
            className="pointer-events-none flex flex-col items-center justify-center gap-2 mt-16"
          >
            {phase === 'CAST_READY' && tutorialStep === 'CAST' && (
              <div className="flex flex-col items-center">
                <div className="animate-thumb-swipe w-12 h-12 rounded-full bg-white/95 border-2 border-[#0E7490] shadow-md flex items-center justify-center text-xl font-bold text-[#0E7490]">
                  ↑
                </div>
                <span className="mt-2 px-3 py-1 rounded-full bg-[#083344]/85 text-white font-display text-base font-bold tracking-wide">
                  CAST
                </span>
              </div>
            )}
            {phase === 'REELING' && tutorialStep === 'HOLD' && (
              <div className="flex flex-col items-center">
                <div className="animate-thumb-hold w-14 h-14 rounded-full bg-amber-300/95 border-4 border-white shadow-md flex items-center justify-center font-display text-sm font-bold text-amber-950">
                  ●
                </div>
                <span className="mt-2 px-3 py-1 rounded-full bg-[#083344]/85 text-white font-display text-base font-bold tracking-wide">
                  HOLD
                </span>
              </div>
            )}
            {phase === 'REELING' && tutorialStep === 'EASE' && (
              <div className="flex flex-col items-center">
                <div className="animate-thumb-ease w-14 h-14 rounded-full bg-rose-500/95 border-4 border-white shadow-md flex items-center justify-center font-display text-base font-bold text-white">
                  ↗
                </div>
                <span className="mt-2 px-3 py-1 rounded-full bg-rose-700/90 text-white font-display text-base font-bold tracking-wide">
                  EASE
                </span>
              </div>
            )}
          </div>
        )}

        {/* Quiet Ready Prompt after tutorial */}
        {save.tutorialDone && phase === 'CAST_READY' && (
          <div className="pointer-events-none mt-28 text-center">
            <span className="px-3.5 py-1.5 rounded-full bg-[#083344]/70 text-white/95 text-xs font-semibold tracking-wide">
              Swipe up to cast
            </span>
          </div>
        )}

        {/* Right-edge Vertical Tension Gauge (Zero React re-renders: driven by refs) */}
        <div
          ref={tensionTrackRef}
          style={{ opacity: phase === 'REELING' ? 1 : 0 }}
          className="pointer-events-none absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 transition-opacity duration-150"
        >
          <span
            ref={tensionLabelRef}
            className="font-display text-xs font-bold tracking-wide px-2 py-0.5 rounded bg-[#083344]/85 text-emerald-100"
          >
            SAFE
          </span>
          <div className="relative w-6 h-44 rounded-full bg-[#083344]/85 border-2 border-white/80 overflow-hidden flex flex-col justify-end p-0.5">
            {/* Danger Zone Marker (Top 25%) */}
            <div className="absolute top-0 left-0 right-0 h-[25%] border-b-2 border-dashed border-rose-300/80 pointer-events-none" />
            {/* Safe Zone Lower Bound (Bottom 20%) */}
            <div className="absolute bottom-0 left-0 right-0 h-[20%] border-t border-white/30 pointer-events-none" />
            <div
              ref={tensionFillRef}
              style={{ height: '25%', backgroundColor: '#10B981' }}
              className="w-full rounded-full transition-colors duration-75"
            />
          </div>
          <span
            ref={depthLabelRef}
            className="font-mono-num text-xs font-semibold px-2 py-0.5 rounded bg-[#083344]/85 text-white"
          >
            0.0m
          </span>
        </div>
      </div>

      {/* Bottom One-Hand Thumb Dock */}
      {showBottomDock && (
        <div className="pointer-events-auto grid grid-cols-3 gap-2 pb-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSheet('upgrades');
            }}
            className="min-h-[52px] rounded-2xl bg-[#FFFDF7] border-2 border-[#78350F]/25 px-2 py-2 flex flex-col items-center justify-center gap-0.5 shadow-md active:scale-95 transition-transform"
          >
            <Wrench className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1E293B] whitespace-nowrap">Upgrades</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSheet('book');
            }}
            className="min-h-[52px] rounded-2xl bg-[#FFFDF7] border-2 border-[#78350F]/25 px-2 py-2 flex flex-col items-center justify-center gap-0.5 shadow-md active:scale-95 transition-transform"
          >
            <BookOpen className="w-5 h-5 text-[#0E7490]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1E293B] whitespace-nowrap tabular-nums">
              Book {save.discoveredIds.length}/10
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSheet('daily');
            }}
            className="relative min-h-[52px] rounded-2xl bg-[#FFFDF7] border-2 border-[#78350F]/25 px-2 py-2 flex flex-col items-center justify-center gap-0.5 shadow-md active:scale-95 transition-transform"
          >
            <Calendar className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <span className="text-xs font-bold text-[#1E293B] whitespace-nowrap">
              {canClaimDaily || canClaimMission ? 'Daily · Ready' : 'Daily'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
