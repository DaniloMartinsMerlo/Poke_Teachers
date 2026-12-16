// Regras puras do avatar do treinador adversário:
// - Máquina de estado das ações padrão (J1 x COMP e fallback no J1 x J2 em PC).
// - Cálculo de pose articulada (corpo, cabeça e braços).
// - Conversão da posição das mãos em VR para ângulos dos braços (J1 x J2).
// Sem A-Frame/THREE/DOM — 100% testável no Node.

import {
  OPPONENT_ACTION_DURATION,
  OPPONENT_MODES,
  OPPONENT_PRIORITY,
} from "../config/opponent.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createOpponentState() {
  return {
    mode: OPPONENT_MODES.IDLE,
    elapsed: 0,
    duration: 0,
    time: 0,
  };
}

/** Dispara uma ação do treinador respeitando prioridades. */
export function triggerOpponentAction(state, mode) {
  if (!mode || !(mode in OPPONENT_PRIORITY)) return state;
  if (mode === OPPONENT_MODES.IDLE) {
    return { ...state, mode: OPPONENT_MODES.IDLE, elapsed: 0, duration: 0 };
  }
  const currentPrio = OPPONENT_PRIORITY[state.mode] ?? 0;
  const nextPrio = OPPONENT_PRIORITY[mode];
  if (nextPrio < currentPrio) return state;
  return {
    ...state,
    mode,
    elapsed: 0,
    duration: OPPONENT_ACTION_DURATION[mode] ?? 0,
  };
}

/** Avança o relógio do avatar em `dt` segundos e encerra ações temporárias. */
export function stepOpponentState(state, dt) {
  const delta = Math.max(0, dt || 0);
  const time = state.time + delta;
  const elapsed = state.elapsed + delta;
  if (state.duration > 0 && elapsed >= state.duration) {
    return { mode: OPPONENT_MODES.IDLE, elapsed: 0, duration: 0, time };
  }
  return { ...state, elapsed, time };
}

/**
 * Pose articulada padrão do treinador adversário para cada ação (em radianos/m).
 * Eixos no glTF (+Z frente, +Y cima, +X esquerda).
 */
