using System;
using UnityEngine;
using MagnetFisher.Core;

namespace MagnetFisher.Monetization
{
    public class AdMobConsentService : MonoBehaviour
    {
        private const float InterstitialGraceSec = 300f;
        private const float InterstitialCooldownSec = 120f;
        private const int CatchesPerBreak = 3;

        public void InitializeConsent(PlayerSaveData save, Action onReady)
        {
            if (!save.consentDecided)
            {
                save.nonPersonalizedAds = true;
            }
            onReady?.Invoke();
        }

        public bool CanShowInterstitial(PlayerSaveData save)
        {
            if (save.totalPlaySeconds < InterstitialGraceSec) return false;
            if (save.catchesSinceInterstitial < CatchesPerBreak) return false;
            if (save.totalPlaySeconds - save.lastInterstitialAtSec < InterstitialCooldownSec) return false;
            return true;
        }

        public void ShowRewarded(PlayerSaveData save, Action onRewardEarned)
        {
            // When Google Mobile Ads Unity SDK is imported, trigger RewardedAd.Show()
            // with request Extra "npa" = "1" when save.nonPersonalizedAds is true.
            save.adsRewardedWatched++;
            OfflineSaveSystem.Save(save);
            onRewardEarned?.Invoke();
        }

        public void TryShowInterstitialAtBreak(PlayerSaveData save, Action onComplete)
        {
            if (!CanShowInterstitial(save))
            {
                onComplete?.Invoke();
                return;
            }
            save.catchesSinceInterstitial = 0;
            save.lastInterstitialAtSec = save.totalPlaySeconds;
            save.adsInterstitialWatched++;
            OfflineSaveSystem.Save(save);
            onComplete?.Invoke();
        }
    }
}
