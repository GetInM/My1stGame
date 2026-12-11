import rawBalance from '../data/balance.json';
import type {
  BalanceData,
  CollectibleItem,
  DailyMissionConfig,
  PlayerSaveState,
  RiverConfig,
  UpgradeTrackId,
} from './types';

export const BALANCE: BalanceData = rawBalance as BalanceData;

export function getRiverById(riverId: string): RiverConfig {
  return BALANCE.rivers.find((r) => r.id === riverId) ?? BALANCE.rivers[0];
}

export function getRiverItems(riverId: string): CollectibleItem[] {
  return BALANCE.items.filter((item) => item.riverId === riverId);
}

export function getUpgradeCost(trackId: UpgradeTrackId, currentLevel: number): number {
  const cfg = BALANCE.upgrades[trackId];
  if (currentLevel >= cfg.maxLevel) return 0;
  return Math.round(cfg.baseCost * Math.pow(cfg.costMultiplier, currentLevel - 1));
}

export function getMagnetMaxWeightKg(level: number): number {
  const cfg = BALANCE.upgrades.magnet;
  return Number((cfg.baseStat + (level - 1) * cfg.statPerLevel).toFixed(2));
}

export function getMagnetRadiusPx(level: number): number {
  const cfg = BALANCE.upgrades.magnet;
  return (cfg.radiusBasePx ?? 38) + (level - 1) * (cfg.radiusPerLevelPx ?? 7);
}

export function getRopeMaxDepthM(level: number): number {
  const cfg = BALANCE.upgrades.rope;
  return Number((cfg.baseStat + (level - 1) * cfg.statPerLevel).toFixed(1));
}

export function getRopeSnapResistance(level: number): number {
  const cfg = BALANCE.upgrades.rope;
  return Number((1 + (level - 1) * (cfg.snapResistancePerLevel ?? 0.08)).toFixed(2));
}

export function getReelSpeedMps(level: number): number {
  const cfg = BALANCE.upgrades.reel;
  return Number((cfg.baseStat + (level - 1) * cfg.statPerLevel).toFixed(2));
}

export function getReelCoolMultiplier(level: number): number {
  const cfg = BALANCE.upgrades.reel;
  return Number((1 + (level - 1) * (cfg.coolBonusPerLevel ?? 0.07)).toFixed(2));
}

export function computeCastDistanceRatio(swipeDistancePx: number, swipeVelocityPxPerSec: number): number {
  const distScore = Math.min(1, Math.max(0, (swipeDistancePx - 28) / 170));
  const velScore = Math.min(1, Math.max(0, (swipeVelocityPxPerSec - 160) / 1100));
  const combined = distScore * 0.55 + velScore * 0.45;
  return Number(Math.min(1, Math.max(0.28, combined)).toFixed(3));
}

export interface TensionStepInput {
  tension: number;
  depthM: number;
  maxDepthM: number;
  isHolding: boolean;
  isStruggling: boolean;
  itemPullResistance: number;
  ropeLevel: number;
  reelLevel: number;
  dt: number;
}

export interface TensionStepResult {
  tension: number;
  depthM: number;
  snapped: boolean;
  surfaced: boolean;
  zone: 'LOW' | 'SAFE' | 'DANGER';
}

export function stepTensionAndReel(input: TensionStepInput): TensionStepResult {
  const dt = Math.min(Math.max(input.dt, 0), 0.05);
  const cfg = BALANCE.tension;
  const snapResist = getRopeSnapResistance(input.ropeLevel);
  const reelSpeed = getReelSpeedMps(input.reelLevel);
  const coolMult = getReelCoolMultiplier(input.reelLevel);

  let nextTension = input.tension;
  let nextDepth = input.depthM;

  if (input.isHolding) {
    const struggleFactor = input.isStruggling ? 1.85 : 1.0;
    const riseRate = (cfg.baseHoldRiseRate * input.itemPullResistance * struggleFactor) / snapResist;
    nextTension = Math.min(cfg.snapThreshold, nextTension + riseRate * dt);

    const tensionPenalty = nextTension > cfg.dangerThreshold ? 0.72 : 1.0;
    const struggleDrag = input.isStruggling ? 0.55 : 1.0;
    nextDepth = Math.max(0, nextDepth - reelSpeed * tensionPenalty * struggleDrag * dt);
  } else {
    const coolRate = cfg.releaseCoolRate * coolMult;
    nextTension = Math.max(0, nextTension - coolRate * dt);
    if (input.isStruggling) {
      nextDepth = Math.min(input.maxDepthM, nextDepth + 0.4 * dt);
    }
  }

  const snapped = nextTension >= cfg.snapThreshold - 0.0001;
  const surfaced = !snapped && nextDepth <= 0.05;

  let zone: 'LOW' | 'SAFE' | 'DANGER' = 'SAFE';
  if (nextTension < cfg.safeMin) zone = 'LOW';
  else if (nextTension > cfg.dangerThreshold) zone = 'DANGER';

  return {
    tension: nextTension,
    depthM: nextDepth,
    snapped,
    surfaced,
    zone,
  };
}