export function opponentActionPose(state) {
  const t = state.time;
  const mode = state.mode;
  const u = state.duration > 0 ? clamp(state.elapsed / state.duration, 0, 1) : 0;

  if (mode === OPPONENT_MODES.THROW) {
    // Dispara junto com a saída da bola: lançamento imediato para frente → retorno suave
    const whip = u < 0.35 ? u / 0.35 : 1;
    const recover = u >= 0.45 ? (u - 0.45) / 0.55 : 0;
    const rightPitch = u < 0.35
      ? -2.35 + 1.85 * whip
      : -0.5 * (1 - recover);
    const twist = u < 0.35
      ? -0.25 + 0.55 * whip
      : 0.3 * (1 - recover);
    return {
      jumpY: u < 0.35 ? Math.sin(whip * Math.PI) * 0.08 : 0,
      bodyPitch: 0.16 * (1 - recover),
      bodyYaw: twist,
      headPitch: -0.05 * (1 - recover),
      headYaw: -twist * 0.5,
      leftArmPitch: -0.45 * (1 - recover),
      leftArmRoll: 0.25 * (1 - recover),
      rightArmPitch: rightPitch,
      rightArmRoll: -0.22 * (1 - recover),
    };
  }

  if (mode === OPPONENT_MODES.COMMAND) {
    // Gesto de comando: aponta o braço direito para frente dando ordem ao PokeProf
    const env = Math.sin(u * Math.PI);
    return {
      jumpY: 0.02 * env,
      bodyPitch: 0.1 * env,
      bodyYaw: 0.14 * env,
      headPitch: 0.06 * Math.sin(u * Math.PI * 2),
      headYaw: -0.1 * env,
      leftArmPitch: -0.2 * env,
      leftArmRoll: 0.12,
      rightArmPitch: -1.55 * env,
      rightArmRoll: -0.15 * env,
    };
  }

  if (mode === OPPONENT_MODES.CHEER || mode === OPPONENT_MODES.VICTORY) {
    const fade = mode === OPPONENT_MODES.CHEER && state.duration > 0
      ? Math.min(1, (state.duration - state.elapsed) / 0.35)
      : 1;
    const jump = Math.abs(Math.sin(t * 6.5)) * (mode === OPPONENT_MODES.VICTORY ? 0.28 : 0.2) * fade;
    const pump = Math.sin(t * 11) * 0.3 * fade;
    return {
      jumpY: jump,
      bodyPitch: 0.08 * fade,
      bodyYaw: Math.sin(t * 4.5) * 0.16 * fade,
      headPitch: -0.12 * fade,
      headYaw: Math.sin(t * 5) * 0.14 * fade,
      leftArmPitch: (-2.65 + pump) * fade,
      leftArmRoll: 0.45 * fade,
      rightArmPitch: (-2.65 - pump) * fade,
      rightArmRoll: -0.45 * fade,
    };
  }

  if (mode === OPPONENT_MODES.DEFEAT || mode === OPPONENT_MODES.DEFEAT_FINAL) {
    const fade = mode === OPPONENT_MODES.DEFEAT && state.duration > 0
      ? Math.min(1, (state.duration - state.elapsed) / 0.4)
      : 1;
    return {
      jumpY: 0,
      bodyPitch: 0.18 * fade,
      bodyYaw: 0,
      headPitch: 0.24 * fade,
      headYaw: Math.sin(t * 5.5) * 0.28 * fade,
      leftArmPitch: -1.9 * fade,
      leftArmRoll: -0.2 * fade,
      rightArmPitch: -1.9 * fade,
      rightArmRoll: 0.2 * fade,
    };
  }

  // IDLE: postura de treinador respirando e acompanhando a quadra
  return {
    jumpY: Math.max(0, Math.sin(t * 2.0)) * 0.02,
    bodyPitch: Math.sin(t * 1.1) * 0.025,
    bodyYaw: Math.sin(t * 0.8) * 0.07,
    headPitch: Math.sin(t * 1.3) * 0.04,
    headYaw: Math.sin(t * 0.7) * 0.18,
    leftArmPitch: -0.12 + Math.sin(t * 1.6) * 0.08,
    leftArmRoll: 0.1,
    rightArmPitch: -0.12 - Math.sin(t * 1.6) * 0.08,
    rightArmRoll: -0.1,
  };
}

/** Interpolação angular pelo caminho mais curto (radianos). */
export function smoothAngle(current, target, alpha) {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * clamp(alpha, 0, 1);
}

/**
 * Converte a posição de mundo de uma mão (em VR) relativa ao ombro e ao yaw
 * do corpo do avatar (+Z frente) em ângulos `{ pitch, roll }` do braço.
 */
export function handTargetToArmAngles(shoulder, hand, bodyYaw) {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const dz = hand.z - shoulder.z;
  const c = Math.cos(bodyYaw);
  const s = Math.sin(bodyYaw);
  const lx = dx * c - dz * s;
  const ly = dy;
  const lz = dx * s + dz * c;
  const pitch = clamp(-Math.atan2(lz, -ly), -2.95, 1.0);
  const roll = clamp(Math.atan2(lx, Math.hypot(ly, lz)), -1.25, 1.25);
  return { pitch, roll };
}

/**
 * Ciclo de caminhada (pernas alternadas, balanço natural dos braços e leve
 * subida do corpo a cada passo), proporcional à intensidade `walkBlend` (0–1).
 */
export function walkCyclePose(phase, blend) {
  const b = clamp(blend || 0, 0, 1);
  if (b === 0) {
    return { leftLegPitch: 0, rightLegPitch: 0, leftArmSwing: 0, rightArmSwing: 0, bobY: 0 };
  }
  const swing = Math.sin(phase);
  return {
    leftLegPitch: swing * 0.62 * b,
    rightLegPitch: -swing * 0.62 * b,
    leftArmSwing: -swing * 0.36 * b,
    rightArmSwing: swing * 0.36 * b,
    bobY: Math.abs(swing) * 0.045 * b,
  };
}
