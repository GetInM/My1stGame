using UnityEngine;
using MagnetFisher.Gameplay;
using MagnetFisher.Data;

namespace MagnetFisher.Gameplay
{
    public class RiverSceneRenderer : MonoBehaviour
    {
        private ReelTensionController _reel;
        private BalanceDatabase _db;
        private Transform _magnetRoot;
        private Transform _hookedBadge;
        private SpriteRenderer _hookedRenderer;
        private LineRenderer _ropeLine;
        private Sprite _pixelSprite;
        private Sprite _circleSprite;

        private const float WaterlineY = 1.9f;
        private const float RiverbedY = -4.5f;
        private readonly Vector3 _dockTip = new Vector3(-0.35f, 2.35f, 0f);

        public void Initialize(ReelTensionController reel, BalanceDatabase db)
        {
            _reel = reel;
            _db = db;
            BuildTextures();
            BuildBackdrop();
            BuildMagnetAndRope();
        }

        private void BuildTextures()
        {
            var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false);
            tex.SetPixels(new[] { Color.white, Color.white, Color.white, Color.white });
            tex.Apply();
            _pixelSprite = Sprite.Create(tex, new Rect(0, 0, 2, 2), new Vector2(0.5f, 0.5f), 2f);

            int size = 64;
            var cTex = new Texture2D(size, size, TextureFormat.RGBA32, false);
            float r = size * 0.48f;
            Vector2 center = new Vector2(size * 0.5f, size * 0.5f);
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float d = Vector2.Distance(new Vector2(x, y), center);
                    cTex.SetPixel(x, y, d <= r ? Color.white : Color.clear);
                }
            }
            cTex.Apply();
            _circleSprite = Sprite.Create(cTex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), size);
        }

        private GameObject CreateRect(string name, Vector3 pos, Vector2 scale, Color color, int order)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform);
            go.transform.position = pos;
            go.transform.localScale = new Vector3(scale.x, scale.y, 1f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = _pixelSprite;
            sr.color = color;
            sr.sortingOrder = order;
            return go;
        }

        private GameObject CreateCircle(string name, Vector3 pos, float diameter, Color color, int order)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform);
            go.transform.position = pos;
            go.transform.localScale = new Vector3(diameter, diameter, 1f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = _circleSprite;
            sr.color = color;
            sr.sortingOrder = order;
            return go;
        }

        private void BuildBackdrop()
        {
            // Sky & Sun
            CreateRect("Sky", new Vector3(0f, 3.6f, 0f), new Vector2(12f, 3.6f), new Color(0.73f, 0.90f, 0.99f), -10);
            CreateCircle("SunGlow", new Vector3(1.8f, 3.9f, 0f), 1.3f, new Color(0.99f, 0.94f, 0.54f, 0.55f), -9);
            CreateCircle("SunCore", new Vector3(1.8f, 3.9f, 0f), 0.85f, new Color(0.99f, 0.94f, 0.54f), -8);

            // Grassy Hill & Water
            CreateRect("BankHill", new Vector3(0f, 2.05f, 0f), new Vector2(12f, 0.5f), new Color(0.40f, 0.64f, 0.05f), -6);
            CreateRect("WaterTop", new Vector3(0f, 0.4f, 0f), new Vector2(12f, 3.0f), new Color(0.055f, 0.455f, 0.565f), -5);
            CreateRect("WaterDeep", new Vector3(0f, -2.8f, 0f), new Vector2(12f, 4.0f), new Color(0.031f, 0.20f, 0.267f), -5);
            CreateRect("WaterSurfaceLine", new Vector3(0f, WaterlineY, 0f), new Vector2(12f, 0.06f), new Color(1f, 1f, 1f, 0.72f), -3);
            CreateRect("Riverbed", new Vector3(0f, -4.85f, 0f), new Vector2(12f, 0.7f), new Color(0.20f, 0.25f, 0.33f), -4);

            // Wooden Dock & Cheerful Fisher
            CreateRect("DockPostL", new Vector3(-1.8f, 2.0f, 0f), new Vector2(0.18f, 0.7f), new Color(0.47f, 0.21f, 0.06f), -2);
            CreateRect("DockPostR", new Vector3(-0.55f, 2.0f, 0f), new Vector2(0.18f, 0.7f), new Color(0.47f, 0.21f, 0.06f), -2);
            CreateRect("DockPlank", new Vector3(-1.35f, 2.35f, 0f), new Vector2(2.2f, 0.24f), new Color(0.71f, 0.33f, 0.04f), -1);

            CreateRect("FisherShirt", new Vector3(-0.85f, 2.65f, 0f), new Vector2(0.28f, 0.36f), new Color(0.01f, 0.52f, 0.78f), 0);
            CreateCircle("FisherHead", new Vector3(-0.85f, 2.95f, 0f), 0.26f, new Color(0.99f, 0.90f, 0.54f), 1);
            CreateRect("FisherHat", new Vector3(-0.85f, 3.07f, 0f), new Vector2(0.45f, 0.09f), new Color(0.85f, 0.47f, 0.02f), 2);
        }

        private void BuildMagnetAndRope()
        {
            _magnetRoot = new GameObject("Magnet").transform;
            _magnetRoot.SetParent(transform);
            _magnetRoot.position = _dockTip + new Vector3(0f, -0.45f, 0f);

            var body = CreateRect("MagnetArc", Vector3.zero, new Vector2(0.32f, 0.24f), new Color(0.86f, 0.15f, 0.15f), 4);
            body.transform.SetParent(_magnetRoot, false);
            var tipL = CreateRect("TipL", new Vector3(-0.11f, -0.14f, 0f), new Vector2(0.10f, 0.12f), new Color(0.89f, 0.91f, 0.94f), 4);
            tipL.transform.SetParent(_magnetRoot, false);
            var tipR = CreateRect("TipR", new Vector3(0.11f, -0.14f, 0f), new Vector2(0.10f, 0.12f), new Color(0.89f, 0.91f, 0.94f), 4);
            tipR.transform.SetParent(_magnetRoot, false);

            var hookedGo = CreateCircle("HookedBadge", new Vector3(0f, -0.34f, 0f), 0.28f, new Color(0.98f, 0.75f, 0.14f), 3);
            hookedGo.transform.SetParent(_magnetRoot, false);
            _hookedBadge = hookedGo.transform;
            _hookedRenderer = hookedGo.GetComponent<SpriteRenderer>();
            _hookedBadge.gameObject.SetActive(false);

            var lineGo = new GameObject("RopeLine");
            lineGo.transform.SetParent(transform);
            _ropeLine = lineGo.AddComponent<LineRenderer>();
            _ropeLine.positionCount = 2;
            _ropeLine.startWidth = 0.035f;
            _ropeLine.endWidth = 0.035f;
            _ropeLine.material = new Material(Shader.Find("Sprites/Default"));
            _ropeLine.sortingOrder = 3;
        }

        private void Update()
        {
            if (_reel == null || _magnetRoot == null) return;

            Vector3 targetPos = _dockTip + new Vector3(0f, -0.45f + Mathf.Sin(Time.time * 2.4f) * 0.06f, 0f);
            float castX = _reel.AimOffsetX * 3.8f;

            if (_reel.Phase == FishPhase.Casting)
            {
                float t = _reel.CastProgress;
                Vector3 end = new Vector3(castX, WaterlineY - 0.1f, 0f);
                targetPos = Vector3.Lerp(_dockTip, end, t) + Vector3.up * Mathf.Sin(t * Mathf.PI) * 1.1f;
            }
            else if (_reel.Phase == FishPhase.Sinking || _reel.Phase == FishPhase.Reeling || _reel.Phase == FishPhase.ModalPause)
            {
                float maxDepth = _db != null ? _db.GetRiver("willow_creek").maxDepthMeters : 14f;
                float norm = Mathf.Clamp01(_reel.CurrentDepthM / maxDepth);
                float y = Mathf.Lerp(WaterlineY - 0.15f, RiverbedY + 0.3f, norm);
                float sway = _reel.IsStruggling ? Mathf.Sin(Time.time * 22f) * 0.08f : Mathf.Sin(Time.time * 2.2f) * 0.04f;
                targetPos = new Vector3(castX + sway, y, 0f);
            }

            _magnetRoot.position = targetPos;
            _hookedBadge.gameObject.SetActive(_reel.Phase == FishPhase.Reeling && _reel.HookedItem != null);
            if (_reel.HookedItem != null)
            {
                _hookedRenderer.color = _reel.HookedItem.isMysteryCrate
                    ? new Color(0.85f, 0.47f, 0.02f)
                    : new Color(0.80f, 0.84f, 0.88f);
            }

            Color ropeColor = Color.white;
            if (_reel.Phase == FishPhase.Reeling)
            {
                ropeColor = _reel.NormalizedTension > 0.75f
                    ? new Color(0.98f, 0.44f, 0.52f)
                    : (_reel.NormalizedTension >= 0.2f ? new Color(0.99f, 0.94f, 0.54f) : Color.white);
            }
            _ropeLine.startColor = ropeColor;
            _ropeLine.endColor = ropeColor;
            _ropeLine.SetPosition(0, _dockTip);
            _ropeLine.SetPosition(1, _magnetRoot.position + Vector3.up * 0.12f);
        }
    }
}
