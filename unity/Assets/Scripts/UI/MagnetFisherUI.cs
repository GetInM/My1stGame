using System;
using UnityEngine;
using UnityEngine.UI;
using MagnetFisher.Audio;
using MagnetFisher.Core;
using MagnetFisher.Data;
using MagnetFisher.Gameplay;
using MagnetFisher.Monetization;

namespace MagnetFisher.UI
{
    public class MagnetFisherUI : MonoBehaviour
    {
        private BalanceDatabase _db;
        private PlayerSaveData _save;
        private ReelTensionController _reel;
        private AdMobConsentService _ads;
        private ProceduralSfx _sfx;

        private Font _font;
        private GameObject _consentPanel;
        private GameObject _titlePanel;
        private GameObject _hudPanel;
        private GameObject _catchModal;
        private GameObject _snapModal;
        private GameObject _drawerModal;

        private Text _coinsText;
        private Text _missionText;
        private Text _tutorialText;
        private Text _depthText;
        private Text _tensionStateText;
        private RectTransform _tensionFillRect;
        private Image _tensionFillImg;
        private GameObject _tensionBox;

        private Text _catchTitle;
        private Text _catchMeta;
        private Text _catchDesc;
        private Text _sellBtnText;
        private Text _doubleBtnText;
        private Text _snapBody;
        private Button _retryAdBtn;

        private Text _drawerTitle;
        private Transform _drawerContent;
        private GameObject _bottomDock;

        private CollectibleItemConfig _pendingCatch;
        private int _pendingMysteryBonus;
        private CollectibleItemConfig _pendingMysteryItem;
        private bool _retryUsedThisCast;
        private bool _inTitle = true;

        public void Initialize(
            BalanceDatabase db,
            PlayerSaveData save,
            ReelTensionController reel,
            AdMobConsentService ads,
            ProceduralSfx sfx)
        {
            _db = db;
            _save = save;
            _reel = reel;
            _ads = ads;
            _sfx = sfx;
            _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (_font == null) _font = Font.CreateDynamicFontFromOSFont("Arial", 32);

            BuildCanvasAndScreens();
            BindEvents();
            RefreshHud();
        }

        private void BindEvents()
        {
            _reel.OnPhaseChanged += phase =>
            {
                if (_bottomDock != null) _bottomDock.SetActive(!_inTitle && phase == FishPhase.Ready);
                if (_tensionBox != null) _tensionBox.SetActive(phase == FishPhase.Reeling);
                UpdateTutorialLabel();
            };
            _reel.OnTutorialCueChanged += _ => UpdateTutorialLabel();
            _reel.OnCatchLanded += HandleCatchLanded;
            _reel.OnLineSnapped += HandleLineSnapped;
        }

        private void Update()
        {
            if (!_inTitle && _reel != null)
            {
                _save.totalPlaySeconds += Time.deltaTime;
                if (!_save.tutorialDone && _save.totalPlaySeconds >= 20f)
                {
                    _save.tutorialDone = true;
                    UpdateTutorialLabel();
                }

                if (_reel.Phase == FishPhase.Reeling && _tensionFillRect != null)
                {
                    float t = _reel.NormalizedTension;
                    _tensionFillRect.anchorMax = new Vector2(1f, Mathf.Max(0.05f, t));
                    _tensionFillImg.color = t > 0.75f
                        ? new Color(0.88f, 0.11f, 0.28f)
                        : (t >= 0.20f ? new Color(0.06f, 0.72f, 0.51f) : new Color(0.22f, 0.74f, 0.97f));
                    _tensionStateText.text = t > 0.75f ? "EASE!" : (_reel.IsHolding ? "SAFE" : "HOLD");
                    _depthText.text = $"{_reel.CurrentDepthM:0.0}m";
                }
            }
        }

        private void UpdateTutorialLabel()
        {
            if (_tutorialText == null) return;
            if (_inTitle || _save.tutorialDone || _reel.TutorialCue == "DONE")
            {
                _tutorialText.gameObject.SetActive(false);
                return;
            }
            _tutorialText.gameObject.SetActive(true);
            _tutorialText.text = _reel.Phase == FishPhase.Ready ? "↑ CAST" : _reel.TutorialCue;
        }

