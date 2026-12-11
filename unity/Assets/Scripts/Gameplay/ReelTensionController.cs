using System;
using System.Collections.Generic;
using UnityEngine;
using MagnetFisher.Core;
using MagnetFisher.Data;
using MagnetFisher.Audio;

namespace MagnetFisher.Gameplay
{
    public enum FishPhase
    {
        Ready,
        Casting,
        Sinking,
        Reeling,
        ModalPause
    }

    public class ReelTensionController : MonoBehaviour
    {
        public event Action<CollectibleItemConfig, float> OnCatchLanded;
        public event Action<CollectibleItemConfig, float> OnLineSnapped;
        public event Action<FishPhase> OnPhaseChanged;
        public event Action<string> OnTutorialCueChanged;

        private BalanceDatabase _db;
        private PlayerSaveData _save;
        private ProceduralSfx _sfx;

        private FishPhase _phase = FishPhase.Ready;
        private CollectibleItemConfig _hookedItem;
        private float _castProgress;
        private float _depthM;
        private float _targetDepthM;
        private float _tension;
        private bool _isHolding;
        private float _struggleTimer = 2f;
        private float _struggleRemaining;
        private float _aimOffsetX;
        private string _tutorialCue = "CAST";

        public FishPhase Phase => _phase;
        public float NormalizedTension => _tension;
        public float CurrentDepthM => _depthM;
        public float TargetDepthM => _targetDepthM;
        public float CastProgress => _castProgress;
        public float AimOffsetX => _aimOffsetX;
        public bool IsHolding => _isHolding;
        public bool IsStruggling => _struggleRemaining > 0f;
        public CollectibleItemConfig HookedItem => _hookedItem;
        public string TutorialCue => _tutorialCue;

        public void Initialize(BalanceDatabase db, PlayerSaveData save, ProceduralSfx sfx)
        {
            _db = db;
            _save = save;
            _sfx = sfx;
            SetPhase(FishPhase.Ready);
            _tutorialCue = save.tutorialDone ? "DONE" : "CAST";
        }

        public void SetHolding(bool holding) => _isHolding = holding;

        public void SetModalOpen(bool open)
        {
            if (open) SetPhase(FishPhase.ModalPause);
            else SetPhase(FishPhase.Ready);
        }

        public void LaunchCast(float powerRatio, float aimOffsetX)
        {
            if (_phase != FishPhase.Ready || _db == null || _save == null) return;
            var river = _db.GetRiver(_save.currentRiverId);
            float maxRope = _db.upgrades.rope.GetStat(_save.ropeLevel);
            float effectiveMax = Mathf.Min(river.maxDepthMeters, maxRope);

            _aimOffsetX = Mathf.Clamp(aimOffsetX, -0.28f, 0.28f);
            _targetDepthM = Mathf.Clamp(effectiveMax * (0.42f + powerRatio * 0.54f), 1.5f, effectiveMax);
            _castProgress = 0f;
            _depthM = 0f;
            _tension = 0f;
            _hookedItem = null;
            _isHolding = false;
            _struggleRemaining = 0f;
            _struggleTimer = _save.tutorialDone ? 1.9f : 1.1f;

            _sfx?.PlayCast();
            if (!_save.tutorialDone)
            {
                _tutorialCue = "HOLD";
                OnTutorialCueChanged?.Invoke(_tutorialCue);
            }
            SetPhase(FishPhase.Casting);
        }

        public void RetryFromSnap()
        {
            if (_hookedItem == null) return;
            _tension = 0.28f;
            _struggleRemaining = 0f;
            _struggleTimer = 2.2f;
            _isHolding = false;
            SetPhase(FishPhase.Reeling);
        }

        public void ResetToReady()
        {
            _hookedItem = null;
            _tension = 0f;
            _depthM = 0f;
            _isHolding = false;
            SetPhase(FishPhase.Ready);
        }

        private void Update()
        {
            if (_db == null || _save == null) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);

