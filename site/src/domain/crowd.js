// Regras puras da plateia: distribuição nos degraus da arquibancada, máquina
// de estado das reações aos eventos do jogo e cálculo da pose de cada pessoa.
// Sem A-Frame/THREE/DOM — 100% testável no Node.

import { BLEACHERS } from "../config/arena.js";
import {
  CROWD_ARCHETYPES,
  CROWD_LAYOUT,
  CROWD_MODES,
  CROWD_PRIORITY,
  CROWD_REACTION_DURATION,
  CROWD_SHIRT_PALETTE,
} from "../config/crowd.js";

/** Gerador pseudoaleatório determinístico (LCG) no intervalo [0, 1). */
function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Gera a lista de lugares na arquibancada com diversidade garantida de homens,
 * mulheres e crianças, sem ocupar a escada central e virados para a quadra.
 */
export function buildCrowdSeats(bleachers = BLEACHERS, layout = CROWD_LAYOUT) {
  const rand = createRng(layout.seed);
  const { firstStepX, stepWidth, stepHeights, length } = bleachers;
  const halfLen = length / 2 - layout.edgeMarginZ;
  const wings = [
    [-halfLen, -layout.stairClearHalfZ],
    [layout.stairClearHalfZ, halfLen],
  ];

  // Gera candidatos bem espaçados em cada degrau e ala, com leve variação orgânica.
  const candidates = [];
  for (let row = 0; row < stepHeights.length; row++) {
    const y = stepHeights[row];
    for (const [zMin, zMax] of wings) {
      const slots = Math.floor((zMax - zMin) / layout.minSpacingZ);
      const cell = (zMax - zMin) / Math.max(1, slots);
      for (let s = 0; s < slots; s++) {
        const z = zMin + (s + 0.25 + rand() * 0.5) * cell;
        const fracX = layout.stepOffsetMin + rand() * (layout.stepOffsetMax - layout.stepOffsetMin);
        const x = -(firstStepX + (row + fracX) * stepWidth);
        candidates.push({ row, x, y, z });
      }
    }
  }

  // Embaralha candidatos e separa degraus baixos (para crianças) e todos os degraus.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const total = Math.min(layout.count, candidates.length);
  const byCategory = {
    man: CROWD_ARCHETYPES.filter((a) => a.category === "man"),
    woman: CROWD_ARCHETYPES.filter((a) => a.category === "woman"),
    child: CROWD_ARCHETYPES.filter((a) => a.category === "child"),
  };

  // Proporção equilibrada: ~36% homens, ~36% mulheres, ~28% crianças.
  const childTarget = Math.max(2, Math.round(total * 0.28));
  const manTarget = Math.max(2, Math.round((total - childTarget) / 2));
  const womanTarget = Math.max(2, total - childTarget - manTarget);
  const categories = [
    ...Array(childTarget).fill("child"),
    ...Array(manTarget).fill("man"),
    ...Array(womanTarget).fill("woman"),
  ];

  const used = new Set();
  const pickSpot = (preferLow) => {
    if (preferLow) {
      const lowIdx = candidates.findIndex((c, idx) => !used.has(idx) && c.row <= layout.childMaxRow);
      if (lowIdx !== -1) {
        used.add(lowIdx);
        return candidates[lowIdx];
      }
    }
    const idx = candidates.findIndex((_, i) => !used.has(i));
    used.add(idx);
    return candidates[idx];
  };

  return categories.map((category, index) => {
    const spot = pickSpot(category === "child");
    const pool = byCategory[category];
    const arch = pool[index % pool.length];
    // Virado para a quadra (+X -> yaw +PI/2) com leve giro para o centro (0, 0).
    const lookAngle = Math.atan2(-spot.x, -spot.z);
    const baseYaw = Math.PI / 2;
    const towardCenter = Math.max(-0.32, Math.min(0.32, lookAngle - baseYaw));
    const jitter = (rand() - 0.5) * 0.22;
    return Object.freeze({
      row: spot.row,
      x: Number(spot.x.toFixed(3)),
      y: Number(spot.y.toFixed(3)),
      z: Number(spot.z.toFixed(3)),
      yaw: Number((baseYaw + towardCenter * 0.55 + jitter).toFixed(3)),
      archetype: arch.id,
      category,
      shirtColor: CROWD_SHIRT_PALETTE[Math.floor(rand() * CROWD_SHIRT_PALETTE.length)],
      phase: Number((rand() * Math.PI * 2).toFixed(3)),
      speed: Number((0.85 + rand() * 0.35).toFixed(3)),
      scale: Number((0.94 + rand() * 0.12).toFixed(3)),
    });
  });
}

/** Estado inicial da animação da plateia. */
export function createCrowdState() {
  return {
    mode: CROWD_MODES.IDLE,
    elapsed: 0,
    duration: 0,
    time: 0,
  };
}

/**
 * Decide qual reação disparar a partir de um evento de turno (`turnaction`).
 * Retorna `null` se o evento não gera reação especial.
 */
export function reactionForTurnAction(detail) {
  if (!detail || detail.kind !== "attack" || detail.missed) return null;
  if (detail.fainted) return CROWD_MODES.GASP;
  if (detail.multiplier > 1) return CROWD_MODES.CHEER;
  return null;
}

