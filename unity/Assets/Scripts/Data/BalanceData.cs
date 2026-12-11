using System;
using System.Collections.Generic;
using UnityEngine;

namespace MagnetFisher.Data
{
    [Serializable]
    public class BalanceDatabase
    {
        public string version;
        public AdPolicyConfig adPolicy;
        public TensionConfig tension;
        public List<RiverConfig> rivers;
        public List<CollectibleItemConfig> items;
        public UpgradeCatalog upgrades;
        public List<DailyRewardStep> dailyRewards;
        public List<DailyMissionConfig> dailyMissions;

        public static BalanceDatabase LoadFromResources()
        {
            TextAsset asset = Resources.Load<TextAsset>("Data/balance");
            if (asset == null)
            {
                Debug.LogError("[MagnetFisher] Missing Resources/Data/balance.json");
                return new BalanceDatabase();
            }
            return JsonUtility.FromJson<BalanceDatabase>(asset.text);
        }

        public RiverConfig GetRiver(string riverId)
        {
            if (rivers == null || rivers.Count == 0) return new RiverConfig { id = "willow_creek", name = "Willow Creek", maxDepthMeters = 14f };
            var found = rivers.Find(r => r.id == riverId);
            return found ?? rivers[0];
        }

        public List<CollectibleItemConfig> GetRiverItems(string riverId)
        {
            if (items == null) return new List<CollectibleItemConfig>();
            return items.FindAll(i => i.riverId == riverId);
        }
    }

    [Serializable]
    public class AdPolicyConfig
    {
        public float interstitialGracePeriodSec = 300f;
        public float interstitialCooldownSec = 120f;
        public int catchesPerInterstitialBreak = 3;
        public int rewardedSaleMultiplier = 2;
        public int maxRetriesPerCast = 1;
    }

    [Serializable]
    public class TensionConfig
    {
        public float safeMin = 0.20f;
        public float safeMax = 0.75f;
        public float dangerThreshold = 0.75f;
        public float snapThreshold = 1.00f;
        public float releaseCoolRate = 0.68f;
        public float baseHoldRiseRate = 0.24f;
        public float struggleIntervalMinSec = 1.8f;
        public float struggleIntervalMaxSec = 3.4f;
        public float struggleDurationSec = 0.75f;
    }

    [Serializable]
    public class RiverConfig
    {
        public string id;
        public string name;
        public string subtitle;
        public int unlockCost;
        public float maxDepthMeters;
        public float currentSpeed;
        public string waterTopColor;
        public string waterMidColor;
        public string waterDeepColor;
        public bool unlockedInPrototype;
    }

    [Serializable]
    public class CollectibleItemConfig
    {
        public string id;
        public string riverId;
        public string name;
        public string rarity;
        public float weightKg;
        public int baseValue;
        public float minDepthM;
        public float maxDepthM;
        public float spawnWeight;
        public float pullResistance;
        public bool isMysteryCrate;
        public string description;
    }

    [Serializable]
    public class UpgradeCatalog
    {
        public UpgradeTrackConfig magnet;
        public UpgradeTrackConfig rope;
        public UpgradeTrackConfig reel;
    }

    [Serializable]
    public class UpgradeTrackConfig
    {
        public string id;
        public string name;
        public string description;
        public int maxLevel;
        public int baseCost;
        public float costMultiplier;
        public float baseStat;
        public float statPerLevel;
        public float snapResistancePerLevel = 0.08f;
        public float coolBonusPerLevel = 0.07f;
        public string statUnit;

        public int GetCost(int currentLevel)
        {
            if (currentLevel >= maxLevel) return 0;
            return Mathf.RoundToInt(baseCost * Mathf.Pow(costMultiplier, currentLevel - 1));
        }

        public float GetStat(int level) => baseStat + (level - 1) * statPerLevel;
    }

    [Serializable]
    public class DailyRewardStep
    {
        public int day;
        public int coins;
        public bool crateBonus;
        public string label;
    }

    [Serializable]
    public class DailyMissionConfig
    {
        public string id;
        public string title;
        public string type;
        public int target;
        public int rewardCoins;
    }
}
