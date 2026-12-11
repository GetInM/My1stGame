using UnityEngine;
using UnityEngine.EventSystems;

namespace MagnetFisher.Gameplay
{
    public class SwipeCastController : MonoBehaviour
    {
        [SerializeField] private float minSwipePixels = 36f;
        private ReelTensionController _reelController;
        private Vector2 _dragStart;
        private float _dragStartTime;
        private bool _trackingSwipe;

        public void Initialize(ReelTensionController reelController)
        {
            _reelController = reelController;
        }

        private void Update()
        {
            if (_reelController == null || _reelController.Phase == FishPhase.ModalPause) return;

            if (Input.GetKeyDown(KeyCode.Space) && _reelController.Phase == FishPhase.Ready)
            {
                _reelController.LaunchCast(0.74f, Random.Range(-0.1f, 0.1f));
                return;
            }
            if (Input.GetKey(KeyCode.Space) && _reelController.Phase == FishPhase.Reeling)
            {
                _reelController.SetHolding(true);
                return;
            }
            if (Input.GetKeyUp(KeyCode.Space))
            {
                _reelController.SetHolding(false);
            }

            if (Input.touchCount > 0)
            {
                Touch t = Input.GetTouch(0);
                if (t.phase == TouchPhase.Began && EventSystem.current != null && EventSystem.current.IsPointerOverGameObject(t.fingerId))
                {
                    return;
                }
                HandlePointer(
                    t.phase == TouchPhase.Began,
                    t.phase == TouchPhase.Moved || t.phase == TouchPhase.Stationary,
                    t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled,
                    t.position
                );
            }
            else
            {
                if (Input.GetMouseButtonDown(0) && EventSystem.current != null && EventSystem.current.IsPointerOverGameObject())
                {
                    return;
                }
                HandlePointer(
                    Input.GetMouseButtonDown(0),
                    Input.GetMouseButton(0),
                    Input.GetMouseButtonUp(0),
                    Input.mousePosition
                );
            }
        }

        private void HandlePointer(bool began, bool held, bool ended, Vector2 pos)
        {
            if (_reelController.Phase == FishPhase.Ready)
            {
                if (began)
                {
                    _dragStart = pos;
                    _dragStartTime = Time.unscaledTime;
                    _trackingSwipe = true;
                }
                else if (ended && _trackingSwipe)
                {
                    _trackingSwipe = false;
                    float dy = pos.y - _dragStart.y;
                    if (dy >= minSwipePixels)
                    {
                        float elapsed = Mathf.Max(0.05f, Time.unscaledTime - _dragStartTime);
                        float velocity = dy / elapsed;
                        float ratio = Mathf.Clamp((dy - 36f) / 260f * 0.55f + (velocity - 160f) / 1400f * 0.45f, 0.28f, 1f);
                        float aimX = Mathf.Clamp((pos.x - _dragStart.x) / Screen.width, -0.28f, 0.28f);
                        _reelController.LaunchCast(ratio, aimX);
                    }
                }
            }
            else if (_reelController.Phase == FishPhase.Sinking || _reelController.Phase == FishPhase.Reeling)
            {
                _reelController.SetHolding(held);
            }
        }
    }
}
