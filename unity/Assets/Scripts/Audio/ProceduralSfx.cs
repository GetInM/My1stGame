using UnityEngine;

namespace MagnetFisher.Audio
{
    public class ProceduralSfx : MonoBehaviour
    {
        private const int SampleRate = 22050;
        private AudioSource _source;
        private AudioClip _castClip;
        private AudioClip _splashClip;
        private AudioClip _clinkClip;
        private AudioClip _tickClip;
        private AudioClip _coinClip;
        private AudioClip _catchClip;
        private AudioClip _snapClip;
        private float _lastTickTime;

        public bool Muted { get; set; }

        private void Awake()
        {
            _source = gameObject.AddComponent<AudioSource>();
            _source.playOnAwake = false;
            _castClip = BuildSweep("sfx_cast", 0.18f, 240f, 620f, 0.16f);
            _splashClip = BuildSweep("sfx_splash", 0.17f, 340f, 110f, 0.22f);
            _clinkClip = BuildTonePair("sfx_clink", 0.20f, 980f, 1320f, 0.2f);
            _tickClip = BuildSweep("sfx_tick", 0.032f, 420f, 440f, 0.1f);
            _coinClip = BuildTonePair("sfx_coin", 0.16f, 987.77f, 1318.51f, 0.2f);
            _catchClip = BuildArpeggio("sfx_catch");
            _snapClip = BuildSweep("sfx_snap", 0.24f, 320f, 85f, 0.24f);
        }

        public void PlayCast() { if (!Muted) _source.PlayOneShot(_castClip); }
        public void PlaySplash() { if (!Muted) _source.PlayOneShot(_splashClip); }
        public void PlayClink() { if (!Muted) _source.PlayOneShot(_clinkClip); }
        public void PlayCoin() { if (!Muted) _source.PlayOneShot(_coinClip); }
        public void PlayCatch() { if (!Muted) _source.PlayOneShot(_catchClip); }
        public void PlaySnap() { if (!Muted) _source.PlayOneShot(_snapClip); }

        public void PlayReelTick(float tension)
        {
            if (Muted) return;
            float interval = tension > 0.75f ? 0.07f : 0.11f;
            if (Time.unscaledTime - _lastTickTime < interval) return;
            _lastTickTime = Time.unscaledTime;
            _source.pitch = 0.85f + tension * 0.65f;
            _source.PlayOneShot(_tickClip, 0.35f);
            _source.pitch = 1f;
        }

        private static AudioClip BuildSweep(string name, float duration, float f0, float f1, float amp)
        {
            int count = Mathf.CeilToInt(SampleRate * duration);
            float[] data = new float[count];
            float phase = 0f;
            for (int i = 0; i < count; i++)
            {
                float t = (float)i / count;
                float freq = Mathf.Lerp(f0, f1, t);
                phase += 2f * Mathf.PI * freq / SampleRate;
                data[i] = Mathf.Sin(phase) * amp * (1f - t);
            }
            var clip = AudioClip.Create(name, count, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip BuildTonePair(string name, float duration, float f0, float f1, float amp)
        {
            int count = Mathf.CeilToInt(SampleRate * duration);
            float[] data = new float[count];
            float phase = 0f;
            for (int i = 0; i < count; i++)
            {
                float t = (float)i / count;
                float freq = t < 0.35f ? f0 : f1;
                phase += 2f * Mathf.PI * freq / SampleRate;
                data[i] = Mathf.Sin(phase) * amp * (1f - t);
            }
            var clip = AudioClip.Create(name, count, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip BuildArpeggio(string name)
        {
            float[] notes = { 523.25f, 659.25f, 783.99f, 1046.5f };
            float dur = 0.32f;
            int count = Mathf.CeilToInt(SampleRate * dur);
            float[] data = new float[count];
            float phase = 0f;
            for (int i = 0; i < count; i++)
            {
                float t = (float)i / count;
                int idx = Mathf.Clamp(Mathf.FloorToInt(t * notes.Length), 0, notes.Length - 1);
                phase += 2f * Mathf.PI * notes[idx] / SampleRate;
                data[i] = Mathf.Sin(phase) * 0.22f * (1f - t * 0.8f);
            }
            var clip = AudioClip.Create(name, count, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }
    }
}
