using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using MagnetFisher.Data;

namespace MagnetFisher.Core
{
    [Serializable]
    public class ItemCountEntry
    {
        public string itemId;
        public int count;
    }

    [Serializable]
    public class PlayerSaveData
    {
        public int coins;
        public string currentRiverId = "willow_creek";
        public int magnetLevel = 1;
        public int ropeLevel = 1;
        public int reelLevel = 1;
        public List<string> discoveredIds = new List<string>();
        public List<ItemCountEntry> catchCounts = new List<ItemCountEntry>();
        public bool tutorialDone;
        public bool soundMuted;
        public bool consentDecided;
        public bool nonPersonalizedAds = true;
        public int dailyStreak;
        public string lastDailyClaimDate = "";
        public string dailyMissionDate = "";
        public int dailyMissionIndex;
        public int dailyMissionProgress;
        public bool dailyMissionClaimed;
        public float totalPlaySeconds;
        public float lastSessionLengthSec;
        public float lastInterstitialAtSec = -999f;
        public int catchesSinceInterstitial;
        public int catchesTotal;
        public int upgradesBought;
        public int adsRewardedWatched;
        public int adsInterstitialWatched;
        public string installDate = "";
        public string lastActiveDate = "";
        public bool day1Return;
        public bool day7Return;

        public void IncrementCatchCount(string itemId)
        {
            var entry = catchCounts.Find(e => e.itemId == itemId);
            if (entry == null) catchCounts.Add(new ItemCountEntry { itemId = itemId, count = 1 });
            else entry.count++;
        }

        public int GetCatchCount(string itemId)
        {
            var entry = catchCounts.Find(e => e.itemId == itemId);
            return entry != null ? entry.count : 0;
        }
    }

    public static class OfflineSaveSystem
    {
        private static string FilePath => Path.Combine(Application.persistentDataPath, "magnet_fisher_save.json");

        public static string TodayYmd => DateTime.Now.ToString("yyyy-MM-dd");

        public static PlayerSaveData Load(BalanceDatabase db)
        {
            string today = TodayYmd;
            PlayerSaveData data;
            if (!File.Exists(FilePath))
            {
                data = new PlayerSaveData
                {
                    installDate = today,
                    lastActiveDate = today,
                    dailyMissionDate = today
                };
                Save(data);
                return data;
            }

            try
            {
                string json = File.ReadAllText(FilePath);
                data = JsonUtility.FromJson<PlayerSaveData>(json) ?? new PlayerSaveData();
            }
            catch
            {
                data = new PlayerSaveData { installDate = today };
            }

            if (string.IsNullOrEmpty(data.installDate)) data.installDate = today;
            EvaluateRetention(data, today);

            if (data.dailyMissionDate != today && db != null && db.dailyMissions != null && db.dailyMissions.Count > 0)
            {
                data.dailyMissionDate = today;
                data.dailyMissionIndex = (data.dailyMissionIndex + 1) % db.dailyMissions.Count;
                data.dailyMissionProgress = 0;
                data.dailyMissionClaimed = false;
            }

            data.lastActiveDate = today;
            return data;
        }

        public static void Save(PlayerSaveData data)
        {
            try
            {
                string tmp = FilePath + ".tmp";
                File.WriteAllText(tmp, JsonUtility.ToJson(data, true));
                if (File.Exists(FilePath)) File.Delete(FilePath);
                File.Move(tmp, FilePath);
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[MagnetFisher] Save warning: {e.Message}");
            }
        }

        public static void Reset(BalanceDatabase db)
        {
            if (File.Exists(FilePath)) File.Delete(FilePath);
            Load(db);
        }

        private static void EvaluateRetention(PlayerSaveData data, string today)
        {
            if (DateTime.TryParse(data.installDate, out var install) && DateTime.TryParse(today, out var now))
            {
                int days = (now.Date - install.Date).Days;
                if (days == 1) data.day1Return = true;
                if (days >= 7) data.day7Return = true;
            }
        }
    }
}