export function pickRiverItemAtDepth(
  riverId: string,
  depthM: number,
  magnetLevel: number,
  rng: () => number = Math.random,
  forceTutorialCan = false
): CollectibleItem {
  const pool = getRiverItems(riverId);
  if (forceTutorialCan) {
    const can = pool.find((i) => i.id === 'tin_can');
    if (can) return can;
  }

  const maxWeight = getMagnetMaxWeightKg(magnetLevel);
  let eligible = pool.filter(
    (item) =>
      item.weightKg <= maxWeight &&
      depthM >= item.minDepthM - 1.0 &&
      depthM <= item.maxDepthM + 1.0
  );

  if (eligible.length === 0) {
    eligible = pool.filter((item) => item.weightKg <= maxWeight);
  }
  if (eligible.length === 0) {
    eligible = [pool[0]];
  }

  const totalWeight = eligible.reduce((sum, item) => sum + item.spawnWeight, 0);
  let roll = rng() * totalWeight;
  for (const item of eligible) {
    roll -= item.spawnWeight;
    if (roll <= 0) return item;
  }
  return eligible[eligible.length - 1];
}

export function rollMysteryCrateBonus(
  riverId: string,
  discoveredIds: string[],
  rng: () => number = Math.random
): { bonusCoins: number; bonusItem: CollectibleItem } {
  const bonusCoins = 35 + Math.floor(rng() * 41);
  const candidates = getRiverItems(riverId).filter((i) => !i.isMysteryCrate);
  const undiscovered = candidates.filter((i) => !discoveredIds.includes(i.id));

  let pickPool = candidates;
  if (undiscovered.length > 0 && rng() < 0.78) {
    pickPool = undiscovered;
  }

  const idx = Math.floor(rng() * pickPool.length);
  return {
    bonusCoins,
    bonusItem: pickPool[idx] ?? candidates[0],
  };
}

export function canShowInterstitial(save: PlayerSaveState, nowTotalPlaySec: number): boolean {
  const policy = BALANCE.adPolicy;
  if (nowTotalPlaySec < policy.interstitialGracePeriodSec) {
    return false;
  }
  if (save.catchesSinceInterstitial < policy.catchesPerInterstitialBreak) {
    return false;
  }
  if (nowTotalPlaySec - save.lastInterstitialAtSec < policy.interstitialCooldownSec) {
    return false;
  }
  return true;
}

export function toLocalYmd(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenYmd(startYmd: string, endYmd: string): number {
  const [sy, sm, sd] = startYmd.split('-').map(Number);
  const [ey, em, ed] = endYmd.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / 86400000);
}

export function evaluateRetentionFlags(
  installDate: string,
  todayYmd: string,
  existingD1: boolean,
  existingD7: boolean
): { day1Return: boolean; day7Return: boolean } {
  const diff = daysBetweenYmd(installDate, todayYmd);
  return {
    day1Return: existingD1 || diff === 1,
    day7Return: existingD7 || diff >= 7,
  };
}

export function getActiveDailyMission(save: PlayerSaveState): DailyMissionConfig {
  const idx = Math.abs(save.dailyMissionIndex) % BALANCE.dailyMissions.length;
  return BALANCE.dailyMissions[idx];
}

export function applyCatchToMissionProgress(
  save: PlayerSaveState,
  item: CollectibleItem,
  coinsEarned: number
): number {
  const mission = getActiveDailyMission(save);
  if (save.dailyMissionClaimed) return save.dailyMissionProgress;

  let delta = 0;
  if (mission.type === 'catches') delta = 1;
  else if (mission.type === 'coins_earned') delta = coinsEarned;
  else if (mission.type === 'uncommon_plus') {
    delta = item.rarity !== 'Common' ? 1 : 0;
  }
  return Math.min(mission.target, save.dailyMissionProgress + delta);
}

export function canClaimDailyReward(save: PlayerSaveState, todayYmd: string): boolean {
  return save.lastDailyClaimDate !== todayYmd;
}