        private void HandleCatchLanded(CollectibleItemConfig item, float depthM)
        {
            _retryUsedThisCast = false;
            _pendingCatch = item;
            _pendingMysteryBonus = 0;
            _pendingMysteryItem = null;

            if (item.isMysteryCrate)
            {
                var roll = _reel.RollMysteryCrateBonus();
                _pendingMysteryBonus = roll.bonusCoins;
                _pendingMysteryItem = roll.bonusItem;
            }

            int total = item.baseValue + _pendingMysteryBonus;
            _catchTitle.text = item.name;
            _catchMeta.text = $"{item.rarity} · {item.weightKg:0.0} kg · {depthM:0.0}m";
            _catchDesc.text = _pendingMysteryItem != null
                ? $"{item.description}\nBonus: +{_pendingMysteryBonus} Coins + {_pendingMysteryItem.name}!"
                : item.description;
            _sellBtnText.text = $"Sell for +{total} Coins";
            _doubleBtnText.text = $"Watch Ad · 2x (+{total * 2})";
            _catchModal.SetActive(true);
        }

        private void HandleLineSnapped(CollectibleItemConfig item, float depthM)
        {
            _snapBody.text = $"Tension hit 100% on {item.name}. Release your thumb when the bar turns red!";
            _retryAdBtn.gameObject.SetActive(!_retryUsedThisCast);
            _snapModal.SetActive(true);
        }

        private void FinalizeSale(int multiplier)
        {
            if (_pendingCatch == null) return;
            int total = (_pendingCatch.baseValue + _pendingMysteryBonus) * multiplier;
            _save.coins += total;
            _save.tutorialDone = true;
            _save.catchesTotal++;
            _save.catchesSinceInterstitial++;
            if (!_save.discoveredIds.Contains(_pendingCatch.id)) _save.discoveredIds.Add(_pendingCatch.id);
            _save.IncrementCatchCount(_pendingCatch.id);

            if (_pendingMysteryItem != null)
            {
                if (!_save.discoveredIds.Contains(_pendingMysteryItem.id)) _save.discoveredIds.Add(_pendingMysteryItem.id);
                _save.IncrementCatchCount(_pendingMysteryItem.id);
            }

            ApplyCatchToMission(_pendingCatch, total);
            OfflineSaveSystem.Save(_save);
            _sfx?.PlayCoin();
            _catchModal.SetActive(false);
            _pendingCatch = null;

            _ads.TryShowInterstitialAtBreak(_save, () =>
            {
                _reel.ResetToReady();
                RefreshHud();
            });
        }

        private void ApplyCatchToMission(CollectibleItemConfig item, int coinsEarned)
        {
            if (_save.dailyMissionClaimed || _db.dailyMissions.Count == 0) return;
            var m = _db.dailyMissions[_save.dailyMissionIndex % _db.dailyMissions.Count];
            int delta = m.type == "catches" ? 1 : (m.type == "coins_earned" ? coinsEarned : (item.rarity != "Common" ? 1 : 0));
            _save.dailyMissionProgress = Mathf.Min(m.target, _save.dailyMissionProgress + delta);
        }

        private void RefreshHud()
        {
            _coinsText.text = $"{_save.coins} Coins";
            if (_db.dailyMissions.Count > 0)
            {
                var m = _db.dailyMissions[_save.dailyMissionIndex % _db.dailyMissions.Count];
                _missionText.text = _save.dailyMissionClaimed ? "Mission Claimed" : $"{m.title} ({_save.dailyMissionProgress}/{m.target})";
            }
            UpdateTutorialLabel();
        }

