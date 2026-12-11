import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sparkles, Video } from 'lucide-react';
import { ItemIllustration, rarityBadgeStyle } from '../game/itemArt';
import type { CatchOutcome } from '../game/types';

export const APP_ICON_PATH = '/src/assets/images/magnet_fisher_icon_1796991499865.jpg';

export const ConsentGateModal: React.FC<{
  nonPersonalized: boolean;
  onToggleNpa: (npa: boolean) => void;
  onAccept: () => void;
}> = ({ nonPersonalized, onToggleNpa, onAccept }) => {
  const [showPrefs, setShowPrefs] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-2 border-[#78350F]/20 p-5 shadow-2xl text-[#1E293B]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-100 flex items-center justify-center text-[#0E7490] shrink-0">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 id="consent-title" className="font-display text-xl font-bold leading-tight">
              Privacy &amp; Ad Preferences
            </h2>
            <p className="text-xs text-slate-500">Child-friendly offline game</p>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed mb-4">
          Magnet Fisher saves your finds and upgrades on this device so you can play offline.
          Optional rewarded videos help double coin sales or save snapped lines.
        </p>

        {showPrefs && (
          <div className="mb-4 rounded-2xl bg-slate-100 p-3 text-xs text-slate-700 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={nonPersonalized}
                onChange={(e) => onToggleNpa(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0E7490]"
              />
              <span>
                <strong>Family-Safe Non-Personalized Ads (Recommended)</strong> — Keeps all optional
                ads non-targeted and COPPA/GDPR-K compliant.
              </span>
            </label>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onAccept}
            className="w-full min-h-[48px] rounded-2xl bg-[#0E7490] hover:bg-[#0C637C] text-white font-display text-base font-bold shadow-sm active:scale-[0.98] transition-transform"
          >
            Agree &amp; Continue
          </button>
          <button
            type="button"
            onClick={() => setShowPrefs((v) => !v)}
            className="w-full min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
          >
            {showPrefs ? 'Hide Preferences' : 'Manage Ad Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const TitleOverlay: React.FC<{
  onStart: () => void;
  onOpenKit: () => void;
}> = ({ onStart, onOpenKit }) => {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-between pt-5 pb-8 px-5 pointer-events-none">
      {/* Top quiet brand lockup over calm sky negative space */}
      <div className="flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border-4 border-[#FFFDF7] shadow-xl mb-2.5 bg-sky-200">
          <img
            src={APP_ICON_PATH}
            alt="Magnet Fisher game icon"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="font-display text-4xl font-bold text-[#083344] tracking-tight drop-shadow-[0_2px_0_rgba(255,255,255,0.9)]">
          Magnet Fisher
        </h1>
        <p className="mt-1 text-xs font-bold text-[#083344]/80">
          Willow Creek Prototype · Offline Ready
        </p>
      </div>

      {/* Bottom one-hand CTA */}
      <div className="pointer-events-auto w-full max-w-xs flex flex-col items-center gap-3 mb-2">
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="w-full min-h-[56px] rounded-2xl bg-[#D97706] hover:bg-[#B45309] text-white font-display text-2xl font-bold shadow-lg border-b-4 border-[#92400E] active:translate-y-0.5 transition-all"
        >
          Play
        </button>

        <button
          type="button"
          onClick={onOpenKit}
          className="min-h-[44px] px-4 rounded-xl bg-[#FFFDF7]/90 text-[#1E293B] text-xs font-bold border border-[#78350F]/20 shadow-sm hover:bg-white transition-colors"
        >
          Phone Setup &amp; Unity / Play Store Kit
        </button>

        <p className="text-xs font-semibold text-white/95 drop-shadow">
          Swipe up to cast · Hold to reel · Keep tension safe
        </p>
      </div>
    </div>
  );
};

export const CatchResultModal: React.FC<{
  outcome: CatchOutcome;
  onSell: () => void;
  onDoubleAd: () => void;
}> = ({ outcome, onSell, onDoubleAd }) => {
  const { item, actualDepthM, isNewDiscovery, mysteryBonusCoins, mysteryBonusItem, mysteryBonusIsNew } =
    outcome;
  const totalCoins = item.baseValue + (mysteryBonusCoins ?? 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catch-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-2 border-[#78350F]/25 p-5 shadow-2xl text-[#1E293B] text-center">
        <div className="text-xs font-semibold text-slate-500">
          <span className={rarityBadgeStyle(item.rarity)}>{item.rarity}</span>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums">{item.weightKg} kg</span>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums">{actualDepthM}m deep</span>
        </div>

        <h2 id="catch-title" className="font-display text-2xl font-bold mt-1">
          {item.name}
        </h2>

        {isNewDiscovery && (
          <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-700">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Book Entry</span>
          </div>
        )}

        <div className="my-3 flex items-center justify-center">
          <div className="w-24 h-24 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center">
            <ItemIllustration itemId={item.id} className="w-20 h-20" />
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed mb-3">{item.description}</p>

        {/* Mystery Crate Bonus Roll */}
        {item.isMysteryCrate && mysteryBonusItem && (
          <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 p-3 text-left flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
              <ItemIllustration itemId={mysteryBonusItem.id} className="w-10 h-10" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-amber-800">
                Crate Bonus · +{mysteryBonusCoins} Coins
              </div>
              <div className="text-sm font-bold text-slate-900 truncate">
                {mysteryBonusItem.name}
              </div>
              <div className="text-[11px] text-slate-600">
                {mysteryBonusIsNew ? 'Unlocked in Collection Book!' : 'Added to catch count'}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onSell}
            className="w-full min-h-[48px] rounded-2xl bg-[#0E7490] hover:bg-[#0C637C] text-white font-display text-lg font-bold shadow-sm active:scale-[0.98] transition-transform tabular-nums"
          >
            Sell for +{totalCoins} Coins
          </button>

          <button
            type="button"
            onClick={onDoubleAd}
            className="w-full min-h-[46px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform tabular-nums"
          >
            <Video className="w-4 h-4" aria-hidden="true" />
            <span>Watch Ad · 2× (+{totalCoins * 2})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const LineSnappedModal: React.FC<{
  itemName: string;
  canRetryAd: boolean;
  onRetryAd: () => void;
  onDismiss: () => void;
}> = ({ itemName, canRetryAd, onRetryAd, onDismiss }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="snap-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-2 border-rose-200 p-5 shadow-2xl text-[#1E293B] text-center">
        <div className="text-xs font-bold text-rose-600">Tension Hit 100%</div>
        <h2 id="snap-title" className="font-display text-2xl font-bold mt-1">
          Line Snapped!
        </h2>
        <p className="text-sm text-slate-600 mt-2 mb-4">
          The pull on <strong>{itemName}</strong> was too strong. Release your thumb when the gauge
          hits coral!
        </p>

        <div className="flex flex-col gap-2">
          {canRetryAd && (
            <button
              type="button"
              onClick={onRetryAd}
              className="w-full min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
            >
              <Video className="w-4 h-4" aria-hidden="true" />
              <span>Save Catch (Rewarded Ad)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[46px] rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
          >
            Back to Dock
          </button>
        </div>
      </div>
    </div>
  );
};

export const SimulatedAdModal: React.FC<{
  kind: 'rewarded' | 'interstitial';
  purposeLabel: string;
  nonPersonalized: boolean;
  onComplete: () => void;
}> = ({ kind, purposeLabel, nonPersonalized, onComplete }) => {
  const [secondsLeft, setSecondsLeft] = useState(2);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-sim-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-5 text-white text-center shadow-2xl">
        <div className="text-xs font-semibold text-sky-300 mb-1">
          AdMob {kind === 'rewarded' ? 'Rewarded' : 'Interstitial'} Preview ·{' '}
          {nonPersonalized ? 'Child-Safe NPA' : 'Standard UMP'}
        </div>
        <h2 id="ad-sim-title" className="font-display text-xl font-bold mb-2">
          {purposeLabel}
        </h2>
        <p className="text-xs text-slate-300 mb-5">
          In the compiled Android build, Google Mobile Ads SDK plays a verified test or live ad unit
          here.
        </p>

        <button
          type="button"
          disabled={secondsLeft > 0}
          onClick={onComplete}
          className={`w-full min-h-[48px] rounded-2xl font-bold text-sm transition-colors tabular-nums ${
            secondsLeft > 0
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          {secondsLeft > 0 ? `Reward ready in ${secondsLeft}s...` : 'Claim & Continue'}
        </button>
      </div>
    </div>
  );
};