/**
 * Aplica uma nova reação ao estado respeitando prioridades (VICTORY > GASP > CHEER > IDLE).
 */
export function triggerCrowdReaction(state, mode) {
  if (!mode || !(mode in CROWD_PRIORITY)) return state;
  if (mode === CROWD_MODES.IDLE) {
    return { ...state, mode: CROWD_MODES.IDLE, elapsed: 0, duration: 0 };
  }
  const currentPrio = CROWD_PRIORITY[state.mode] ?? 0;
  const nextPrio = CROWD_PRIORITY[mode];
  if (nextPrio < currentPrio) return state;
  return {
    ...state,
    mode,
    elapsed: 0,
    duration: CROWD_REACTION_DURATION[mode] ?? 0,
  };
}

/** Avança o relógio da plateia em `dt` segundos e encerra reações temporárias. */
export function stepCrowdState(state, dt) {
  const delta = Math.max(0, dt || 0);
  const time = state.time + delta;
  if (state.mode === CROWD_MODES.IDLE || state.mode === CROWD_MODES.VICTORY) {
    return { ...state, time, elapsed: state.elapsed + delta };
  }
  const elapsed = state.elapsed + delta;
  if (state.duration > 0 && elapsed >= state.duration) {
    return { mode: CROWD_MODES.IDLE, elapsed: 0, duration: 0, time };
  }
  return { ...state, elapsed, time };
}

/**
 * Calcula a pose articulada (radianos / metros) de um espectador no instante
 * atual. Os eixos seguem o glTF / Three.js (+Z frente, +Y cima, +X esquerda):
 * - `leftArmPitch` / `rightArmPitch` negativos levantam os braços para frente/cima.
 * - `leftArmRoll` positivo e `rightArmRoll` negativo abrem os braços para fora.
 */
export function spectatorPose(seat, state) {
  const t = state.time * seat.speed + seat.phase;
  const mode = state.mode;

  if (mode === CROWD_MODES.CHEER) {
    // Ataque super efetivo: pulos rápidos e braços erguidos vibrando!
    const fade = state.duration > 0 ? Math.min(1, (state.duration - state.elapsed) / 0.35) : 1;
    const jump = Math.abs(Math.sin(t * 7.5)) * 0.24 * fade;
    const wave = Math.sin(t * 14.0) * 0.25 * fade;
    return {
      jumpY: jump,
      bodyPitch: 0.08 * fade,
      bodyYaw: Math.sin(t * 5.0) * 0.08 * fade,
      headYaw: Math.sin(t * 3.5) * 0.14 * fade,
      headPitch: -0.1 * fade,
      leftArmPitch: (-2.55 + wave) * fade,
      leftArmRoll: (0.42 + wave * 0.4) * fade,
      rightArmPitch: (-2.55 - wave) * fade,
      rightArmRoll: (-0.42 + wave * 0.4) * fade,
    };
  }

  if (mode === CROWD_MODES.GASP) {
    // Derrota / desmaio de pokémon: susto inicial + mãos perto da cabeça + balançar a cabeça.
    const fade = state.duration > 0 ? Math.min(1, (state.duration - state.elapsed) / 0.45) : 1;
    const startle = state.elapsed < 0.35 ? Math.sin((state.elapsed / 0.35) * Math.PI) * 0.14 : 0;
    return {
      jumpY: startle,
      bodyPitch: -0.1 * fade,
      bodyYaw: 0,
      headYaw: Math.sin(t * 7.0) * 0.34 * fade,
      headPitch: 0.14 * fade,
      leftArmPitch: -2.05 * fade,
      leftArmRoll: -0.22 * fade,
      rightArmPitch: -2.05 * fade,
      rightArmRoll: 0.22 * fade,
    };
  }

  if (mode === CROWD_MODES.VICTORY) {
    // Vitória da partida: festa contínua com pulos altos e braços no alto!
    const jump = Math.abs(Math.sin(t * 6.5)) * 0.32;
    const pump = Math.sin(t * 11.0) * 0.35;
    return {
      jumpY: jump,
      bodyPitch: Math.sin(t * 6.5) * 0.09,
      bodyYaw: Math.sin(t * 4.2) * 0.22,
      headYaw: Math.sin(t * 5.5) * 0.2,
      headPitch: -0.14,
      leftArmPitch: -2.75 + pump,
      leftArmRoll: 0.55 + pump * 0.3,
      rightArmPitch: -2.75 - pump,
      rightArmRoll: -0.55 + pump * 0.3,
    };
  }

  // IDLE: movimentação própria natural — balanço leve, cabeça acompanhando o jogo, braços soltos.
  const sway = Math.sin(t * 1.4);
  return {
    jumpY: Math.max(0, Math.sin(t * 2.1)) * 0.025,
    bodyPitch: Math.sin(t * 1.1) * 0.03,
    bodyYaw: sway * 0.06,
    headYaw: Math.sin(t * 0.9 + 0.7) * 0.24,
    headPitch: Math.sin(t * 1.3) * 0.05,
    leftArmPitch: -0.1 + Math.sin(t * 1.7) * 0.12,
    leftArmRoll: 0.08 + Math.sin(t * 1.4) * 0.04,
    rightArmPitch: -0.1 - Math.sin(t * 1.7) * 0.12,
    rightArmRoll: -0.08 - Math.sin(t * 1.4) * 0.04,
  };
}
