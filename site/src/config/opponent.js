// ======================================================================
// AVATAR DO TREINADOR ADVERSÁRIO (J1 x COMP e J1 x J2)
// ======================================================================
// Modelo gerado por blender/scripts/trainer.py em site/assets/models/arena/treinador.glb
// com 4 partes articuladas (Treinador_Corpo, Treinador_Cabeca, Treinador_BracoL,
// Treinador_BracoR). O material TR_Cor assume a cor do adversário (PLAYERS[id].color).

export const OPPONENT_ACCENT_MATERIAL = "TR_Cor";

export const OPPONENT_MODES = Object.freeze({
  IDLE: "idle",
  THROW: "throw",
  COMMAND: "command",
  CHEER: "cheer",
  DEFEAT: "defeat",
  VICTORY: "victory",
  DEFEAT_FINAL: "defeat-final",
});

// Duração (s) das ações temporárias; VICTORY e DEFEAT_FINAL ficam até o reset.
export const OPPONENT_ACTION_DURATION = Object.freeze({
  [OPPONENT_MODES.THROW]: 0.75,
  [OPPONENT_MODES.COMMAND]: 1.1,
  [OPPONENT_MODES.CHEER]: 1.6,
  [OPPONENT_MODES.DEFEAT]: 1.8,
});

export const OPPONENT_PRIORITY = Object.freeze({
  [OPPONENT_MODES.IDLE]: 0,
  [OPPONENT_MODES.COMMAND]: 1,
  [OPPONENT_MODES.THROW]: 2,
  [OPPONENT_MODES.CHEER]: 2,
  [OPPONENT_MODES.DEFEAT]: 3,
  [OPPONENT_MODES.VICTORY]: 4,
  [OPPONENT_MODES.DEFEAT_FINAL]: 4,
});

// Sincronização de pose no modo J1 x J2 (10 Hz, interpolação suave no receptor).
// eyeHeight = altura dos olhos no modelo treinador.glb (~1,42 m); o avatar é
// escalado para alinhar os olhos com a altura real da câmera do jogador (1,60 m
// no PC ou a altura da cabeça no Quest 3).
export const OPPONENT_SYNC = Object.freeze({
  sendIntervalMs: 100,
  lerpSpeed: 10,
  eyeHeight: 1.423,
  defaultEyeHeight: 1.6,
  minScale: 0.85,
  maxScale: 1.35,
  shoulderHeight: 1.11,
  shoulderHalfWidth: 0.19,
  maxHeadYaw: 0.95,
  maxHeadPitch: 0.55,
});
