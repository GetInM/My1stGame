using UnityEngine;
using UnityEngine.EventSystems;
using MagnetFisher.Audio;
using MagnetFisher.Data;
using MagnetFisher.Gameplay;
using MagnetFisher.Monetization;
using MagnetFisher.UI;

namespace MagnetFisher.Core
{
    public static class GameBootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot()
        {
            Application.targetFrameRate = 60;
            QualitySettings.vSyncCount = 0;

            if (Object.FindObjectOfType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
                es.AddComponent<StandaloneInputModule>();
            }

            var root = new GameObject("MagnetFisherRoot");
            Object.DontDestroyOnLoad(root);

            var db = BalanceDatabase.LoadFromResources();
            var save = OfflineSaveSystem.Load(db);

            var sfx = root.AddComponent<ProceduralSfx>();
            sfx.Muted = save.soundMuted;

            var ads = root.AddComponent<AdMobConsentService>();
            var reel = root.AddComponent<ReelTensionController>();
            var swipe = root.AddComponent<SwipeCastController>();
            var renderer = root.AddComponent<RiverSceneRenderer>();
            var ui = root.AddComponent<MagnetFisherUI>();

            ads.InitializeConsent(save, () =>
            {
                reel.Initialize(db, save, sfx);
                swipe.Initialize(reel);
                renderer.Initialize(reel, db);
                ui.Initialize(db, save, reel, ads, sfx);
            });
        }
    }
}
