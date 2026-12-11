export type ItemRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Mystery';

export type UpgradeTrackId = 'magnet' | 'rope' | 'reel';

export type GamePhase =
  | 'TITLE'
  | 'CAST_READY'
  | 'CASTING'
  | 'SINKING'
  | 'REELING'
  | 'CATCH_MODAL'
  | 'LINE_SNAPPED';

export type TutorialStep = 'CAST' | 'HOLD' | 'EASE' | 'DONE';

export interface RiverConfig {
  id: string;
  name: string;
  subtitle: string;
  unlockCost: number;
  maxDepthMeters: number;
  currentSpeed: number;
  waterTopColor: string;
  waterMidColor: string;
  waterDeepColor: string;
  unlockedInPrototype: boolean;
}

export interface CollectibleItem {
  id: string;
  riverId: string;
  name: string;
  rarity: ItemRarity;
  weightKg: number;
  baseValue: number;
  minDepthM: number;
  maxDepthM: number;
  spawnWeight: number;
  pullResistance: number;
  isMysteryCrate: boolean;
  description: string;
}

export interface UpgradeConfig {
  id: UpgradeTrackId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  baseStat: number;
  statPerLevel: number;
  radiusBasePx?: number;
  radiusPerLevelPx?: number;
  snapResistancePerLevel?: number;
  coolBonusPerLevel?: number;
  statUnit: string;
}

export interface DailyRewardStep {
  day: number;
  coins: number;
  crateBonus: boolean;
  label: string;
}

export interface DailyMissionConfig {
  id: string;
  title: string;
  type: 'catches' | 'coins_earned' | 'uncommon_plus';
  target: number;
  rewardCoins: number;
}

export interface BalanceData {
  version: string;
  prototypeMode: {
    activeRiverCount: number;
    activeItemCount: number;
    fullGameRivers: number;
    fullGameItems: number;
  };
  adPolicy: {
    interstitialGracePeriodSec: number;
    interstitialCooldownSec: number;
    catchesPerInterstitialBreak: number;
    rewardedSaleMultiplier: number;
    maxRetriesPerCast: number;
  };
  tension: {
    safeMin: number;
    safeMax: number;
    dangerThreshold: number;
    snapThreshold: number;
    releaseCoolRate: number;
    baseHoldRiseRate: number;
    struggleIntervalMinSec: number;
    struggleIntervalMaxSec: number;
    struggleDurationSec: number;
  };
  rivers: RiverConfig[];
  items: CollectibleItem[];
  upgrades: Record<UpgradeTrackId, UpgradeConfig>;
  dailyRewards: DailyRewardStep[];
  dailyMissions: DailyMissionConfig[];
}

export interface AnalyticsSnapshot {
  totalPlaySeconds: number;
  lastSessionLengthSec: number;
  catchesTotal: number;
  upgradesBought: number;
  adsRewardedWatched: number;
  adsInterstitialWatched: number;
  day1Return: boolean;
  day7Return: boolean;
  installDate: string;
  lastActiveDate: string;
}

export interface PlayerSaveState {
  coins: number;
  currentRiverId: string;
  upgradeLevels: Record<UpgradeTrackId, number>;
  discoveredIds: string[];
  catchCounts: Record<string, number>;
  tutorialDone: boolean;
  soundMuted: boolean;
  consentDecided: boolean;
  nonPersonalizedAds: boolean;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  dailyMissionDate: string;
  dailyMissionIndex: number;
  dailyMissionProgress: number;
  dailyMissionClaimed: boolean;
  catchesSinceInterstitial: number;
  lastInterstitialAtSec: number;
  analytics: AnalyticsSnapshot;
}

export interface CatchOutcome {
  item: CollectibleItem;
  actualDepthM: number;
  isNewDiscovery: boolean;
  mysteryBonusCoins?: number;
  mysteryBonusItem?: CollectibleItem;
  mysteryBonusIsNew?: boolean;
  doubledByAd: boolean;
  retryUsed: boolean;
}
