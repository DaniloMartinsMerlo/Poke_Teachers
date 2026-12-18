import { EVENTS } from "../config/constants.js";
import { HUD_ACTIONS } from "../config/hud.js";
import { GAME_MODES, OPPONENTS } from "../config/menu.js";
import { NETWORK_ROLES } from "../config/network.js";
import { buildResetMessage } from "../domain/protocol.js";

// ----------------------------------------------------------------------
// Sistema "game-flow": em que parte do jogo estamos.
//
//   menu  → tela inicial (componente "main-menu"). Nenhuma bola pode ser
//           pega, o HUD de batalha some e a CPU não joga.
//   match → partida contra `opponent` (OPPONENTS: "cpu" ou "player" —
//           J1 x J2 online, com `role` "host"/"guest", ver sistema
//           "network").
//
// Abrir a partida ou voltar ao menu reseta o jogo (GAME_RESET) e avisa
// GAME_MODE_CHANGED. Os botões "Menu" (fim de jogo) e "Desistir" (batalha)
// voltam para a tela inicial (no J1 x J2 o sistema "network" encerra a sala).
// ----------------------------------------------------------------------
AFRAME.registerSystem("game-flow", {
  init() {
    this.mode = GAME_MODES.MENU;
    this.opponent = null;
    this.role = null;
    this.switchingMode = false;
    this.onHudAction = ({ detail }) => {
      if (detail.action === HUD_ACTIONS.MENU || detail.action === HUD_ACTIONS.GIVE_UP) {
        this.openMenu();
      } else if (detail.action === HUD_ACTIONS.PLAY_AGAIN && !this.isGuest() && !this.isSpectator()) {
        this.rematch();
      }
    };
    this.el.addEventListener(EVENTS.HUD_ACTION, this.onHudAction);
  },

  isMenu() {
    return this.mode === GAME_MODES.MENU;
  },

  /** Partida em andamento contra este adversário? */
  isPlayingAgainst(opponent) {
    return this.mode === GAME_MODES.MATCH && this.opponent === opponent;
  },

  /** Partida online J1 x J2 em andamento? */
  isOnline() {
    return this.isPlayingAgainst(OPPONENTS.PLAYER);
  },

  /** Anfitrião (J1, autoridade da batalha) na partida online? */
  isHost() {
    return this.isOnline() && this.role === NETWORK_ROLES.HOST;
  },

  /** Convidado (J2, lado oposto da arena) na partida online? */
  isGuest() {
    return this.isOnline() && this.role === NETWORK_ROLES.GUEST;
  },

  /** Espectador assistindo a uma partida J1 x J2? */
  isSpectator() {
    return this.isOnline() && this.role === NETWORK_ROLES.SPECTATOR;
  },

  /** Qual jogador este aparelho controla ("p2" no convidado; null no espectador; "p1" nos demais). */
  localPlayer() {
    if (this.isSpectator()) return null;
    return this.isGuest() ? "p2" : "p1";
  },

  /**
   * Abre uma partida contra `opponent` (OPPONENTS). J1 x J2 online:
   * `role` = "host" (anfitrião, J1) ou "guest" (convidado, J2).
   */
  startMatch(opponent, role = null) {
    this.setMode(GAME_MODES.MATCH, opponent, role);
  },

  openMenu() {
    this.el.systems.team?.cancel();
    this.setMode(GAME_MODES.MENU, null, null);
  },

  /**
   * "Jogar de novo" após vitória/derrota: reseta a partida e volta direto para
   * a seleção de professores (no J1 x J2 mantém a sala aberta e avisa o J2).
   */
  rematch() {
    const opponent = this.opponent || OPPONENTS.CPU;
    const role = this.role;
    const keepRoom = opponent === OPPONENTS.PLAYER;
    if (this.isHost()) {
      this.el.systems.network?.send(buildResetMessage());
    }
    this.setMode(GAME_MODES.MENU, null, null, { keepRoom });
    this.el.systems.team?.start(opponent, role);
  },

  setMode(mode, opponent, role, { keepRoom = false } = {}) {
    this.switchingMode = true;
    this.el.emit(EVENTS.GAME_RESET, null, false);
    this.switchingMode = false;
    this.mode = mode;
    this.opponent = opponent;
    this.role = role;
    this.el.emit(EVENTS.GAME_MODE_CHANGED, { mode, opponent, role, keepRoom }, false);
  },

  remove() {
    this.el.removeEventListener(EVENTS.HUD_ACTION, this.onHudAction);
  },
});
