export const DEFAULT_AUDIO_SETTINGS = Object.freeze({
  musicVolume: 1,
  effectsVolume: 1,
  muted: false,
});

export const AUDIO_VOLUME_STEP = 0.1;

const clamp = (value) => Math.min(1, Math.max(0, value));

export function normalizeAudioSettings(settings = {}) {
  const volume = (value, fallback) => typeof value === "number" && Number.isFinite(value)
    ? clamp(value)
    : fallback;

  return {
    musicVolume: volume(settings.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    effectsVolume: volume(settings.effectsVolume, DEFAULT_AUDIO_SETTINGS.effectsVolume),
    muted: typeof settings.muted === "boolean" ? settings.muted : DEFAULT_AUDIO_SETTINGS.muted,
  };
}

export function adjustAudioVolume(settings, channel, delta) {
  const key = channel === "music" ? "musicVolume" : channel === "effects" ? "effectsVolume" : null;
  if (!key) throw new RangeError(`Canal de audio desconhecido: ${channel}`);
  if (!Number.isFinite(delta)) throw new TypeError("O ajuste de volume precisa ser numerico.");

  const normalized = normalizeAudioSettings(settings);
  const next = Math.round((normalized[key] + delta) * 100) / 100;
  return { ...normalized, [key]: clamp(next) };
}
