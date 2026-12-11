import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Lock,
  Smartphone,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ItemIllustration, rarityBadgeStyle } from '../game/itemArt';
import {
  BALANCE,
  canClaimDailyReward,
  getActiveDailyMission,
  getMagnetMaxWeightKg,
  getReelSpeedMps,
  getRopeMaxDepthM,
  getUpgradeCost,
} from '../game/rules';
import type { PlayerSaveState, UpgradeTrackId } from '../game/types';
import {
  ANDROID_BUILD_STEPS,
  BALANCE_JSON_TEXT,
  GOOGLE_PLAY_LISTING,
  PRIVACY_POLICY_TEXT,
  UNITY_SCRIPTS,
  createUnityProjectZipBlob,
} from '../unity/unityKitData';
import { APP_ICON_PATH } from './Modals';

type SheetKind = 'upgrades' | 'book' | 'daily' | 'kit';

interface Props {
  activeSheet: SheetKind | null;
  save: PlayerSaveState;
  todayYmd: string;
  sessionSeconds: number;
  onClose: () => void;
  onBuyUpgrade: (track: UpgradeTrackId) => void;
  onClaimDailyReward: () => void;
  onClaimDailyMission: () => void;
  onToggleNpa: (npa: boolean) => void;
  onResetSave: () => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const Drawers: React.FC<Props> = ({
  activeSheet,
  save,
  todayYmd,
  sessionSeconds,
  onClose,
  onBuyUpgrade,
  onClaimDailyReward,
  onClaimDailyMission,
  onToggleNpa,
  onResetSave,
}) => {
  const [kitTab, setKitTab] = useState<'analytics' | 'phone' | 'unity' | 'play'>('analytics');
  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingZip, setExportingZip] = useState(false);

  if (!activeSheet) return null;

  const handleDownloadUnityZip = async () => {
    setExportingZip(true);
    try {
      const blob = await createUnityProjectZipBlob(APP_ICON_PATH);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'MagnetFisherUnityProject.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExportingZip(false);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Fallback ignored
    }
  };

  const mission = getActiveDailyMission(save);
  const dailyAvailable = canClaimDailyReward(save, todayYmd);
  const missionReady = !save.dailyMissionClaimed && save.dailyMissionProgress >= mission.target;
  const totalGraceRemaining = Math.max(
    0,
    Math.ceil(BALANCE.adPolicy.interstitialGracePeriodSec - (save.analytics.totalPlaySeconds + sessionSeconds))
  );

