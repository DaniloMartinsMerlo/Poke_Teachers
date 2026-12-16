import { SOUNDS } from "../config/sounds.js";

const TEACHER_CRY = Object.freeze({
  Rodinha: "cry-rodinha",
  Murilo: "cry-murilo",
  Fabi: "cry-fabi",
  Andre: "cry-andre",
  Nicola: "cry-nicola",
  Michele: "cry-michele",
});

// Som próprio de quem leva o golpe (além do impacto genérico), por professor.
const TEACHER_HURT = Object.freeze({
  Andre: "hurt-andre",
});

export function cryForTeacher(name) {
  return TEACHER_CRY[name] || null;
}

export function hurtForTeacher(name) {
  return TEACHER_HURT[name] || null;
}

/**
 * Sons correspondentes a uma ação aplicada no turno. Golpes padrão não
 * usam seus áudios próprios; o impacto genérico continua sendo reproduzido.
 */
export function soundsForTurnAction(detail) {
  if (detail.kind === "powerup") {
    return [{
      id: detail.healed !== undefined ? "heal" : "boost",
      source: "actor",
    }];
  }
  if (detail.kind !== "attack") {
    return [];
  }

  const soundId = detail.id === "capturar" && detail.ppLeft === 0
    ? "capturar-filho"
    : detail.id;
  const attackSound = SOUNDS[soundId];
  const sounds = attackSound?.prof === detail.actorName
    ? [{ id: soundId, source: "actor" }]
    : [];
  if (detail.missed) {
    sounds.push({ id: "miss", source: "actor" });
    return sounds;
  }

  sounds.push({ id: "hit", source: "target" });
  const hurt = hurtForTeacher(detail.targetName);
  if (hurt && !detail.fainted) {
    sounds.push({ id: hurt, source: "target" });
  }
  if (detail.multiplier > 1) {
    sounds.push({ id: "super-effective", source: "target" });
  } else if (detail.multiplier < 1) {
    sounds.push({ id: "not-effective", source: "target" });
  }
  if (detail.fainted) {
    sounds.push({ id: "faint", source: "target" });
  }
  return sounds;
}
