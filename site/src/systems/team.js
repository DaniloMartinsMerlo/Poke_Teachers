import { EVENTS } from "../config/constants.js";
import { OPPONENTS } from "../config/menu.js";
import { MESSAGE_TYPES, NETWORK_ROLES } from "../config/network.js";
import { TEAM_PHASES, TEAM_SIZE } from "../config/team.js";
import { TEACHER_NAMES } from "../config/teachers.js";
import { isTeamComplete, isValidTeam, randomTeam } from "../domain/team.js";

// ----------------------------------------------------------------------
// Sistema "team": seleção do time antes da partida.
//
//   J1 x COMP: o jogador escolhe 3 (tela "team" do menu inicial), o
//     computador sorteia os 3 dele entre todos (sem olhar o do jogador) e a
//     partida começa.
//   J1 x J2: depois do "hello" (sistema "network"), os dois escolhem ao
//     mesmo tempo. O convidado manda o time ao anfitrião ("team"); quando o
//     anfitrião tem os dois, manda "teams" (p1 e p2) e os dois começam a
//     partida. Sem tempo limite: quem confirmou espera o outro.
//
// Os times vão para os suportes pelo evento TEAMS_CHOSEN ({ p1, p2, local }:
// cada suporte troca as bolas pelos escolhidos, na ordem marcada; só o do
// jogador local mostra a prévia — o time do adversário fica escondido até
// cada um sair da bola). A fase atual sai em TEAM_SELECTION_CHANGED.
//
// Ganchos de teste: `cpuTeamOverride` (time fixo para o computador) e
// `random` (sorteio).
// ----------------------------------------------------------------------
AFRAME.registerSystem("team", {
  init() {
    this.phase = TEAM_PHASES.IDLE;
    this.opponent = null;
    this.role = null;
    this.localTeam = null;
    this.remoteTeam = null;
    this.random = Math.random;
    this.cpuTeamOverride = null;
    this.onMessage = ({ detail }) => this.handleMessage(detail);
    this.onLost = () => this.cancel();
    this.el.addEventListener(EVENTS.NETWORK_MESSAGE, this.onMessage);
    this.el.addEventListener(EVENTS.NETWORK_LOST, this.onLost);
  },

  isPicking() {
    return this.phase === TEAM_PHASES.PICKING;
  },

  /** Começa a seleção contra `opponent` (OPPONENTS); online com `role`. */
  start(opponent, role = null) {
    this.opponent = opponent;
    this.role = role;
    this.localTeam = null;
    this.remoteTeam = null;
    this.setPhase(TEAM_PHASES.PICKING);
  },

  /** Saiu da seleção (voltou ao menu ou o outro aparelho caiu). */
  cancel() {
    this.localTeam = null;
    this.remoteTeam = null;
    this.setPhase(TEAM_PHASES.IDLE);
  },

  /** Jogador local confirmou o time. Retorna se foi aceito. */
  confirm(team) {
    if (!this.isPicking() || !isValidTeam(team, TEACHER_NAMES, TEAM_SIZE) || !isTeamComplete(team, TEAM_SIZE)) {
      return false;
    }
    this.localTeam = [...team];
    if (this.opponent === OPPONENTS.CPU) {
      const cpu = this.cpuTeamOverride || randomTeam(TEACHER_NAMES, TEAM_SIZE, this.random);
      this.begin({ p1: this.localTeam, p2: cpu }, "p1", null);
      return true;
    }
    this.setPhase(TEAM_PHASES.WAITING);
    if (this.role === NETWORK_ROLES.GUEST) {
      this.network()?.send({ type: MESSAGE_TYPES.TEAM, team: this.localTeam });
    } else {
      this.maybeBeginOnline();
    }
    return true;
  },

  network() {
    return this.el.systems.network;
  },

  handleMessage(msg) {
    if (!msg || this.opponent !== OPPONENTS.PLAYER || this.phase === TEAM_PHASES.IDLE) {
      return;
    }
    // Anfitrião recebe o time do convidado.
    if (msg.type === MESSAGE_TYPES.TEAM && this.role === NETWORK_ROLES.HOST
      && isValidTeam(msg.team, TEACHER_NAMES, TEAM_SIZE)) {
      this.remoteTeam = [...msg.team];
      this.maybeBeginOnline();
      return;
    }
    // Convidado recebe os dois times: a partida começa.
    if (msg.type === MESSAGE_TYPES.TEAMS && this.role === NETWORK_ROLES.GUEST
      && isValidTeam(msg.p1, TEACHER_NAMES, TEAM_SIZE) && isValidTeam(msg.p2, TEACHER_NAMES, TEAM_SIZE)) {
      this.begin({ p1: msg.p1, p2: msg.p2 }, "p2", NETWORK_ROLES.GUEST);
    }
  },

  // Anfitrião com os dois times: avisa o convidado e começa.
  maybeBeginOnline() {
    if (this.role !== NETWORK_ROLES.HOST || !this.localTeam || !this.remoteTeam) {
      return;
    }
    const teams = { p1: this.localTeam, p2: this.remoteTeam };
    this.network()?.send({ type: MESSAGE_TYPES.TEAMS, ...teams });
    this.begin(teams, "p1", NETWORK_ROLES.HOST);
  },

  begin(teams, local, role) {
    this.setPhase(TEAM_PHASES.DONE);
    this.el.emit(EVENTS.TEAMS_CHOSEN, { p1: [...teams.p1], p2: [...teams.p2], local }, false);
    this.el.systems["game-flow"].startMatch(this.opponent, role);
    this.phase = TEAM_PHASES.IDLE;
  },

  setPhase(phase) {
    this.phase = phase;
    this.el.emit(EVENTS.TEAM_SELECTION_CHANGED, { phase, opponent: this.opponent, role: this.role }, false);
  },

  remove() {
    this.el.removeEventListener(EVENTS.NETWORK_MESSAGE, this.onMessage);
    this.el.removeEventListener(EVENTS.NETWORK_LOST, this.onLost);
  },
});
