import { ACTION_KINDS } from "./turn.js";

// Qual animação o modelo de um PokeProf toca em resposta a uma ação do
// turno (detail do evento TURN_ACTION, ver domain/turn.js → performAction).
//
// `player`: dono do PokeProf que está decidindo. `clips`: { attacks, hit,
// faint } (nomes das animações) e `hitDelay` (ms até o alvo reagir: número
// ou função id do golpe → ms).
// Retorna { clip, delay } ou null se ele não deve reagir.
export function reactionFor(detail, player, { attacks = {}, hit, faint, hitDelay = 0 }) {
  if (!detail || detail.kind !== ACTION_KINDS.ATTACK) {
    return null;
  }
  if (detail.player === player) {
    const clip = attacks[detail.id];
    return clip ? { clip, delay: 0 } : null;
  }
  if (detail.target === player && !detail.missed) {
    const delay = typeof hitDelay === "function" ? hitDelay(detail.id) : hitDelay;
    if (detail.fainted) {
      return faint ? { clip: faint, delay } : null;
    }
    return detail.damage > 0 && hit ? { clip: hit, delay } : null;
  }
  return null;
}
