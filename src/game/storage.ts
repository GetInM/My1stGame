import { BALANCE, evaluateRetentionFlags, toLocalYmd } from './rules';
import type { PlayerSaveState } from './types';

const STORAGE_KEY = 'magnet_fisher_save_v1';

export function createInitialSave(todayYmd: string = toLocalYmd()): PlayerSaveState {
  return {
    coins: 0,
    currentRiverId: 'willow_creek',
    upgradeLevels: {
      magnet: 1,
      rope: 1,
      reel: 1,
    },
    discoveredIds: [],
    catchCounts: {},
    tutorialDone: false,
    soundMuted: false,
    consentDecided: false,
    nonPersonalizedAds: true,
    dailyStreak: 0,
    lastDailyClaimDate: null,
    dailyMissionDate: todayYmd,
    dailyMissionIndex: 0,
    dailyMissionProgress: 0,
    dailyMissionClaimed: false,
    catchesSinceInterstitial: 0,
    lastInterstitialAtSec: -999,
    analytics: {
      totalPlaySeconds: 0,
      lastSessionLengthSec: 0,
      catchesTotal: 0,
      upgradesBought: 0,
      adsRewardedWatched: 0,
      adsInterstitialWatched: 0,
      day1Return: false,
      day7Return: false,
      installDate: todayYmd,
      lastActiveDate: todayYmd,
    },
  };
}

export function loadSaveState(): PlayerSaveState {
  const today = toLocalYmd();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialSave(today);
      saveGameState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerSaveState>;
    const base = createInitialSave(today);

    const merged: PlayerSaveState = {
      ...base,
      ...parsed,
      upgradeLevels: {
        ...base.upgradeLevels,
        ...(parsed.upgradeLevels ?? {}),
      },
      discoveredIds: Array.isArray(parsed.discoveredIds) ? parsed.discoveredIds : [],
      catchCounts: parsed.catchCounts ?? {},
      analytics: {
        ...base.analytics,
        ...(parsed.analytics ?? {}),
      },
    };

    const retention = evaluateRetentionFlags(
      merged.analytics.installDate,
      today,
      merged.analytics.day1Return,
      merged.analytics.day7Return
    );
    merged.analytics.day1Return = retention.day1Return;
    merged.analytics.day7Return = retention.day7Return;
    merged.analytics.lastActiveDate = today;

    if (merged.dailyMissionDate !== today) {
      merged.dailyMissionDate = today;
      merged.dailyMissionIndex = (merged.dailyMissionIndex + 1) % BALANCE.dailyMissions.length;
      merged.dailyMissionProgress = 0;
      merged.dailyMissionClaimed = false;
    }

    return merged;
  } catch {
    return createInitialSave(today);
  }
}

export function saveGameState(state: PlayerSaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing fallback
  }
}

export function resetSaveState(): PlayerSaveState {
  const fresh = createInitialSave();
  saveGameState(fresh);
  return fresh;
}