        private void OpenDrawer(string mode)
        {
            _reel.SetModalOpen(true);
            foreach (Transform child in _drawerContent) Destroy(child.gameObject);
            _drawerModal.SetActive(true);

            if (mode == "upgrades")
            {
                _drawerTitle.text = "Gear Upgrades & Rivers";
                AddUpgradeRow("Neodymium Magnet", _db.upgrades.magnet, _save.magnetLevel, () =>
                {
                    int cost = _db.upgrades.magnet.GetCost(_save.magnetLevel);
                    if (_save.coins >= cost && _save.magnetLevel < _db.upgrades.magnet.maxLevel)
                    {
                        _save.coins -= cost; _save.magnetLevel++; _save.upgradesBought++;
                        OfflineSaveSystem.Save(_save); _sfx.PlayCoin(); OpenDrawer("upgrades"); RefreshHud();
                    }
                });
                AddUpgradeRow("Braided Kevlar Rope", _db.upgrades.rope, _save.ropeLevel, () =>
                {
                    int cost = _db.upgrades.rope.GetCost(_save.ropeLevel);
                    if (_save.coins >= cost && _save.ropeLevel < _db.upgrades.rope.maxLevel)
                    {
                        _save.coins -= cost; _save.ropeLevel++; _save.upgradesBought++;
                        OfflineSaveSystem.Save(_save); _sfx.PlayCoin(); OpenDrawer("upgrades"); RefreshHud();
                    }
                });
                AddUpgradeRow("Precision Crank Reel", _db.upgrades.reel, _save.reelLevel, () =>
                {
                    int cost = _db.upgrades.reel.GetCost(_save.reelLevel);
                    if (_save.coins >= cost && _save.reelLevel < _db.upgrades.reel.maxLevel)
                    {
                        _save.coins -= cost; _save.reelLevel++; _save.upgradesBought++;
                        OfflineSaveSystem.Save(_save); _sfx.PlayCoin(); OpenDrawer("upgrades"); RefreshHud();
                    }
                });
            }
            else if (mode == "book")
            {
                _drawerTitle.text = $"Collection Book ({_save.discoveredIds.Count}/10)";
                foreach (var item in _db.items)
                {
                    bool found = _save.discoveredIds.Contains(item.id);
                    string line = found
                        ? $"{item.name} ({item.rarity}) · {item.weightKg:0.0}kg · Caught {_save.GetCatchCount(item.id)}x"
                        : $"??? ({item.rarity}) · {item.minDepthM:0.0}-{item.maxDepthM:0.0}m";
                    AddInfoCard(line, found ? new Color(0.95f, 0.99f, 1f) : new Color(0.92f, 0.94f, 0.96f));
                }
            }
            else if (mode == "daily")
            {
                _drawerTitle.text = "Daily Reward & Mission";
                string today = OfflineSaveSystem.TodayYmd;
                bool canDaily = _save.lastDailyClaimDate != today;
                var step = _db.dailyRewards[_save.dailyStreak % _db.dailyRewards.Count];
                AddActionCard($"7-Day Streak: Day {step.day} (+{step.coins} Coins)", canDaily ? "Claim Reward" : "Claimed Today", canDaily, () =>
                {
                    _save.coins += step.coins; _save.dailyStreak++; _save.lastDailyClaimDate = today;
                    OfflineSaveSystem.Save(_save); _sfx.PlayCatch(); OpenDrawer("daily"); RefreshHud();
                });

                var m = _db.dailyMissions[_save.dailyMissionIndex % _db.dailyMissions.Count];
                bool canMission = !_save.dailyMissionClaimed && _save.dailyMissionProgress >= m.target;
                AddActionCard($"{m.title} ({_save.dailyMissionProgress}/{m.target})", _save.dailyMissionClaimed ? "Claimed" : $"+{m.rewardCoins} Coins", canMission, () =>
                {
                    _save.coins += m.rewardCoins; _save.dailyMissionClaimed = true;
                    OfflineSaveSystem.Save(_save); _sfx.PlayCatch(); OpenDrawer("daily"); RefreshHud();
                });
            }
        }

        private void BuildCanvasAndScreens()
        {
            var canvasGo = new GameObject("PortraitCanvas");
            var canvas = canvasGo.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080, 1920);
            scaler.matchWidthOrHeight = 0.5f;
            canvasGo.AddComponent<GraphicRaycaster>();

            // HUD
            _hudPanel = CreatePanel(canvasGo.transform, "HUD", Vector2.zero, Vector2.one, Color.clear);
            var topBar = CreatePanel(_hudPanel.transform, "TopBar", new Vector2(0.03f, 0.90f), new Vector2(0.97f, 0.97f), new Color(1f, 0.99f, 0.97f, 0.95f));
            _coinsText = CreateText(topBar.transform, "Coins", "0 Coins", 38, TextAnchor.MiddleLeft, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.04f, 0f), new Vector2(0.45f, 1f));
            _missionText = CreateText(topBar.transform, "Mission", "Catch 5 River Finds", 26, TextAnchor.MiddleRight, new Color(0.055f, 0.455f, 0.565f), new Vector2(0.46f, 0f), new Vector2(0.96f, 1f));

