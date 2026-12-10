// Navegação do menu de batalha (HUD), sem A-Frame.

import { HUD_ACTIONS as ACTIONS, HUD_PAGES as PAGES } from "../config/hud.js";

/**
 * Resultado de escolher uma opção no HUD.
 * @param {string} page página atual
 * @param {{action?: string, id?: string}} choice opção escolhida: no menu
 *   principal, `action`; nas páginas de ataque/power-up, `id` do item ou
 *   `action: "back"`.
 * @returns {{page: string, emit: {action: string, id?: string} | null}}
 *   página seguinte e, se houver, a ação a anunciar.
 */
export function chooseHudOption(page, choice) {
  if (choice.action === ACTIONS.BACK) {
    return { page: PAGES.MAIN, emit: null };
  }
  if (page === PAGES.GAME_OVER) {
    return choice.action === ACTIONS.PLAY_AGAIN || choice.action === ACTIONS.MENU
      ? { page: PAGES.MAIN, emit: { action: choice.action } }
      : { page, emit: null };
  }
  if (page === PAGES.MAIN) {
    switch (choice.action) {
      case ACTIONS.ATTACK: return { page: PAGES.ATTACK, emit: null };
      case ACTIONS.POWERUP: return { page: PAGES.POWERUP, emit: null };
      case ACTIONS.SWITCH: return { page: PAGES.MAIN, emit: { action: ACTIONS.SWITCH } };
      case ACTIONS.GIVE_UP: return { page: PAGES.MAIN, emit: { action: ACTIONS.GIVE_UP } };
      default: return { page, emit: null };
    }
  }
  const action = page === PAGES.ATTACK ? ACTIONS.ATTACK : ACTIONS.POWERUP;
  return { page: PAGES.MAIN, emit: { action, id: choice.id } };
}

/**
 * "Folga": o ponto `anchor` só se move quando `target` se afasta mais que
 * `slack`, e aí é puxado até ficar a `slack` de distância. Serve para o
 * HUD não fugir quando o jogador inclina a cabeça para apertar um botão.
 * @param {{x:number,z:number}} anchor
 * @param {{x:number,z:number}} target
 * @param {number} slack
 */
export function pullWithin(anchor, target, slack) {
  const dx = target.x - anchor.x;
  const dz = target.z - anchor.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= slack) {
    return { x: anchor.x, z: anchor.z };
  }
  const k = (distance - slack) / distance;
  return { x: anchor.x + dx * k, z: anchor.z + dz * k };
}

/** Mesmo que `pullWithin`, em uma dimensão (altura). */
export function pullWithin1D(anchor, target, slack) {
  const diff = target - anchor;
  if (Math.abs(diff) <= slack) {
    return anchor;
  }
  return target - Math.sign(diff) * slack;
}

/** Efetividade por extenso: "SUPER" (vantagem de tipo), "FRACO" ou "". */
export function effectLabel(multiplier = 1) {
  if (multiplier > 1) return "SUPER";
  if (multiplier < 1) return "FRACO";
  return "";
}

/**
 * Detalhe de uma opção do HUD. Ataque: duas linhas — o dano estimado contra
 * o adversário em campo com a efetividade ("~37 dano SUPER"; sem
 * adversário, "Poder 30") e precisão + PP ("100% | PP 15/15"). Power-up: o
 * efeito. "" para as demais. Cada linha cabe em ~16 caracteres (letra
 * grande no botão).
 * @param {{power?: number, accuracy?: number, pp?: number, effect?: string, short?: string, percent?: number}} option
 * @param {number | null} [estimate] dano estimado
 * @param {number | null} [ppLeft] PP restante (sem valor: o total)
 * @param {number} [multiplier] vantagem de tipo do golpe contra o adversário
 */
export function optionDetail(option, estimate = null, ppLeft = null, multiplier = 1) {
  if (typeof option.power === "number") {
    const first = estimate == null
      ? `Poder ${option.power}`
      : [`~${estimate} dano`, effectLabel(multiplier)].filter(Boolean).join(" ");
    const second = [];
    if (typeof option.accuracy === "number") second.push(`${option.accuracy}%`);
    if (typeof option.pp === "number") second.push(`PP ${ppLeft ?? option.pp}/${option.pp}`);
    return second.length ? `${first}\n${second.join(" | ")}` : first;
  }
  if (option.effect === "heal") {
    return `Cura ${option.percent}% HP`;
  }
  if (option.effect === "boost") {
    return `${option.short} +${option.percent}% (1 turno)`;
  }
  return "";
}

/** Efeito curto do power-up: "DEF +100%" ou "+42 HP" (cura). */
function powerupEffect(detail) {
  const { powerup } = detail;
  return powerup.effect === "heal" ? `+${detail.healed} HP` : `${powerup.short} +${powerup.percent}%`;
}

/**
 * Linha curta do registro de batalha (HUD), ex.: "J2 Rodinha: Chamada
 * Oral -16". `owner`: rótulo do dono de quem agiu ("J1").
 */
export function logLine(detail, owner) {
  const who = `${owner} ${detail.actorName}`;
  if (detail.kind === "switch") {
    return `${owner} trocou: ${detail.actorName} entrou`;
  }
  if (detail.kind === "attack" && detail.missed) {
    return `${who}: ${detail.label} errou!`;
  }
  if (detail.kind === "attack") {
    const note = detail.multiplier > 1 ? " (super)" : detail.multiplier < 1 ? " (fraco)" : "";
    return `${who}: ${detail.label} -${detail.damage}${note}`;
  }
  return `${who}: ${detail.label} ${powerupEffect(detail)}`;
}

/**
 * Modo compacto do HUD: enquanto o turno resolve (a luta acontecendo no
 * campo), o menu esconde os botões e o registro e fica só com o título e o
 * status, para não tirar o foco da batalha. Fim de jogo nunca é compacto.
 */
export function isHudCompact({ resolving = false, gameOver = false, page = "" } = {}) {
  return Boolean(resolving) && !gameOver && page !== "gameover";
}

