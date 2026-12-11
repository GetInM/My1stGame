import { useCallback, useEffect, useRef, useState } from 'react';
import { Drawers } from './components/Drawers';
import { HudOverlay } from './components/HudOverlay';
import {
  CatchResultModal,
  ConsentGateModal,
  LineSnappedModal,
  SimulatedAdModal,
  TitleOverlay,
} from './components/Modals';
import { RiverCanvas } from './components/RiverCanvas';
import { soundEngine } from './game/audio';
import {
  BALANCE,
  applyCatchToMissionProgress,
  canClaimDailyReward,
  canShowInterstitial,
  getActiveDailyMission,
  getUpgradeCost,
  rollMysteryCrateBonus,
  toLocalYmd,
} from './game/rules';
import { loadSaveState, resetSaveState, saveGameState } from './game/storage';
import type {
  CatchOutcome,
  CollectibleItem,
  GamePhase,
  PlayerSaveState,
  TutorialStep,
  UpgradeTrackId,
} from './game/types';

type PendingAd =
  | { kind: 'rewarded'; purpose: 'double_sale'; label: string }
  | { kind: 'rewarded'; purpose: 'retry_snap'; label: string }
  | { kind: 'interstitial'; purpose: 'natural_break'; label: string };

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [save, setSave] = useState<PlayerSaveState>(() => {
    const loaded = loadSaveState();
    if (isAutostart && !loaded.consentDecided) {
      return { ...loaded, consentDecided: true };
    }
    return loaded;
  });

  const [phase, setPhase] = useState<GamePhase>(isAutostart ? 'CAST_READY' : 'TITLE');
  const [tutorialStep, setTutorialStep] = useState<TutorialStep>(() =>
    save.tutorialDone ? 'DONE' : 'CAST'
  );
  const [activeSheet, setActiveSheet] = useState<'upgrades' | 'book' | 'daily' | 'kit' | null>(
    null
  );
  const [catchOutcome, setCatchOutcome] = useState<CatchOutcome | null>(null);
  const [snappedInfo, setSnappedInfo] = useState<{ item: CollectibleItem; depthM: number } | null>(
    null
  );
  const [retryUsedThisCast, setRetryUsedThisCast] = useState(false);
  const [retrySignal, setRetrySignal] = useState(0);
  const [pendingAd, setPendingAd] = useState<PendingAd | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const tensionTrackRef = useRef<HTMLDivElement | null>(null);
  const tensionFillRef = useRef<HTMLDivElement | null>(null);
  const tensionLabelRef = useRef<HTMLSpanElement | null>(null);
  const depthLabelRef = useRef<HTMLSpanElement | null>(null);

  const todayYmd = toLocalYmd();

  // Keep body data-state synced for accessibility & verification
  useEffect(() => {
    document.body.dataset.state = phase === 'TITLE' ? 'title' : 'playing';
  }, [phase]);

  // Sync mute state
  useEffect(() => {
    soundEngine.setMuted(save.soundMuted);
  }, [save.soundMuted]);

  // Persist save changes
  useEffect(() => {
    saveGameState(save);
  }, [save]);

  // Session length counter & 20s tutorial auto-finish safety
  useEffect(() => {
    if (phase === 'TITLE') return;
    const timer = window.setInterval(() => {
      setSessionSeconds((s) => {
        const next = s + 1;
        if (!save.tutorialDone && next >= 20) {
          setSave((prev) => ({ ...prev, tutorialDone: true }));
          setTutorialStep('DONE');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, save.tutorialDone]);

  const sessionSecondsRef = useRef(0);
  sessionSecondsRef.current = sessionSeconds;

  // Save session analytics on page hide/unload
  useEffect(() => {
    const flushSession = () => {
      const elapsed = sessionSecondsRef.current;
      if (elapsed <= 0) return;
      setSave((prev) => {
        const updated: PlayerSaveState = {
          ...prev,
          analytics: {
            ...prev.analytics,
            totalPlaySeconds: prev.analytics.totalPlaySeconds + elapsed,
            lastSessionLengthSec: elapsed,
          },
        };
        saveGameState(updated);
        return updated;
      });
    };
    window.addEventListener('beforeunload', flushSession);
    return () => window.removeEventListener('beforeunload', flushSession);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2200);
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    setPhase('CAST_READY');
  }, []);

  // Enter / Space starts game from Title screen
  useEffect(() => {
    if (phase !== 'TITLE' || !save.consentDecided) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStartGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, save.consentDecided, handleStartGame]);

  const handleTutorialStepChange = useCallback((step: TutorialStep) => {
    setTutorialStep(step);
    if (step === 'DONE') {
      setSave((prev) => (prev.tutorialDone ? prev : { ...prev, tutorialDone: true }));
    }
  }, []);

  const handleCatchLanded = useCallback(
    (item: CollectibleItem, depthM: number) => {
      setRetryUsedThisCast(false);
      setSnappedInfo(null);
      const isNew = !save.discoveredIds.includes(item.id);
      if (item.isMysteryCrate) {
        const bonus = rollMysteryCrateBonus(save.currentRiverId, save.discoveredIds);
        const bonusIsNew = !save.discoveredIds.includes(bonus.bonusItem.id) && bonus.bonusItem.id !== item.id;
        setCatchOutcome({
          item,
          actualDepthM: depthM,
          isNewDiscovery: isNew,
          mysteryBonusCoins: bonus.bonusCoins,
          mysteryBonusItem: bonus.bonusItem,
          mysteryBonusIsNew: bonusIsNew,
          doubledByAd: false,
          retryUsed: false,
        });
      } else {
        setCatchOutcome({
          item,
          actualDepthM: depthM,
          isNewDiscovery: isNew,
          doubledByAd: false,
          retryUsed: false,
        });
      }
      setPhase('CATCH_MODAL');
    },
    [save.currentRiverId, save.discoveredIds]
  );

  const handleLineSnapped = useCallback((item: CollectibleItem, depthM: number) => {
    setSnappedInfo({ item, depthM });
    setPhase('LINE_SNAPPED');
  }, []);

  const finalizeSale = useCallback(
    (multiplier: number) => {
      if (!catchOutcome) return;
      const { item, mysteryBonusCoins, mysteryBonusItem } = catchOutcome;
      const earned = (item.baseValue + (mysteryBonusCoins ?? 0)) * multiplier;
      soundEngine.playCoin();

      const totalNowSec = save.analytics.totalPlaySeconds + sessionSeconds;
      const discovered = new Set(save.discoveredIds);
      discovered.add(item.id);
      if (mysteryBonusItem) discovered.add(mysteryBonusItem.id);

      const counts = { ...save.catchCounts };
      counts[item.id] = (counts[item.id] ?? 0) + 1;
      if (mysteryBonusItem) {
        counts[mysteryBonusItem.id] = (counts[mysteryBonusItem.id] ?? 0) + 1;
      }

      const nextMissionProgress = applyCatchToMissionProgress(save, item, earned);
      const nextSave: PlayerSaveState = {
        ...save,
        coins: save.coins + earned,
        tutorialDone: true,
        discoveredIds: Array.from(discovered),
        catchCounts: counts,
        dailyMissionProgress: nextMissionProgress,
        catchesSinceInterstitial: save.catchesSinceInterstitial + 1,
        analytics: {
          ...save.analytics,
          catchesTotal: save.analytics.catchesTotal + 1,
          adsRewardedWatched:
            save.analytics.adsRewardedWatched + (multiplier > 1 ? 1 : 0),
        },
      };

      const shouldShowInterstitial = canShowInterstitial(nextSave, totalNowSec);
      setSave(nextSave);
      setTutorialStep('DONE');
      setCatchOutcome(null);
      setRetryUsedThisCast(false);

      if (shouldShowInterstitial) {
        setPendingAd({
          kind: 'interstitial',
          purpose: 'natural_break',
          label: 'Quick Intermission Break',
        });
      } else {
        setPhase('CAST_READY');
      }
    },
    [catchOutcome, save, sessionSeconds]
  );

  const handleAdComplete = useCallback(() => {
    if (!pendingAd) return;
    const ad = pendingAd;
    setPendingAd(null);

    if (ad.purpose === 'double_sale') {
      finalizeSale(BALANCE.adPolicy.rewardedSaleMultiplier);
      showToast('2× Coin Bonus Applied!');
    } else if (ad.purpose === 'retry_snap') {
      setSave((prev) => ({
        ...prev,
        analytics: {
          ...prev.analytics,
          adsRewardedWatched: prev.analytics.adsRewardedWatched + 1,
        },
      }));
      setRetryUsedThisCast(true);
      setSnappedInfo(null);
      setRetrySignal((n) => n + 1);
      setPhase('REELING');
      showToast('Line Saved! Ease off on coral!');
    } else if (ad.purpose === 'natural_break') {
      const totalNowSec = save.analytics.totalPlaySeconds + sessionSeconds;
      setSave((prev) => ({
        ...prev,
        catchesSinceInterstitial: 0,
        lastInterstitialAtSec: totalNowSec,
        analytics: {
          ...prev.analytics,
          adsInterstitialWatched: prev.analytics.adsInterstitialWatched + 1,
        },
      }));
      setPhase('CAST_READY');
    }
  }, [finalizeSale, pendingAd, save.analytics.totalPlaySeconds, sessionSeconds, showToast]);

  const handleBuyUpgrade = useCallback(
    (track: UpgradeTrackId) => {
      setSave((prev) => {
        const lv = prev.upgradeLevels[track];
        const cfg = BALANCE.upgrades[track];
        if (lv >= cfg.maxLevel) return prev;
        const cost = getUpgradeCost(track, lv);
        if (prev.coins < cost) return prev;
        soundEngine.playCoin();
        return {
          ...prev,
          coins: prev.coins - cost,
          upgradeLevels: {
            ...prev.upgradeLevels,
            [track]: lv + 1,
          },
          analytics: {
            ...prev.analytics,
            upgradesBought: prev.analytics.upgradesBought + 1,
          },
        };
      });
    },
    []
  );

  const handleClaimDailyReward = useCallback(() => {
    const today = toLocalYmd();
    setSave((prev) => {
      if (!canClaimDailyReward(prev, today)) return prev;
      const stepIdx = prev.dailyStreak % BALANCE.dailyRewards.length;
      const step = BALANCE.dailyRewards[stepIdx];
      soundEngine.playCatch(step.crateBonus);
      showToast(`Daily Reward: +${step.coins} Coins!`);
      return {
        ...prev,
        coins: prev.coins + step.coins,
        dailyStreak: prev.dailyStreak + 1,
        lastDailyClaimDate: today,
      };
    });
  }, [showToast]);

  const handleClaimDailyMission = useCallback(() => {
    setSave((prev) => {
      const mission = getActiveDailyMission(prev);
      if (prev.dailyMissionClaimed || prev.dailyMissionProgress < mission.target) {
        return prev;
      }
      soundEngine.playCatch(true);
      showToast(`Mission Complete: +${mission.rewardCoins} Coins!`);
      return {
        ...prev,
        coins: prev.coins + mission.rewardCoins,
        dailyMissionClaimed: true,
      };
    });
  }, [showToast]);

  const activeMission = getActiveDailyMission(save);
  const canClaimDaily = canClaimDailyReward(save, todayYmd);
  const canClaimMission =
    !save.dailyMissionClaimed && save.dailyMissionProgress >= activeMission.target;

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#0E7490] select-none">
      {/* Full-bleed 60fps Canvas */}
      <RiverCanvas
        phase={phase}
        riverId={save.currentRiverId}
        upgradeLevels={save.upgradeLevels}
        tutorialDone={save.tutorialDone}
        tutorialStep={tutorialStep}
        retrySignal={retrySignal}
        onTutorialStepChange={handleTutorialStepChange}
        onPhaseChange={setPhase}
        onCatchLanded={handleCatchLanded}
        onLineSnapped={handleLineSnapped}
        tensionTrackRef={tensionTrackRef}
        tensionFillRef={tensionFillRef}
        tensionLabelRef={tensionLabelRef}
        depthLabelRef={depthLabelRef}
      />

      {/* Centered Portrait HUD & Game Shell */}
      <div className="pointer-events-none fixed inset-0 flex justify-center">
        <div className="relative w-full max-w-[460px] h-full">
          {phase === 'TITLE' ? (
            <TitleOverlay
              onStart={handleStartGame}
              onOpenKit={() => setActiveSheet('kit')}
            />
          ) : (
            <HudOverlay
              phase={phase}
              save={save}
              tutorialStep={tutorialStep}
              canClaimDaily={canClaimDaily}
              canClaimMission={canClaimMission}
              onToggleMute={() =>
                setSave((prev) => ({ ...prev, soundMuted: !prev.soundMuted }))
              }
              onOpenSheet={setActiveSheet}
              tensionTrackRef={tensionTrackRef}
              tensionFillRef={tensionFillRef}
              tensionLabelRef={tensionLabelRef}
              depthLabelRef={depthLabelRef}
            />
          )}
        </div>
      </div>

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-slate-900/90 text-white px-4 py-1.5 text-xs font-bold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* First-Launch AdMob UMP Child-Friendly Consent Gate */}
      {!save.consentDecided && (
        <ConsentGateModal
          nonPersonalized={save.nonPersonalizedAds}
          onToggleNpa={(npa) => setSave((prev) => ({ ...prev, nonPersonalizedAds: npa }))}
          onAccept={() => setSave((prev) => ({ ...prev, consentDecided: true }))}
        />
      )}

      {/* Catch Result Modal */}
      {phase === 'CATCH_MODAL' && catchOutcome && (
        <CatchResultModal
          outcome={catchOutcome}
          onSell={() => finalizeSale(1)}
          onDoubleAd={() =>
            setPendingAd({
              kind: 'rewarded',
              purpose: 'double_sale',
              label: `Double Sale (+${(catchOutcome.item.baseValue + (catchOutcome.mysteryBonusCoins ?? 0)) * 2} Coins)`,
            })
          }
        />
      )}

      {/* Snapped Line Modal */}
      {phase === 'LINE_SNAPPED' && snappedInfo && (
        <LineSnappedModal
          itemName={snappedInfo.item.name}
          canRetryAd={!retryUsedThisCast}
          onRetryAd={() =>
            setPendingAd({
              kind: 'rewarded',
              purpose: 'retry_snap',
              label: `Save ${snappedInfo.item.name}`,
            })
          }
          onDismiss={() => {
            setSnappedInfo(null);
            setRetryUsedThisCast(false);
            setPhase('CAST_READY');
          }}
        />
      )}

      {/* Simulated AdMob Video / Interstitial */}
      {pendingAd && (
        <SimulatedAdModal
          kind={pendingAd.kind}
          purposeLabel={pendingAd.label}
          nonPersonalized={save.nonPersonalizedAds}
          onComplete={handleAdComplete}
        />
      )}

      {/* Upgrades / Book / Daily / Unity & Play Store Kit Drawers */}
      <Drawers
        activeSheet={activeSheet}
        save={save}
        todayYmd={todayYmd}
        sessionSeconds={sessionSeconds}
        onClose={() => setActiveSheet(null)}
        onBuyUpgrade={handleBuyUpgrade}
        onClaimDailyReward={handleClaimDailyReward}
        onClaimDailyMission={handleClaimDailyMission}
        onToggleNpa={(npa) => setSave((prev) => ({ ...prev, nonPersonalizedAds: npa }))}
        onResetSave={() => {
          const fresh = resetSaveState();
          setSave({ ...fresh, consentDecided: true });
          setTutorialStep('CAST');
          setSessionSeconds(0);
          setActiveSheet(null);
          setPhase('CAST_READY');
          showToast('Local progress reset');
        }}
      />
    </main>
  );
}