            _tutorialText = CreateText(_hudPanel.transform, "TutorialCue", "↑ CAST", 54, TextAnchor.MiddleCenter, Color.white, new Vector2(0.25f, 0.44f), new Vector2(0.75f, 0.56f));

            // Tension Gauge
            _tensionBox = CreatePanel(_hudPanel.transform, "TensionBox", new Vector2(0.84f, 0.34f), new Vector2(0.95f, 0.68f), new Color(0.03f, 0.20f, 0.27f, 0.88f));
            _tensionStateText = CreateText(_tensionBox.transform, "State", "SAFE", 24, TextAnchor.MiddleCenter, Color.white, new Vector2(0f, 0.85f), new Vector2(1f, 1f));
            var barBg = CreatePanel(_tensionBox.transform, "BarBg", new Vector2(0.25f, 0.14f), new Vector2(0.75f, 0.84f), new Color(0.06f, 0.10f, 0.16f));
            var fillGo = CreatePanel(barBg.transform, "Fill", Vector2.zero, new Vector2(1f, 0.25f), new Color(0.06f, 0.72f, 0.51f));
            _tensionFillRect = fillGo.GetComponent<RectTransform>();
            _tensionFillImg = fillGo.GetComponent<Image>();
            _depthText = CreateText(_tensionBox.transform, "Depth", "0.0m", 24, TextAnchor.MiddleCenter, Color.white, new Vector2(0f, 0f), new Vector2(1f, 0.13f));
            _tensionBox.SetActive(false);

            // Bottom Dock
            _bottomDock = CreatePanel(_hudPanel.transform, "BottomDock", new Vector2(0.03f, 0.02f), new Vector2(0.97f, 0.10f), Color.clear);
            CreateButton(_bottomDock.transform, "Upgrades", new Vector2(0f, 0f), new Vector2(0.32f, 1f), new Color(1f, 0.99f, 0.97f), new Color(0.12f, 0.16f, 0.23f), 32, () => OpenDrawer("upgrades"));
            CreateButton(_bottomDock.transform, "Book", new Vector2(0.34f, 0f), new Vector2(0.66f, 1f), new Color(1f, 0.99f, 0.97f), new Color(0.12f, 0.16f, 0.23f), 32, () => OpenDrawer("book"));
            CreateButton(_bottomDock.transform, "Daily", new Vector2(0.68f, 0f), new Vector2(1f, 1f), new Color(1f, 0.99f, 0.97f), new Color(0.12f, 0.16f, 0.23f), 32, () => OpenDrawer("daily"));
            _hudPanel.SetActive(false);

            // Title Screen
            _titlePanel = CreatePanel(canvasGo.transform, "TitlePanel", Vector2.zero, Vector2.one, Color.clear);
            CreateText(_titlePanel.transform, "Title", "Magnet Fisher", 86, TextAnchor.MiddleCenter, new Color(0.03f, 0.20f, 0.27f), new Vector2(0.1f, 0.75f), new Vector2(0.9f, 0.90f));
            CreateButton(_titlePanel.transform, "Play", new Vector2(0.15f, 0.10f), new Vector2(0.85f, 0.19f), new Color(0.85f, 0.47f, 0.02f), Color.white, 48, () =>
            {
                _inTitle = false;
                _titlePanel.SetActive(false);
                _hudPanel.SetActive(true);
                _reel.ResetToReady();
                RefreshHud();
            });