            if (_phase == FishPhase.Casting)
            {
                _castProgress += dt * 2.15f;
                if (_castProgress >= 1f)
                {
                    _castProgress = 1f;
                    _sfx?.PlaySplash();
                    SetPhase(FishPhase.Sinking);
                }
            }
            else if (_phase == FishPhase.Sinking)
            {
                float sinkRate = _isHolding ? 5.6f : 4.1f;
                _depthM = Mathf.Min(_targetDepthM, _depthM + sinkRate * dt);
                if (_depthM >= _targetDepthM * 0.94f)
                {
                    _hookedItem = PickItemForDepth(_depthM);
                    _tension = 0.22f;
                    _sfx?.PlayClink();
                    SetPhase(FishPhase.Reeling);
                }
            }
            else if (_phase == FishPhase.Reeling && _hookedItem != null)
            {
                if (_struggleRemaining > 0f) _struggleRemaining = Mathf.Max(0f, _struggleRemaining - dt);
                else if ((_struggleTimer -= dt) <= 0f)
                {
                    _struggleRemaining = _db.tension.struggleDurationSec;
                    _struggleTimer = UnityEngine.Random.Range(_db.tension.struggleIntervalMinSec, _db.tension.struggleIntervalMaxSec);
                }

                bool struggling = _struggleRemaining > 0f;
                float snapResist = 1f + (_save.ropeLevel - 1) * _db.upgrades.rope.snapResistancePerLevel;
                float reelSpeed = _db.upgrades.reel.GetStat(_save.reelLevel);
                float coolMult = 1f + (_save.reelLevel - 1) * _db.upgrades.reel.coolBonusPerLevel;

                if (_isHolding)
                {
                    float rise = (_db.tension.baseHoldRiseRate * _hookedItem.pullResistance * (struggling ? 1.85f : 1f)) / snapResist;
                    _tension = Mathf.Min(1f, _tension + rise * dt);
                    float speed = reelSpeed * (_tension > _db.tension.dangerThreshold ? 0.72f : 1f) * (struggling ? 0.55f : 1f);
                    _depthM = Mathf.Max(0f, _depthM - speed * dt);
                    _sfx?.PlayReelTick(_tension);
                }
                else
                {
                    _tension = Mathf.Max(0f, _tension - _db.tension.releaseCoolRate * coolMult * dt);
                    if (struggling) _depthM = Mathf.Min(_targetDepthM, _depthM + 0.4f * dt);
                }

                if (!_save.tutorialDone)
                {
                    if (_tutorialCue == "HOLD" && _isHolding && _tension >= 0.56f)
                    {
                        _tutorialCue = "EASE";
                        OnTutorialCueChanged?.Invoke(_tutorialCue);
                    }
                    else if (_tutorialCue == "EASE" && !_isHolding && _tension <= 0.42f)
                    {
                        _tutorialCue = "DONE";
                        _save.tutorialDone = true;
                        OnTutorialCueChanged?.Invoke(_tutorialCue);
                    }
                }

                if (_tension >= 0.999f)
                {
                    _isHolding = false;
                    _sfx?.PlaySnap();
                    SetPhase(FishPhase.ModalPause);
                    OnLineSnapped?.Invoke(_hookedItem, _depthM);
                }
                else if (_depthM <= 0.05f)
                {
                    _isHolding = false;
                    _sfx?.PlayCatch();
                    SetPhase(FishPhase.ModalPause);
                    OnCatchLanded?.Invoke(_hookedItem, _targetDepthM);
                }
            }
        }

        private CollectibleItemConfig PickItemForDepth(float depthM)
        {
            var riverItems = _db.GetRiverItems(_save.currentRiverId);
            if (!_save.tutorialDone)
            {
                var tin = riverItems.Find(i => i.id == "tin_can");
                if (tin != null) return tin;
            }

            float maxWeight = _db.upgrades.magnet.GetStat(_save.magnetLevel);
            List<CollectibleItemConfig> pool = riverItems.FindAll(i =>
                i.weightKg <= maxWeight && depthM >= i.minDepthM - 1f && depthM <= i.maxDepthM + 1f);
            if (pool.Count == 0) pool = riverItems.FindAll(i => i.weightKg <= maxWeight);
            if (pool.Count == 0) pool = riverItems;

            float totalWeight = 0f;
            foreach (var item in pool) totalWeight += item.spawnWeight;
            float roll = UnityEngine.Random.Range(0f, totalWeight);
            foreach (var item in pool)
            {
                roll -= item.spawnWeight;
                if (roll <= 0f) return item;
            }
            return pool[pool.Count - 1];
        }

        public (int bonusCoins, CollectibleItemConfig bonusItem) RollMysteryCrateBonus()
        {
            int bonusCoins = UnityEngine.Random.Range(35, 76);
            var candidates = _db.GetRiverItems(_save.currentRiverId).FindAll(i => !i.isMysteryCrate);
            var undiscovered = candidates.FindAll(i => !_save.discoveredIds.Contains(i.id));
            var pool = (undiscovered.Count > 0 && UnityEngine.Random.value < 0.78f) ? undiscovered : candidates;
            var picked = pool[UnityEngine.Random.Range(0, pool.Count)];
            return (bonusCoins, picked);
        }

        private void SetPhase(FishPhase next)
        {
            _phase = next;
            OnPhaseChanged?.Invoke(next);
        }
    }
}