  const trackMeta: { id: UpgradeTrackId; statText: (lv: number) => string }[] = [
    { id: 'magnet', statText: (lv) => `${getMagnetMaxWeightKg(lv)} kg max` },
    { id: 'rope', statText: (lv) => `${getRopeMaxDepthM(lv)} m depth` },
    { id: 'reel', statText: (lv) => `${getReelSpeedMps(lv)} m/s speed` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/60"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[86dvh] rounded-t-3xl sm:rounded-3xl bg-[#FFFDF7] border-t-2 sm:border-2 border-[#78350F]/25 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-[#FEF9EE]">
          <h2 className="font-display text-xl font-bold text-[#1E293B]">
            {activeSheet === 'upgrades' && 'Gear Upgrades & Rivers'}
            {activeSheet === 'book' && `Collection Book (${save.discoveredIds.length}/10)`}
            {activeSheet === 'daily' && 'Daily Reward & Mission'}
            {activeSheet === 'kit' && 'Settings, Analytics & Release Kit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* UPGRADES & RIVERS */}
          {activeSheet === 'upgrades' && (
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 px-1">
                <span>Available Coins</span>
                <span className="font-display text-base font-bold text-amber-700 tabular-nums">
                  {save.coins} Coins
                </span>
              </div>

              <div className="space-y-2.5">
                {trackMeta.map(({ id, statText }) => {
                  const cfg = BALANCE.upgrades[id];
                  const lv = save.upgradeLevels[id];
                  const isMax = lv >= cfg.maxLevel;
                  const cost = getUpgradeCost(id, lv);
                  const canAfford = !isMax && save.coins >= cost;

                  return (
                    <div
                      key={id}
                      className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                          <span className="font-display text-base font-bold text-slate-900 truncate">
                            {cfg.name}
                          </span>
                          <span className="text-xs font-bold text-[#0E7490] tabular-nums">
                            Lv.{lv}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{cfg.description}</p>
                        <div className="text-xs font-semibold text-slate-700 mt-1 tabular-nums">
                          {statText(lv)}
                          {!isMax && ` → ${statText(lv + 1)}`}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(id)}
                        className={`shrink-0 min-h-[44px] min-w-[96px] px-3 rounded-xl font-bold text-xs tabular-nums transition-colors ${
                          isMax
                            ? 'bg-emerald-100 text-emerald-800 cursor-default'
                            : canAfford
                            ? 'bg-[#0E7490] hover:bg-[#0C637C] text-white'
                            : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'Maxed' : `${cost} Coins`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-900 mb-2">
                  Rivers (Prototype: 1 Active · Full Release: 3)
                </h3>
                <div className="space-y-2">
                  {BALANCE.rivers.map((river) => {
                    const active = river.id === save.currentRiverId;
                    return (
                      <div
                        key={river.id}
                        className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                          active ? 'bg-sky-50 border-sky-300' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-slate-900">
                            {river.name}
                          </div>
                          <div className="text-xs text-slate-600">
                            {river.subtitle} · {river.maxDepthMeters}m max
                          </div>
                        </div>
                        {river.unlockedInPrototype ? (
                          <span className="text-xs font-bold text-[#0E7490]">Active</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{river.unlockCost} Coins</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* COLLECTION BOOK */}
          {activeSheet === 'book' && (
            <div className="grid grid-cols-2 gap-2.5">
              {BALANCE.items.map((item) => {
                const found = save.discoveredIds.includes(item.id);
                const count = save.catchCounts[item.id] ?? 0;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3 flex flex-col items-center text-center ${
                      found ? 'bg-white border-slate-200' : 'bg-slate-100/80 border-slate-200'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-xl bg-sky-50 flex items-center justify-center mb-2">
                      <ItemIllustration itemId={item.id} className="w-14 h-14" silhouette={!found} />
                    </div>
                    <div className="font-display text-sm font-bold text-slate-900 leading-tight">
                      {found ? item.name : '???'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      <span className={rarityBadgeStyle(item.rarity)}>{item.rarity}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{found ? `${item.weightKg}kg` : `${item.minDepthM}-${item.maxDepthM}m`}</span>
                    </div>
                    {found && (
                      <div className="text-[11px] font-semibold text-[#0E7490] mt-1 tabular-nums">
                        Caught {count}× · {item.baseValue}c
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* DAILY REWARD & MISSION */}
          {activeSheet === 'daily' && (
            <>
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <div className="text-xs font-semibold text-[#0E7490]">Daily Mission</div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {mission.title}
                    </h3>
                  </div>
                  <div className="font-display text-base font-bold text-amber-700 tabular-nums">
                    +{mission.rewardCoins}c
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden mb-3">
                  <div
                    className="h-full bg-[#0E7490] transition-all"
                    style={{
                      width: `${Math.min(100, (save.dailyMissionProgress / mission.target) * 100)}%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    Progress: {save.dailyMissionProgress} / {mission.target}
                  </span>
                  <button
                    type="button"
                    disabled={!missionReady}
                    onClick={onClaimDailyMission}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-bold ${
                      save.dailyMissionClaimed
                        ? 'bg-emerald-100 text-emerald-800'
                        : missionReady
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {save.dailyMissionClaimed
                      ? 'Claimed'
                      : missionReady
                      ? 'Claim Reward'
                      : 'In Progress'}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-700">7-Day Calendar</div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Daily Check-In Streak
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-600 tabular-nums">
                    Streak: {save.dailyStreak}d
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-3">
                  {BALANCE.dailyRewards.map((step) => {
                    const currentTargetDay = (save.dailyStreak % 7) + 1;
                    const claimed = step.day <= (save.dailyStreak % 7);
                    const isNext = dailyAvailable && step.day === currentTargetDay;

                    return (
                      <div
                        key={step.day}
                        className={`rounded-xl border p-2 text-center ${
                          isNext
                            ? 'bg-amber-50 border-amber-400'
                            : claimed
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="text-[10px] font-bold text-slate-500">{step.label}</div>
                        <div className="font-display text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                          {step.coins}c
                        </div>
                        {step.crateBonus && (
                          <div className="text-[10px] font-bold text-rose-600 flex items-center justify-center gap-0.5">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            <span>Crate</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!dailyAvailable}
                  onClick={onClaimDailyReward}
                  className={`w-full min-h-[48px] rounded-2xl font-display text-base font-bold ${
                    dailyAvailable
                      ? 'bg-[#D97706] hover:bg-[#B45309] text-white'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {dailyAvailable ? 'Claim Today’s Reward' : 'Come Back Tomorrow'}
                </button>
              </div>
            </>
          )}

          {/* SETTINGS, ANALYTICS & UNITY / PLAY STORE KIT */}
          {activeSheet === 'kit' && (
            <>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70">
                {(
                  [
                    ['analytics', 'Stats'],
                    ['phone', 'Phone'],
                    ['unity', 'Unity C#'],
                    ['play', 'Play AAB'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setKitTab(id)}
                    className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                      kitTab === id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {kitTab === 'analytics' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-white border border-slate-200 p-3">
                      <div className="text-[11px] text-slate-500">Session / Total Play</div>
                      <div className="font-display text-lg font-bold text-slate-900 tabular-nums">
                        {sessionSeconds}s / {save.analytics.totalPlaySeconds + sessionSeconds}s
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-3">
                      <div className="text-[11px] text-slate-500">Catches / Upgrades</div>
                      <div className="font-display text-lg font-bold text-slate-900 tabular-nums">
                        {save.analytics.catchesTotal} / {save.analytics.upgradesBought}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-3">
                      <div className="text-[11px] text-slate-500">Ads (Rewarded / Interst.)</div>
                      <div className="font-display text-lg font-bold text-slate-900 tabular-nums">
                        {save.analytics.adsRewardedWatched} / {save.analytics.adsInterstitialWatched}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-3">
                      <div className="text-[11px] text-slate-500">Day 1 / Day 7 Return</div>
                      <div className="font-display text-lg font-bold text-slate-900">
                        {save.analytics.day1Return ? 'Yes' : 'No'} ·{' '}
                        {save.analytics.day7Return ? 'Yes' : 'No'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-950">
                    <strong>AdMob 5-Minute Grace Timer:</strong>{' '}
                    {totalGraceRemaining > 0
                      ? `Interstitials locked for ${totalGraceRemaining}s more.`
                      : 'Grace period complete (interstitials eligible every 3 catches with 120s cooldown).'}
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-3">
                    <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <span>Family-Safe Non-Personalized Ads (UMP)</span>
                      <input
                        type="checkbox"
                        checked={save.nonPersonalizedAds}
                        onChange={(e) => onToggleNpa(e.target.checked)}
                        className="w-4 h-4 accent-[#0E7490]"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={onResetSave}
                      className="w-full min-h-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200"
                    >
                      Reset Local Progress
                    </button>
                  </div>
                </div>
              )}

              {kitTab === 'phone' && (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <Smartphone className="w-5 h-5 text-[#0E7490]" aria-hidden="true" />
                    <span>Test This Prototype on Your Phone Now</span>
                  </div>
                  <ol className="list-decimal pl-4 space-y-2">
                    <li>
                      Open the <strong>Shared App URL</strong> on your Android phone in Chrome.
                    </li>
                    <li>
                      Tap Chrome’s <strong>⋮ Menu → Add to Home screen</strong> so it runs
                      full-screen in portrait with offline save support.
                    </li>
                    <li>
                      Test one-handed play: <strong>swipe up</strong> on Willow Creek to cast,{' '}
                      <strong>hold</strong> anywhere to reel, and <strong>lift your thumb</strong>{' '}
                      when the Tension Gauge hits coral.
                    </li>
                    <li>
                      When ready to build the native <code>.aab</code> for Google Play, grab the C#
                      scripts, <code>balance.json</code>, App Icon, and build checklist from the
                      next two tabs.
                    </li>
                  </ol>
                  <button
                    type="button"
                    onClick={() => copyText('app-url', window.location.href)}
                    className="w-full min-h-[44px] rounded-xl bg-[#0E7490] hover:bg-[#0C637C] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    {copiedId === 'app-url' ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{copiedId === 'app-url' ? 'Prototype Link Copied!' : 'Copy Prototype Link for Phone'}</span>
                  </button>
                </div>
              )}

              {kitTab === 'unity' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5 space-y-2">
                    <div className="font-display text-sm font-bold text-slate-900">
                      Turnkey Unity 2D Project (Open in Unity Hub &amp; Press Play)
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      Includes <code>ProjectSettings</code> (Portrait Android IL2CPP),{' '}
                      <code>Packages/manifest.json</code>, <code>Main.unity</code>,{' '}
                      <code>balance.json</code>, App Icon, and all {UNITY_SCRIPTS.length} C#
                      scripts with zero manual Inspector wiring.
                    </p>
                    <button
                      type="button"
                      disabled={exportingZip}
                      onClick={handleDownloadUnityZip}
                      className="w-full min-h-[44px] rounded-xl bg-[#0E7490] hover:bg-[#0C637C] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {exportingZip
                          ? 'Packaging Unity Project...'
                          : 'Download Unity Project (.zip)'}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {UNITY_SCRIPTS.map((script, idx) => (
                      <button
                        key={script.filename}
                        type="button"
                        onClick={() => setSelectedScriptIdx(idx)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                          selectedScriptIdx === idx
                            ? 'bg-[#0E7490] text-white border-[#0E7490]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {script.filename}
                      </button>
                    ))}
                  </div>

                  {(() => {
                    const active = UNITY_SCRIPTS[selectedScriptIdx];
                    return (
                      <div className="rounded-2xl bg-slate-900 text-slate-100 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-sky-300 truncate">
                            {active.folder}/{active.filename}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => copyText(active.filename, active.code)}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold flex items-center gap-1"
                            >
                              {copiedId === active.filename ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedId === active.filename ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadTextFile(active.filename, active.code)}
                              className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-[11px] font-semibold flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300">{active.summary}</p>
                        <pre className="max-h-52 overflow-auto text-[11px] leading-relaxed font-mono-num bg-slate-950 p-2.5 rounded-xl">
                          <code>{active.code}</code>
                        </pre>
                      </div>
                    );
                  })()}

                  <div className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2">
                    <div className="text-xs text-slate-700">
                      <strong>balance.json</strong> (Rivers, 10 Prototype Items, Upgrades, Missions)
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadTextFile('balance.json', BALANCE_JSON_TEXT)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#0E7490] text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download JSON</span>
                    </button>
                  </div>
                </div>
              )}

              {kitTab === 'play' && (
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center gap-3">
                    <img
                      src={APP_ICON_PATH}
                      alt="Magnet Fisher Play Store App Icon"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl border border-slate-200 object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-bold text-slate-900">
                        Original App Icon (1:1)
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Export at 512×512 PNG for Play Console store listing and Unity adaptive icon.
                      </p>
                      <a
                        href={APP_ICON_PATH}
                        download="magnet_fisher_icon.jpg"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#0E7490] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Icon</span>
                      </a>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-900">
                        Google Play Store Description
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'store',
                            `${GOOGLE_PLAY_LISTING.title}\n\n${GOOGLE_PLAY_LISTING.shortDescription}\n\n${GOOGLE_PLAY_LISTING.fullDescription}`
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                      >
                        {copiedId === 'store' ? 'Copied' : 'Copy Text'}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Title:</strong> {GOOGLE_PLAY_LISTING.title}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Short:</strong> {GOOGLE_PLAY_LISTING.shortDescription}
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-h-36 overflow-auto">
                      {GOOGLE_PLAY_LISTING.fullDescription}
                    </pre>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-900">
                        Child-Friendly Privacy Policy
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('privacy', PRIVACY_POLICY_TEXT)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                      >
                        {copiedId === 'privacy' ? 'Copied' : 'Copy Policy'}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-h-36 overflow-auto">
                      {PRIVACY_POLICY_TEXT}
                    </pre>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
                    <div className="font-display text-sm font-bold text-slate-900">
                      Signed Android App Bundle (.aab) Build Steps
                    </div>
                    <div className="space-y-2">
                      {ANDROID_BUILD_STEPS.map((item) => (
                        <div key={item.step} className="text-[11px] leading-relaxed">
                          <strong className="text-slate-900">{item.step}:</strong> {item.detail}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