            // Consent Gate
            _consentPanel = CreatePanel(canvasGo.transform, "ConsentGate", new Vector2(0.08f, 0.28f), new Vector2(0.92f, 0.72f), new Color(1f, 0.99f, 0.97f));
            CreateText(_consentPanel.transform, "CTitle", "Privacy & Ad Preferences", 42, TextAnchor.MiddleCenter, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.06f, 0.74f), new Vector2(0.94f, 0.92f));
            CreateText(_consentPanel.transform, "CBody", "Saves locally on your device for offline play. Optional rewarded videos double sales or save snapped lines (Family-Safe NPA enabled).", 30, TextAnchor.MiddleCenter, new Color(0.28f, 0.33f, 0.41f), new Vector2(0.08f, 0.34f), new Vector2(0.92f, 0.72f));
            CreateButton(_consentPanel.transform, "Agree & Continue", new Vector2(0.1f, 0.10f), new Vector2(0.9f, 0.28f), new Color(0.055f, 0.455f, 0.565f), Color.white, 36, () =>
            {
                _save.consentDecided = true;
                _save.nonPersonalizedAds = true;
                OfflineSaveSystem.Save(_save);
                _consentPanel.SetActive(false);
            });
            _consentPanel.SetActive(!_save.consentDecided);

            // Catch Modal
            _catchModal = CreatePanel(canvasGo.transform, "CatchModal", new Vector2(0.08f, 0.24f), new Vector2(0.92f, 0.76f), new Color(1f, 0.99f, 0.97f));
            _catchMeta = CreateText(_catchModal.transform, "Meta", "", 28, TextAnchor.MiddleCenter, new Color(0.39f, 0.45f, 0.55f), new Vector2(0.06f, 0.80f), new Vector2(0.94f, 0.92f));
            _catchTitle = CreateText(_catchModal.transform, "Name", "", 48, TextAnchor.MiddleCenter, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.06f, 0.66f), new Vector2(0.94f, 0.80f));
            _catchDesc = CreateText(_catchModal.transform, "Desc", "", 30, TextAnchor.MiddleCenter, new Color(0.28f, 0.33f, 0.41f), new Vector2(0.08f, 0.36f), new Vector2(0.92f, 0.64f));
            var sellBtn = CreateButton(_catchModal.transform, "Sell", new Vector2(0.08f, 0.20f), new Vector2(0.92f, 0.33f), new Color(0.055f, 0.455f, 0.565f), Color.white, 34, () => FinalizeSale(1));
            _sellBtnText = sellBtn.GetComponentInChildren<Text>();
            var dblBtn = CreateButton(_catchModal.transform, "Double", new Vector2(0.08f, 0.05f), new Vector2(0.92f, 0.18f), new Color(0.96f, 0.62f, 0.04f), new Color(0.27f, 0.10f, 0.01f), 32, () => _ads.ShowRewarded(_save, () => FinalizeSale(2)));
            _doubleBtnText = dblBtn.GetComponentInChildren<Text>();
            _catchModal.SetActive(false);

            // Snapped Modal
            _snapModal = CreatePanel(canvasGo.transform, "SnapModal", new Vector2(0.08f, 0.30f), new Vector2(0.92f, 0.70f), new Color(1f, 0.99f, 0.97f));
            CreateText(_snapModal.transform, "STitle", "Line Snapped!", 48, TextAnchor.MiddleCenter, new Color(0.88f, 0.11f, 0.28f), new Vector2(0.08f, 0.72f), new Vector2(0.92f, 0.90f));
            _snapBody = CreateText(_snapModal.transform, "SBody", "", 30, TextAnchor.MiddleCenter, new Color(0.28f, 0.33f, 0.41f), new Vector2(0.08f, 0.42f), new Vector2(0.92f, 0.70f));
            _retryAdBtn = CreateButton(_snapModal.transform, "Save Catch (Rewarded Ad)", new Vector2(0.08f, 0.22f), new Vector2(0.92f, 0.36f), new Color(0.96f, 0.62f, 0.04f), new Color(0.27f, 0.10f, 0.01f), 30, () =>
            {
                _retryUsedThisCast = true;
                _ads.ShowRewarded(_save, () => { _snapModal.SetActive(false); _reel.RetryFromSnap(); });
            });
            CreateButton(_snapModal.transform, "Back to Dock", new Vector2(0.08f, 0.06f), new Vector2(0.92f, 0.19f), new Color(0.89f, 0.91f, 0.94f), new Color(0.12f, 0.16f, 0.23f), 30, () =>
            {
                _snapModal.SetActive(false);
                _reel.ResetToReady();
            });
            _snapModal.SetActive(false);

            // Drawer Modal
            _drawerModal = CreatePanel(canvasGo.transform, "DrawerModal", new Vector2(0.04f, 0.12f), new Vector2(0.96f, 0.88f), new Color(1f, 0.99f, 0.97f));
            _drawerTitle = CreateText(_drawerModal.transform, "DTitle", "", 40, TextAnchor.MiddleLeft, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.05f, 0.89f), new Vector2(0.78f, 0.98f));
            CreateButton(_drawerModal.transform, "X", new Vector2(0.82f, 0.90f), new Vector2(0.96f, 0.97f), new Color(0.92f, 0.94f, 0.96f), new Color(0.12f, 0.16f, 0.23f), 34, () =>
            {
                _drawerModal.SetActive(false);
                _reel.SetModalOpen(false);
            });
            var contentPanel = CreatePanel(_drawerModal.transform, "Content", new Vector2(0.04f, 0.04f), new Vector2(0.96f, 0.87f), Color.clear);
            var vlg = contentPanel.AddComponent<VerticalLayoutGroup>();
            vlg.spacing = 14f;
            vlg.childForceExpandWidth = true;
            vlg.childForceExpandHeight = false;
            _drawerContent = contentPanel.transform;
            _drawerModal.SetActive(false);
        }

        private void AddUpgradeRow(string label, UpgradeTrackConfig cfg, int level, Action onBuy)
        {
            bool maxed = level >= cfg.maxLevel;
            int cost = cfg.GetCost(level);
            AddActionCard($"{label} Lv.{level} ({cfg.GetStat(level):0.0} {cfg.statUnit})", maxed ? "Maxed" : $"{cost} Coins", !maxed && _save.coins >= cost, onBuy);
        }

        private void AddInfoCard(string text, Color bg)
        {
            var card = new GameObject("Card", typeof(RectTransform), typeof(Image), typeof(LayoutElement));
            card.transform.SetParent(_drawerContent, false);
            card.GetComponent<Image>().color = bg;
            card.GetComponent<LayoutElement>().preferredHeight = 82f;
            CreateText(card.transform, "Label", text, 26, TextAnchor.MiddleLeft, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.04f, 0f), new Vector2(0.96f, 1f));
        }

        private void AddActionCard(string title, string btnLabel, bool interactable, Action onClick)
        {
            var card = new GameObject("ActionCard", typeof(RectTransform), typeof(Image), typeof(LayoutElement));
            card.transform.SetParent(_drawerContent, false);
            card.GetComponent<Image>().color = Color.white;
            card.GetComponent<LayoutElement>().preferredHeight = 130f;
            CreateText(card.transform, "Title", title, 28, TextAnchor.MiddleLeft, new Color(0.12f, 0.16f, 0.23f), new Vector2(0.04f, 0f), new Vector2(0.64f, 1f));
            var btn = CreateButton(card.transform, btnLabel, new Vector2(0.66f, 0.16f), new Vector2(0.97f, 0.84f),
                interactable ? new Color(0.055f, 0.455f, 0.565f) : new Color(0.85f, 0.88f, 0.91f),
                interactable ? Color.white : new Color(0.39f, 0.45f, 0.55f), 26, onClick);
            btn.interactable = interactable;
        }

        private GameObject CreatePanel(Transform parent, string name, Vector2 min, Vector2 max, Color color)
        {
            var go = new GameObject(name, typeof(RectTransform), typeof(Image));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = min;
            rt.anchorMax = max;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            var img = go.GetComponent<Image>();
            img.color = color;
            img.raycastTarget = color.a > 0.01f;
            return go;
        }

        private Text CreateText(Transform parent, string name, string body, int size, TextAnchor align, Color color, Vector2 min, Vector2 max)
        {
            var go = new GameObject(name, typeof(RectTransform), typeof(Text));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = min;
            rt.anchorMax = max;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            var txt = go.GetComponent<Text>();
            txt.font = _font;
            txt.text = body;
            txt.fontSize = size;
            txt.alignment = align;
            txt.color = color;
            txt.raycastTarget = false;
            return txt;
        }

        private Button CreateButton(Transform parent, string label, Vector2 min, Vector2 max, Color bg, Color fg, int size, Action onClick)
        {
            var go = CreatePanel(parent, label, min, max, bg);
            var btn = go.AddComponent<Button>();
            btn.onClick.AddListener(() => onClick?.Invoke());
            CreateText(go.transform, "Text", label, size, TextAnchor.MiddleCenter, fg, Vector2.zero, Vector2.one);
            return btn;
        }
    }
}
