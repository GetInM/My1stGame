import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALANCE,
  applyCatchToMissionProgress,
  canClaimDailyReward,
  canShowInterstitial,
  computeCastDistanceRatio,
  daysBetweenYmd,
  evaluateRetentionFlags,
  getMagnetMaxWeightKg,
  getRopeMaxDepthM,
  getUpgradeCost,
  pickRiverItemAtDepth,
  rollMysteryCrateBonus,
  stepTensionAndReel,
} from './rules';
import type { PlayerSaveState } from './types';

function makeBaseSave(overrides: Partial<PlayerSaveState> = {}): PlayerSaveState {
  return {
    coins: 50,
    currentRiverId: 'willow_creek',
    upgradeLevels: { magnet: 1, rope: 1, reel: 1 },
    discoveredIds: [],
    catchCounts: {},
    tutorialDone: true,
    soundMuted: false,
    consentDecided: true,
    nonPersonalizedAds: true,
    dailyStreak: 0,
    lastDailyClaimDate: null,
    dailyMissionDate: '2026-12-11',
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
      installDate: '2026-12-11',
      lastActiveDate: '2026-12-11',
    },
    ...overrides,
  };
}

test('upgrade cost scales upward and returns 0 at max level', () => {
  const lv1Cost = getUpgradeCost('magnet', 1);
  const lv2Cost = getUpgradeCost('magnet', 2);
  assert.ok(lv1Cost > 0);
  assert.ok(lv2Cost > lv1Cost);
  assert.equal(getUpgradeCost('magnet', BALANCE.upgrades.magnet.maxLevel), 0);
});

test('magnet and rope stats grow with upgrades', () => {
  assert.ok(getMagnetMaxWeightKg(3) > getMagnetMaxWeightKg(1));
  assert.ok(getRopeMaxDepthM(3) > getRopeMaxDepthM(1));
});

test('tension increases when holding and cools when released without snapping in safe zone', () => {
  const held = stepTensionAndReel({
    tension: 0.3,
    depthM: 5.0,
    maxDepthM: 8.5,
    isHolding: true,
    isStruggling: false,
    itemPullResistance: 1.0,
    ropeLevel: 1,
    reelLevel: 1,
    dt: 0.05,
  });
  assert.ok(held.tension > 0.3);
  assert.ok(held.depthM < 5.0);
  assert.equal(held.snapped, false);
  assert.equal(held.zone, 'SAFE');

  const released = stepTensionAndReel({
    tension: 0.85,
    depthM: 5.0,
    maxDepthM: 8.5,
    isHolding: false,
    isStruggling: false,
    itemPullResistance: 1.0,
    ropeLevel: 1,
    reelLevel: 1,
    dt: 0.05,
  });
  assert.ok(released.tension < 0.85);
  assert.equal(released.snapped, false);
});

test('tension snaps at threshold when over-held in danger zone', () => {
  const snapped = stepTensionAndReel({
    tension: 0.995,
    depthM: 3.0,
    maxDepthM: 8.5,
    isHolding: true,
    isStruggling: true,
    itemPullResistance: 1.5,
    ropeLevel: 1,
    reelLevel: 1,
    dt: 0.05,
  });
  assert.equal(snapped.snapped, true);
  assert.equal(snapped.surfaced, false);
});

test('reeling surfaces item when depth reaches zero safely', () => {
  const landed = stepTensionAndReel({
    tension: 0.4,
    depthM: 0.06,
    maxDepthM: 8.5,
    isHolding: true,
    isStruggling: false,
    itemPullResistance: 0.65,
    ropeLevel: 1,
    reelLevel: 1,
    dt: 0.05,
  });
  assert.equal(landed.snapped, false);
  assert.equal(landed.surfaced, true);
});

test('interstitials are strictly blocked in the first 5 minutes (300s)', () => {
  const save = makeBaseSave({ catchesSinceInterstitial: 5, lastInterstitialAtSec: -999 });
  assert.equal(canShowInterstitial(save, 120), false);
  assert.equal(canShowInterstitial(save, 299), false);
  assert.equal(canShowInterstitial(save, 300), true);
  assert.equal(canShowInterstitial(makeBaseSave({ catchesSinceInterstitial: 2 }), 450), false);
  assert.equal(
    canShowInterstitial(makeBaseSave({ catchesSinceInterstitial: 3, lastInterstitialAtSec: 360 }), 420),
    false
  );
});

test('spawn filter respects magnet max weight and tutorial tin can override', () => {
  const tut = pickRiverItemAtDepth('willow_creek', 4.0, 1, () => 0.5, true);
  assert.equal(tut.id, 'tin_can');

  const maxKgLv1 = getMagnetMaxWeightKg(1);
  for (let i = 0; i < 15; i++) {
    const picked = pickRiverItemAtDepth('willow_creek', 7.0, 1, () => i / 15, false);
    assert.ok(picked.weightKg <= maxKgLv1);
  }
});

test('mystery crate prioritizes undiscovered items and grants bonus coins', () => {
  const discovered = BALANCE.items
    .filter((i) => !i.isMysteryCrate && i.id !== 'silver_locket')
    .map((i) => i.id);
  const result = rollMysteryCrateBonus('willow_creek', discovered, () => 0.2);
  assert.ok(result.bonusCoins >= 35 && result.bonusCoins <= 75);
  assert.equal(result.bonusItem.id, 'silver_locket');
});

test('day 1 and day 7 return analytics & daily reward calendar work accurately', () => {
  assert.equal(daysBetweenYmd('2026-12-01', '2026-12-02'), 1);
  assert.equal(daysBetweenYmd('2026-12-01', '2026-12-08'), 7);

  const d1 = evaluateRetentionFlags('2026-12-01', '2026-12-02', false, false);
  assert.deepEqual(d1, { day1Return: true, day7Return: false });

  const d7 = evaluateRetentionFlags('2026-12-01', '2026-12-08', true, false);
  assert.deepEqual(d7, { day1Return: true, day7Return: true });

  const save = makeBaseSave({ lastDailyClaimDate: '2026-12-10' });
  assert.equal(canClaimDailyReward(save, '2026-12-11'), true);
  assert.equal(canClaimDailyReward(save, '2026-12-10'), false);
});

test('daily mission progress increments and clamps at target', () => {
  const save = makeBaseSave({ dailyMissionIndex: 0, dailyMissionProgress: 4 });
  const item = BALANCE.items[0];
  assert.equal(applyCatchToMissionProgress(save, item, 12), 5);
});

test('cast ratio clamps cleanly between 0.28 and 1.0', () => {
  assert.equal(computeCastDistanceRatio(10, 50), 0.28);
  assert.equal(computeCastDistanceRatio(400, 2000), 1);
});
