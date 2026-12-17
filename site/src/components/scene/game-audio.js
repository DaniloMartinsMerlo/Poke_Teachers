import { EVENTS } from "../../config/constants.js";
import {
  AUDIO_SETTINGS_STORAGE_KEY, MASTER_VOLUME, SOUND_CHANNELS, SOUNDS, soundSrc,
} from "../../config/sounds.js";
import { GAME_MODES } from "../../config/menu.js";
import { NETWORK_STATES } from "../../config/network.js";
import { normalizeAudioSettings } from "../../domain/audio-settings.js";
import { cryForTeacher, soundsForTurnAction } from "../../domain/sound.js";

const BUTTON_SELECTOR = ".hud-button, .menu-button";
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function readAudioSettings() {
  try {
    const stored = localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    return stored ? normalizeAudioSettings(JSON.parse(stored)) : normalizeAudioSettings();
  } catch (error) {
    console.error("[game-audio] Nao foi possivel ler as configuracoes de audio:", error);
    return normalizeAudioSettings();
  }
}

AFRAME.registerComponent("game-audio", {
  init() {
    this.listener = null;
    this.loader = new THREE.AudioLoader();
    this.buffers = new Map();
    this.playing = new Map();
    this.loops = new Map();
    this.pendingLoops = new Set();
    this.desiredLoops = new Set();
    this.hovered = new WeakSet();
    this.settings = readAudioSettings();
    this.unlocked = false;
    this.roomReady = false;
    this.removed = false;

    this.onUnlock = () => this.unlock();
    this.onCameraSetActive = () => this.attachListener();
    this.onButtonClick = (event) => {
      const button = event.target.closest?.(BUTTON_SELECTOR);
      if (!button) return;
      this.playSound(button.dataset.locked === "true" || button.dataset.soon === "true"
        ? "ui-disabled"
        : "ui-click");
    };
    this.onButtonHover = (event) => {
      const button = event.target.closest?.(BUTTON_SELECTOR);
      if (button && !this.hovered.has(button)) {
        this.hovered.add(button);
        this.playSound("ui-hover");
      }
    };
    this.onButtonLeave = (event) => {
      const button = event.target.closest?.(BUTTON_SELECTOR);
      if (button) this.hovered.delete(button);
    };
    this.onGrabStarted = (event) => this.playSound("ball-grab", { source: event.target });
    this.onBallThrown = ({ detail }) => {
      const speed = Math.hypot(detail.velocity.x, detail.velocity.y, detail.velocity.z);
      this.playSound("ball-throw", {
        source: detail.ball,
        volumeScale: clamp(0.35 + speed / 18, 0.35, 1),
      });
    };
    this.onBallLanded = (event) => {
      const velocity = event.target.components["physics-body"]?.body.velocity;
      const impactSpeed = velocity ? Math.hypot(velocity.x, velocity.y, velocity.z) : 0;
      this.playSound("ball-bounce", {
        source: event.target,
        volumeScale: clamp(impactSpeed / 5, 0.25, 1),
      });
    };
    this.onPokemonReleased = ({ detail }) => {
      this.playSound("ball-open", { source: detail.ball });
      const name = detail.ball.components["pokemon-release"]?.data.name;
      const cry = cryForTeacher(name);
      if (cry) this.playSound(cry, { source: detail.creature });
    };
    this.onPokemonRecalled = ({ detail }) => this.playSound("ball-recall", { source: detail.ball });
    this.onSendOutBlocked = ({ detail }) => this.playSound("ball-blocked", { source: detail.ball });
    this.onTurnAction = ({ detail }) => {
      const battle = this.el.systems?.battle;
      const sourceFor = (role) => {
        const player = role === "actor" ? detail.player : detail.target;
        const ball = battle?.activeBall(player);
        return ball?.components["pokemon-release"]?.creature || ball || null;
      };
      soundsForTurnAction(detail).forEach(({ id, source }) => {
        this.playSound(id, { source: source === "global" ? null : sourceFor(source) });
      });
    };
    this.onGameOver = ({ detail }) => {
      const localPlayer = this.el.systems?.["game-flow"]?.localPlayer();
      this.playSound(detail.winner === localPlayer ? "victory" : "defeat");
    };
    this.onModeChanged = ({ detail }) => {
      this.syncLoops(detail.mode);
    };
    this.onSettingsRequest = () => {
      this.el.emit(EVENTS.AUDIO_SETTINGS_UPDATED, { ...this.settings }, false);
    };
    this.onSettingsChanged = ({ detail }) => this.updateSettings(detail?.patch || {});
    this.onNetworkChanged = ({ detail }) => {
      if (detail.state === NETWORK_STATES.READY && !this.roomReady) {
        this.playSound("room-joined");
      } else if (detail.state === NETWORK_STATES.IDLE && this.roomReady) {
        this.playSound("room-left");
      }
      this.roomReady = detail.state === NETWORK_STATES.READY;
    };

    for (const event of ["click", "pointerdown", "keydown", "enter-vr"]) {
      this.el.addEventListener(event, this.onUnlock, true);
    }
    this.el.addEventListener("click", this.onButtonClick, true);
    for (const event of ["mouseenter", "raycaster-intersected"]) {
      this.el.addEventListener(event, this.onButtonHover, true);
    }
    for (const event of ["mouseleave", "raycaster-intersected-cleared"]) {
      this.el.addEventListener(event, this.onButtonLeave, true);
    }
    this.el.addEventListener(EVENTS.GRAB_STARTED, this.onGrabStarted, true);
    this.el.addEventListener(EVENTS.BALL_THROWN, this.onBallThrown);
    this.el.addEventListener(EVENTS.BALL_LANDED, this.onBallLanded, true);
    this.el.addEventListener(EVENTS.POKEMON_RELEASED, this.onPokemonReleased);
    this.el.addEventListener(EVENTS.POKEMON_RECALLED, this.onPokemonRecalled);
    this.el.addEventListener(EVENTS.SEND_OUT_BLOCKED, this.onSendOutBlocked);
    this.el.addEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    this.el.addEventListener(EVENTS.GAME_OVER, this.onGameOver);
    this.el.addEventListener(EVENTS.GAME_MODE_CHANGED, this.onModeChanged);
    this.el.addEventListener(EVENTS.AUDIO_SETTINGS_REQUEST, this.onSettingsRequest);
    this.el.addEventListener(EVENTS.AUDIO_SETTINGS_CHANGED, this.onSettingsChanged);
    this.el.addEventListener(EVENTS.NETWORK_CHANGED, this.onNetworkChanged);

    this.ensureListener();
    this.syncLoops(this.el.systems?.["game-flow"]?.mode || GAME_MODES.MENU);
  },

  ensureListener() {
    if (!this.listener) {
      this.listener = new THREE.AudioListener();
      this.el.addEventListener("camera-set-active", this.onCameraSetActive, { once: true });
    }
    const camera = this.el.camera;
    if (camera && this.listener.parent !== camera) camera.add(this.listener);
    return this.listener;
  },

  attachListener() {
    const camera = this.el.camera;
    if (camera && this.listener && this.listener.parent !== camera) camera.add(this.listener);
  },

  unlock() {
    this.ensureListener();
    if (this.unlocked) return;
    this.unlocked = true;
    this.listener.context.resume().then(
      () => this.syncLoops(),
      (error) => console.error("[game-audio] Nao foi possivel ativar o audio:", error),
    );
    this.syncLoops();
  },

  loadBuffer(id) {
    if (!this.buffers.has(id)) {
      const entry = SOUNDS[id];
      this.buffers.set(id, new Promise((resolve, reject) => {
        this.loader.load(soundSrc(id), resolve, undefined, (error) => {
          console.error(`[game-audio] Falha ao carregar ${entry.file}:`, error);
          reject(error);
        });
      }));
    }
    return this.buffers.get(id);
  },

  updateSettings(patch) {
    this.settings = normalizeAudioSettings({ ...this.settings, ...patch });
    try {
      localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error("[game-audio] Nao foi possivel salvar as configuracoes de audio:", error);
    }
    for (const [id, audio] of this.loops) {
      audio.setVolume(SOUNDS[id].volume * this.channelVolume(SOUNDS[id]));
    }
    for (const [audio, sound] of this.playing) {
      audio.setVolume(SOUNDS[sound.id].volume * this.channelVolume(SOUNDS[sound.id]) * sound.volumeScale);
    }
    this.el.emit(EVENTS.AUDIO_SETTINGS_UPDATED, { ...this.settings }, false);
  },

  channelVolume(entry) {
    if (this.settings.muted) return 0;
    const channel = entry.channel === SOUND_CHANNELS.MUSIC
      ? this.settings.musicVolume
      : this.settings.effectsVolume;
    return channel * MASTER_VOLUME;
  },

  playSound(id, { source = null, volumeScale = 1, loop = false } = {}) {
    const entry = SOUNDS[id];
    if (!entry || !this.unlocked || this.removed) return;
    if (loop && (this.loops.has(id) || this.pendingLoops.has(id))) return;
    if (loop) this.pendingLoops.add(id);
    this.loadBuffer(id).then((buffer) => {
      if (loop) this.pendingLoops.delete(id);
      if (this.removed || (loop && !this.desiredLoops.has(id))) return;
      const audio = entry.positional && source?.object3D
        ? new THREE.PositionalAudio(this.listener)
        : new THREE.Audio(this.listener);
      audio.setBuffer(buffer);
      audio.setLoop(loop);
      audio.setVolume(entry.volume * this.channelVolume(entry) * volumeScale);
      if (audio.isPositionalAudio) {
        audio.setRefDistance(2.2);
        audio.setRolloffFactor(1.2);
      }
      (entry.positional && source?.object3D ? source.object3D : this.el.object3D).add(audio);
      if (loop) this.loops.set(id, audio);
      else this.playing.set(audio, { id, volumeScale });
      audio.onEnded = () => {
        this.playing.delete(audio);
        audio.parent?.remove(audio);
      };
      audio.play();
    }).catch((error) => {
      if (loop) this.pendingLoops.delete(id);
      console.error(`[game-audio] Nao foi possivel reproduzir ${entry.file}:`, error);
    });
  },

  stopLoop(id) {
    const audio = this.loops.get(id);
    if (!audio) return;
    audio.stop();
    audio.parent?.remove(audio);
    this.loops.delete(id);
  },

  syncLoops(mode = this.el.systems?.["game-flow"]?.mode) {
    const wanted = mode === GAME_MODES.MENU ? ["menu-music"] : [];
    this.desiredLoops = new Set(wanted);
    for (const id of this.loops.keys()) {
      if (!this.desiredLoops.has(id)) this.stopLoop(id);
    }
    if (this.unlocked) {
      wanted.forEach((id) => {
        if (!this.loops.has(id)) this.playSound(id, { loop: true });
      });
    }
  },

  remove() {
    this.removed = true;
    for (const event of ["click", "pointerdown", "keydown", "enter-vr"]) {
      this.el.removeEventListener(event, this.onUnlock, true);
    }
    this.el.removeEventListener("click", this.onButtonClick, true);
    for (const event of ["mouseenter", "raycaster-intersected"]) {
      this.el.removeEventListener(event, this.onButtonHover, true);
    }
    for (const event of ["mouseleave", "raycaster-intersected-cleared"]) {
      this.el.removeEventListener(event, this.onButtonLeave, true);
    }
    this.el.removeEventListener(EVENTS.GRAB_STARTED, this.onGrabStarted, true);
    this.el.removeEventListener(EVENTS.BALL_THROWN, this.onBallThrown);
    this.el.removeEventListener(EVENTS.BALL_LANDED, this.onBallLanded, true);
    this.el.removeEventListener(EVENTS.POKEMON_RELEASED, this.onPokemonReleased);
    this.el.removeEventListener(EVENTS.POKEMON_RECALLED, this.onPokemonRecalled);
    this.el.removeEventListener(EVENTS.SEND_OUT_BLOCKED, this.onSendOutBlocked);
    this.el.removeEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    this.el.removeEventListener(EVENTS.GAME_OVER, this.onGameOver);
    this.el.removeEventListener(EVENTS.GAME_MODE_CHANGED, this.onModeChanged);
    this.el.removeEventListener(EVENTS.AUDIO_SETTINGS_REQUEST, this.onSettingsRequest);
    this.el.removeEventListener(EVENTS.AUDIO_SETTINGS_CHANGED, this.onSettingsChanged);
    this.el.removeEventListener(EVENTS.NETWORK_CHANGED, this.onNetworkChanged);
    this.el.removeEventListener("camera-set-active", this.onCameraSetActive);
    for (const id of this.loops.keys()) this.stopLoop(id);
    for (const audio of this.playing.keys()) {
      audio.stop();
      audio.parent?.remove(audio);
    }
    this.playing.clear();
    this.pendingLoops.clear();
    this.listener?.parent?.remove(this.listener);
  },
});
