import { EVENTS, HUD_BUTTON_CLASS, MAX_FRAME_MS } from "../../config/constants.js";
import { HUD_COLORS, HUD_PINCH_REACH, HUD_STATUS_MS } from "../../config/hud.js";
import {
  CREDITS_IMAGE, KEYPAD_KEYS, KEYPAD_LABELS, MENU_ACTIONS, MENU_COLORS, MENU_LAYOUT, MENU_OPTIONS,
  MENU_SCREENS, MENU_TEXTS, OPPONENTS, TUTORIAL_PAGES,
} from "../../config/menu.js";
import { NETWORK_ROLES, NETWORK_STATES, NETWORK_TEXTS, ROOM } from "../../config/network.js";
import {
  AUDIO_VOLUME_STEP, normalizeAudioSettings, adjustAudioVolume,
} from "../../domain/audio-settings.js";
import { TEACHER_NAMES, TYPES, teacherImage, teacherType, typeLabel } from "../../config/teachers.js";
import { TEAM_COLORS, TEAM_LAYOUT, TEAM_PHASES, TEAM_SIZE, TEAM_TEXTS } from "../../config/team.js";
import { isTeamComplete, togglePick } from "../../domain/team.js";
import {
  chooseMenuOption, panelPlacement, shouldReplacePanel, stackPositions, tutorialStep,
} from "../../domain/menu.js";
import { displayRoomCode, isValidRoomCode, typeRoomKey } from "../../domain/room.js";
import { createEntity, vec3, whenSceneLoaded } from "../../utils/entity.js";
import { buttonAtPoint, pinchWorldPoint } from "../../utils/pinch.js";
import { TEXT_SIZES } from "../../config/text.js";
import { wrapCount } from "../../domain/text.js";

const SCREENS = MENU_SCREENS;
// wrap-count de um texto de `width` no tamanho `size` da escala (config/text.js).
const wrap = (width, size) => wrapCount(width, TEXT_SIZES[size], MENU_LAYOUT.distance);
const NET = NETWORK_STATES;

// Tela inicial: painel 3D à frente do jogador enquanto o sistema
// "game-flow" está no menu. Telas (config/menu.js, navegação em
// domain/menu.js):
//   início     → J1 x COMP (partida contra a CPU), J1 x J2, Creditos
//   J1 x J2    → Criar sala, Entrar, Voltar
//   sala criada→ código grande + "Aguardando J2..." + Cancelar
//   entrar     → código digitado + teclado numérico (0–9, Apagar, Entrar)
//   créditos   → tela branca com a foto do Murilo e "Voltar"
//   tutorial   → "Como jogar" (TUTORIAL_PAGES), antes de toda partida:
//                J1 x COMP → tutorial → time; J1 x J2 → tutorial → salas.
//                Voltar / Pular / Proximo (na última, "Comecar").
//   time       → cartões dos professores (foto, nome, tipo): marcar 3 e
//                Confirmar. J1 x COMP: depois de "J1 x COMP"; J1 x J2:
//                quando os dois se conectam (sistema "team").
// A sala é do sistema "network": o menu pede criar/entrar/sair e mostra o
// estado (NETWORK_CHANGED). Conectados, os dois escolhem o time; a partida
// começa quando os dois confirmam. Se o outro sair, o menu volta com o aviso.
// Botões como os do HUD: mouse, laser do controle ou pinça da mão
// rastreada encostada no botão.
//
// O painel aparece na frente de onde a cabeça olha ao abrir o menu e fica
// parado no mundo. Ao entrar/sair do VR o headset corrige a posição da
// cabeça nos primeiros quadros (no início a câmera pode estar na altura 0):
// por 2,5 s o painel acompanha a cabeça a cada quadro; depois, se ficar
// longe ou abaixo dela, volta para a frente dela. Fora do menu ele some e
// fica sem botões, para nenhum raio acertá-lo.
// Uma entidade na cena basta: <a-entity main-menu>.
AFRAME.registerComponent("main-menu", {
  init() {
    this.screen = SCREENS.HOME;
    this.buttons = [];
    this.statusTimer = null;
    this.typed = "";
    this.joinRole = NETWORK_ROLES.GUEST;
    // Aviso a mostrar quando o menu abrir (ex.: o adversário saiu).
    this.pendingNotice = null;
    this.audioSettings = normalizeAudioSettings();
    this.head = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.build();

    this.onModeChanged = () => this.refresh();
    this.picks = [];
    this.onTeamSelection = ({ detail }) => this.showTeamPhase(detail);
    this.onNetwork = ({ detail }) => this.showNetwork(detail);
    this.onAudioSettingsUpdated = ({ detail }) => {
      this.audioSettings = normalizeAudioSettings(detail);
      this.refreshAudioSettings();
    };
    // Entrou/saiu do VR: acompanha a cabeça por um tempo (tick).
    this.sinceViewMs = null;
    this.onViewChanged = () => {
      this.sinceViewMs = 0;
    };
    this.onPinch = (event) => this.pressAtPinch(event);
    const sceneEl = this.el.sceneEl;
    sceneEl.addEventListener(EVENTS.GAME_MODE_CHANGED, this.onModeChanged);
    sceneEl.addEventListener(EVENTS.NETWORK_CHANGED, this.onNetwork);
    sceneEl.addEventListener(EVENTS.TEAM_SELECTION_CHANGED, this.onTeamSelection);
    sceneEl.addEventListener(EVENTS.AUDIO_SETTINGS_UPDATED, this.onAudioSettingsUpdated);
    sceneEl.addEventListener("enter-vr", this.onViewChanged);
    sceneEl.addEventListener("exit-vr", this.onViewChanged);
    whenSceneLoaded(sceneEl, () => {
      this.hands = [...sceneEl.querySelectorAll("[player-hand]")];
      this.hands.forEach((hand) => hand.addEventListener("pinchstarted", this.onPinch));
      this.refresh();
    });
  },

  isOpen() {
    return Boolean(this.el.sceneEl.systems["game-flow"]?.isMenu());
  },

  network() {
    return this.el.sceneEl.systems.network;
  },

  build() {
    const { width, scale = 1 } = MENU_LAYOUT;
    const textWidth = width - 0.05;
    this.el.classList.add("main-menu");
    this.el.object3D.scale.setScalar(scale);
    this.panel = createEntity("a-plane", {
      width, height: MENU_LAYOUT.height,
      material: `color: ${MENU_COLORS.panel}; shader: flat; side: double`,
    });
    this.title = createEntity("a-text", {
      class: "menu-title", value: MENU_TEXTS.title, align: "center", color: MENU_COLORS.title,
      "wrap-count": wrap(textWidth, "display"), width: textWidth,
    });
    this.subtitle = createEntity("a-text", {
      class: "menu-subtitle", value: "", align: "center", color: MENU_COLORS.subtitle,
      "wrap-count": wrap(textWidth, "title"), width: textWidth,
    });
    // Código da sala (criada) ou o digitado (entrar), grande.
    this.roomCode = createEntity("a-text", {
      class: "menu-room-code", value: "", align: "center", color: MENU_COLORS.code,
      "wrap-count": 9, width: textWidth, visible: false,
    });
    this.status = createEntity("a-text", {
      class: "menu-status", value: "", align: "center", color: MENU_COLORS.status,
      "wrap-count": wrap(textWidth, "title"), width: textWidth,
    });
    this.creditsImage = createEntity("a-image", {
      class: "menu-credits-image",
      src: CREDITS_IMAGE,
      width: MENU_LAYOUT.creditsImage, height: MENU_LAYOUT.creditsImage,
      position: vec3(0, 0.1, 0.002),
      visible: false,
    });
    // Texto das páginas do tutorial (de cima para baixo a partir da posição).
    this.body = createEntity("a-text", {
      class: "menu-tutorial-text", value: "", anchor: "left", align: "left", baseline: "top",
      color: HUD_COLORS.text, "wrap-count": wrap(textWidth, "body"), width: textWidth, visible: false,
    });
    // Pentágono de vantagens ao lado do painel (tutorial de tipos e seleção
    // do time), virado para a cabeça: maior que no suporte, fácil de ler.
    const { size, gap } = MENU_LAYOUT.chartPanel;
    const chartX = width / 2 + gap + size / 2;
    this.chartPanel = createEntity("a-entity", {
      class: "menu-chart-panel", "type-chart": `size: ${size}`, visible: false,
      position: vec3(chartX, 0, 0),
      rotation: vec3(0, THREE.MathUtils.radToDeg(Math.atan2(-(chartX * scale), MENU_LAYOUT.distance)), 0),
    });
    this.list = createEntity("a-entity", { position: vec3(0, 0, 0.003) });
    [this.panel, this.title, this.subtitle, this.roomCode, this.status, this.creditsImage, this.body, this.chartPanel, this.list]
      .forEach((child) => this.el.appendChild(child));
  },

  // Mostra/esconde conforme o modo do jogo. Ao abrir, volta ao início.
  refresh() {
    const open = this.isOpen();
    const wasOpen = this.el.object3D.visible && this.buttons.length > 0;
    this.el.object3D.visible = open;
    this.el.dataset.open = String(open);
    if (open && !wasOpen) {
      this.place();
      this.showScreen(SCREENS.HOME);
      if (this.pendingNotice) {
        this.setStatus(this.pendingNotice, { error: true, ms: HUD_STATUS_MS * 2 });
        this.pendingNotice = null;
      }
    } else if (!open) {
      this.clearButtons();
      this.setStatus("");
    }
  },

  // À frente de onde a cabeça olha, virado para ela.
  place() {
    const camera = this.el.sceneEl.camera;
    if (!camera) {
      return;
    }
    camera.getWorldPosition(this.head);
    camera.getWorldDirection(this.forward);
    const yaw = Math.atan2(-this.forward.x, -this.forward.z);
    const at = panelPlacement(this.head, yaw, MENU_LAYOUT.distance, MENU_LAYOUT.drop, MENU_LAYOUT.minHeight);
    this.el.object3D.position.set(at.x, at.y, at.z);
    this.el.object3D.lookAt(this.head.x, at.y, this.head.z);
  },

  // Altura do painel e posição de título, subtítulo, código e status.
  layout(height) {
    const top = height / 2;
    this.panel.setAttribute("height", height);
    this.title.setAttribute("position", vec3(0, top - 0.1, 0.002));
    this.subtitle.setAttribute("position", vec3(0, top - 0.19, 0.002));
    this.roomCode.setAttribute("position", vec3(0, top - 0.3, 0.002));
    this.status.setAttribute("position", vec3(0, -top + 0.06, 0.002));
    return top;
  },

  showScreen(screen) {
    this.screen = screen;
    this.el.dataset.screen = screen;
    const credits = screen === SCREENS.CREDITS;
    const join = screen === SCREENS.JOIN;
    const hosting = screen === SCREENS.HOSTING;
    const tutorial = screen === SCREENS.TUTORIAL;
    const height = join
      ? MENU_LAYOUT.joinHeight
      : tutorial
        ? MENU_LAYOUT.tutorialHeight
      : screen === SCREENS.HOME || screen === SCREENS.VERSUS
        ? MENU_LAYOUT.homeHeight
        : screen === SCREENS.AUDIO_SETTINGS
          ? MENU_LAYOUT.audioSettingsHeight
          : MENU_LAYOUT.height;
    const top = this.layout(height);
    this.panel.setAttribute("material", "color", credits ? MENU_COLORS.credits : MENU_COLORS.panel);
    this.title.setAttribute("visible", !credits);
    this.subtitle.setAttribute("visible", !credits);
    this.title.setAttribute("value", tutorial ? MENU_TEXTS.tutorialTitle : MENU_TEXTS.title);
    const subtitle = join && this.joinRole === NETWORK_ROLES.SPECTATOR
      ? MENU_TEXTS.spectateJoin
      : MENU_TEXTS[screen] || "";
    this.subtitle.setAttribute("value", subtitle);
    this.creditsImage.setAttribute("visible", credits);
    this.body.setAttribute("visible", tutorial);
    this.chartPanel.setAttribute("visible",
      screen === SCREENS.TEAM || Boolean(tutorial && TUTORIAL_PAGES[this.tutorialPage]?.chart));
    this.roomCode.setAttribute("visible", join || hosting);
    this.setStatus("");
    this.clearButtons();
    if (screen === SCREENS.AUDIO_SETTINGS) {
      this.buildAudioSettings();
      this.requestAudioSettings();
      return;
    }
    if (screen === SCREENS.TEAM) {
      this.buildTeamScreen();
      return;
    }
    if (tutorial) {
      this.buildTutorialPage(top);
      return;
    }
    const options = MENU_OPTIONS[screen];
    const { button } = MENU_LAYOUT;
    if (join) {
      this.typed = "";
      this.showTyped();
      // Teclado abaixo do código; "Voltar" embaixo do teclado.
      const bottom = this.buildKeypad(top - 0.42);
      const ys = stackPositions(options.length, button.height, button.gap, bottom - 0.04 - button.height / 2);
      this.buttons.push(...options.map((option, index) => this.buildButton(option, 0, ys[index])));
      return;
    }
    if (hosting) {
      // O código aparece quando a sala abrir (NETWORK_CHANGED).
      this.roomCode.setAttribute("value", "- - - -");
    }
    // Créditos: "Voltar" embaixo da foto; sala criada: "Cancelar" embaixo
    // do código; nas outras, botões no meio.
    const centerY = credits ? -0.27 : hosting ? -0.16 : -0.05;
    const ys = stackPositions(options.length, button.height, button.gap, centerY);
    this.buttons = options.map((option, index) => this.buildButton(option, 0, ys[index]));
  },

  // ---------------- tutorial ----------------

  // Página `this.tutorialPage`: título "n/N - tema" e texto (na de tipos, o
  // pentágono aparece no painel ao lado); Voltar / Pular / Proximo embaixo.
  buildTutorialPage(top) {
    const { width, tutorialButton: button } = MENU_LAYOUT;
    const index = this.tutorialPage;
    const page = TUTORIAL_PAGES[index];
    const last = index === TUTORIAL_PAGES.length - 1;
    this.subtitle.setAttribute("value", `${index + 1}/${TUTORIAL_PAGES.length} - ${page.title}`);
    const left = -width / 2 + 0.04;
    this.body.setAttribute("value", page.text.join("\n\n"));
    this.body.setAttribute("position", vec3(left, top - 0.25, 0.002));
    const y = -top + 0.15;
    const gap = (width - 0.08 - 3 * button.width) / 2;
    const options = [
      { action: MENU_ACTIONS.BACK, label: "Voltar" },
      { action: MENU_ACTIONS.SKIP, label: "Pular" },
      { action: MENU_ACTIONS.NEXT, label: last ? "Comecar" : "Proximo" },
    ];
    this.buttons = options.map((option, i) => this.buildButton(option, (i - 1) * (button.width + gap), y, button));
  },

  chooseTutorialOption(option) {
    const { page, done, exit } = tutorialStep(this.tutorialPage, option.action, TUTORIAL_PAGES.length);
    if (exit) {
      this.showScreen(SCREENS.HOME);
    } else if (done) {
      this.leaveTutorial();
    } else {
      this.tutorialPage = page;
      this.showScreen(SCREENS.TUTORIAL);
    }
  },

  // Fim do tutorial: J1 x COMP vai à seleção do time (o computador sorteia o
  // dele); J1 x J2, às salas.
  leaveTutorial() {
    const { start, screen } = this.afterTutorial || { screen: SCREENS.HOME };
    if (start) {
      this.el.sceneEl.systems.team.start(start);
      this.showScreen(SCREENS.TEAM);
    } else {
      this.showScreen(screen);
    }
  },

  // ---------------- seleção do time ----------------

  // Cartões dos professores em 2 colunas (foto, nome, tipo, ordem
  // escolhida), "Confirmar (x/3)" e "Voltar" embaixo.
  buildTeamScreen() {
    const { columns, card, photo } = TEAM_LAYOUT;
    const rows = Math.ceil(TEACHER_NAMES.length / columns);
    const height = TEAM_LAYOUT.top + rows * (card.height + card.gap) + TEAM_LAYOUT.bottom;
    const top = this.layout(height);
    const locked = this.el.sceneEl.systems.team?.phase === TEAM_PHASES.WAITING;
    this.teamCards = TEACHER_NAMES.map((name, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = (col - (columns - 1) / 2) * (card.width + card.gap);
      const y = top - TEAM_LAYOUT.top - card.height / 2 - row * (card.height + card.gap);
      const option = { action: MENU_ACTIONS.PICK, name, label: name };
      const plane = createEntity("a-plane", {
        class: `${HUD_BUTTON_CLASS} menu-button team-card`,
        "data-option": `pick-${name}`,
        position: vec3(x, y, 0),
        width: card.width, height: card.height,
        material: `color: ${TEAM_COLORS.card}; shader: flat`,
      });
      const left = x - card.width / 2;
      const image = createEntity("a-image", {
        src: teacherImage(name), width: photo, height: photo,
        position: vec3(left + 0.015 + photo / 2, y, 0.002),
      });
      const textX = left + 0.03 + photo;
      const textW = card.width - photo - 0.04;
      const nameText = createEntity("a-text", {
        value: name, anchor: "left", align: "left", color: HUD_COLORS.text, "wrap-count": wrap(textW, "title"), width: textW,
        position: vec3(textX, y + 0.025, 0.002),
      });
      const type = teacherType(name);
      const typeText = createEntity("a-text", {
        value: type ? typeLabel(type) : "", anchor: "left", align: "left",
        color: TYPES[type]?.color || HUD_COLORS.text, "wrap-count": wrap(textW, "body"), width: textW,
        position: vec3(textX, y - 0.028, 0.002),
      });
      const order = createEntity("a-text", {
        class: "team-order", value: "", align: "center", color: TEAM_COLORS.order, "wrap-count": 3, width: 0.12,
        position: vec3(x + card.width / 2 - 0.03, y + card.height / 2 - 0.035, 0.003),
      });
      [plane, image, nameText, typeText, order].forEach((el) => this.list.appendChild(el));
      const entry = { plane, label: nameText, option, width: card.width, height: card.height, order, hovered: false };
      plane.addEventListener("mouseenter", () => { entry.hovered = true; this.paintTeamCard(entry); });
      plane.addEventListener("mouseleave", () => { entry.hovered = false; this.paintTeamCard(entry); });
      plane.addEventListener("click", () => this.choose(option));
      return entry;
    });
    const { button } = MENU_LAYOUT;
    const btnY = top - TEAM_LAYOUT.top - rows * (card.height + card.gap) - button.height / 2 - 0.01;
    const half = (button.width * 0.8 + button.gap) / 2;
    const size = { width: button.width * 0.8, height: button.height };
    this.confirmButton = this.buildButton(
      { action: MENU_ACTIONS.CONFIRM_TEAM, label: TEAM_TEXTS.confirm, soon: locked }, half, btnY, size);
    const back = this.buildButton({ action: MENU_ACTIONS.BACK, label: "Voltar" }, -half, btnY, size);
    this.buttons = [...this.teamCards, this.confirmButton, back];
    this.refreshTeamCards();
    if (locked) {
      this.setStatus(TEAM_TEXTS.waiting, { sticky: true });
    }
  },

  paintTeamCard(entry) {
    const picked = this.picks.includes(entry.option.name);
    const locked = this.el.sceneEl.systems.team?.phase === TEAM_PHASES.WAITING;
    const color = entry.hovered && !locked ? HUD_COLORS.buttonHover : picked ? TEAM_COLORS.picked : TEAM_COLORS.card;
    entry.plane.setAttribute("material", "color", color);
    entry.label.setAttribute("color", entry.hovered && !locked ? HUD_COLORS.textHover : HUD_COLORS.text);
  },

  refreshTeamCards() {
    (this.teamCards || []).forEach((entry) => {
      const index = this.picks.indexOf(entry.option.name);
      entry.order.setAttribute("value", index >= 0 ? String(index + 1) : "");
      entry.plane.dataset.picked = String(index >= 0);
      this.paintTeamCard(entry);
    });
    if (this.confirmButton) {
      const ready = isTeamComplete(this.picks, TEAM_SIZE);
      const locked = this.el.sceneEl.systems.team?.phase === TEAM_PHASES.WAITING;
      this.confirmButton.option.soon = !ready || locked;
      this.confirmButton.plane.dataset.soon = String(!ready || locked);
      this.confirmButton.plane.setAttribute("material", "color", !ready || locked ? HUD_COLORS.disabled : HUD_COLORS.button);
      this.confirmButton.label.setAttribute("value", `${TEAM_TEXTS.confirm} (${this.picks.length}/${TEAM_SIZE})`);
    }
  },

  chooseTeamOption(option) {
    const team = this.el.sceneEl.systems.team;
    if (option.action === MENU_ACTIONS.BACK) {
      const online = team.opponent === OPPONENTS.PLAYER;
      // Saída voluntária: não é "o adversário saiu" (ver showTeamPhase).
      this.leavingTeam = true;
      team.cancel();
      this.leavingTeam = false;
      if (online) {
        this.network()?.leave();
      }
      this.picks = [];
      this.showScreen(online ? SCREENS.VERSUS : SCREENS.HOME);
      return;
    }
    if (team.phase !== TEAM_PHASES.PICKING) {
      return;
    }
    if (option.action === MENU_ACTIONS.PICK) {
      this.picks = togglePick(this.picks, option.name, TEAM_SIZE);
      this.refreshTeamCards();
      return;
    }
    if (option.action === MENU_ACTIONS.CONFIRM_TEAM && isTeamComplete(this.picks, TEAM_SIZE)) {
      const picks = [...this.picks];
      if (team.confirm(picks)) {
        this.picks = [];
      }
    }
  },

  // Fase da seleção (sistema "team"): J1 x J2 abre a tela quando os dois se
  // conectam; esperando o outro, trava; o outro caiu, volta ao início.
  showTeamPhase(detail) {
    if (!this.isOpen()) {
      return;
    }
    if (detail.phase === TEAM_PHASES.PICKING && this.screen !== SCREENS.TEAM) {
      this.picks = [];
      this.showScreen(SCREENS.TEAM);
    } else if (detail.phase === TEAM_PHASES.WAITING && this.screen === SCREENS.TEAM) {
      this.refreshTeamCards();
      this.setStatus(TEAM_TEXTS.waiting, { sticky: true });
    } else if (detail.phase === TEAM_PHASES.IDLE && this.screen === SCREENS.TEAM && !this.leavingTeam) {
      this.picks = [];
      this.showScreen(SCREENS.HOME);
      this.setStatus(NETWORK_TEXTS.errors.lost, { error: true, ms: HUD_STATUS_MS * 2 });
    }
  },

  // Teclado numérico 3 x 4 com a 1ª linha centrada em `firstY`. Retorna o
  // y da borda de baixo.
  buildKeypad(firstY) {
    const { width, height, gap } = MENU_LAYOUT.key;
    KEYPAD_KEYS.forEach((row, r) => {
      row.forEach((key, c) => {
        const option = /^\d$/.test(key)
          ? { action: MENU_ACTIONS.KEY, key, label: key }
          : { action: key === "delete" ? MENU_ACTIONS.DELETE : MENU_ACTIONS.ENTER, label: KEYPAD_LABELS[key] };
        const x = (c - 1) * (width + gap);
        const y = firstY - r * (height + gap);
        this.buttons.push(this.buildButton(option, x, y, { width, height, id: key }));
      });
    });
    return firstY - (KEYPAD_KEYS.length - 1) * (height + gap) - height / 2;
  },

  buildAudioSettings() {
    const { button } = MENU_LAYOUT;
    const channels = [
      { id: "music", label: "Musica", y: 0.06, down: MENU_ACTIONS.MUSIC_DOWN, up: MENU_ACTIONS.MUSIC_UP },
      { id: "effects", label: "Efeitos", y: -0.08, down: MENU_ACTIONS.EFFECTS_DOWN, up: MENU_ACTIONS.EFFECTS_UP },
    ];
    this.audioSettingLabels = {};
    for (const channel of channels) {
      const value = createEntity("a-text", {
        class: "audio-setting-value",
        "data-channel": channel.id,
        value: "",
        align: "center",
        color: MENU_COLORS.subtitle,
        width: 0.4,
        scale: "4 4 1",
        position: vec3(0, channel.y, 0.002),
      });
      this.list.appendChild(value);
      this.audioSettingLabels[channel.id] = value;
      const volumeButtons = [
        this.buildButton({ action: channel.down, label: "-" }, -0.28, channel.y, { width: 0.14, height: button.height }),
        this.buildButton({ action: channel.up, label: "+" }, 0.28, channel.y, { width: 0.14, height: button.height }),
      ];
      // "+" e "-" grandes (pedido do usuário em 09/12).
      volumeButtons.forEach(({ label, width }) => label.setAttribute("wrap-count", wrap(width, "display")));
      this.buttons.push(...volumeButtons);
    }
    this.soundMuteButton = this.buildButton(
      { action: MENU_ACTIONS.MUTE_TOGGLE, label: "" },
      0,
      -0.24,
      { width: 0.52, height: button.height },
    );
    this.buttons.push(this.soundMuteButton);
    this.buttons.push(this.buildButton(MENU_OPTIONS[SCREENS.AUDIO_SETTINGS][0], 0, -0.4));
    this.refreshAudioSettings();
  },

  refreshAudioSettings() {
    if (!this.audioSettingLabels) return;
    for (const channel of ["music", "effects"]) {
      const key = channel === "music" ? "musicVolume" : "effectsVolume";
      const label = channel === "music" ? "Musica" : "Efeitos";
      this.audioSettingLabels[channel].setAttribute("value", `${label} ${Math.round(this.audioSettings[key] * 100)}%`);
    }
    this.soundMuteButton?.label.setAttribute(
      "value",
      this.audioSettings.muted ? "Mudo: LIGADO" : "Mudo: DESLIGADO",
    );
  },

  requestAudioSettings() {
    this.el.sceneEl.emit(EVENTS.AUDIO_SETTINGS_REQUEST, null, false);
  },

  changeAudioSettings(patch) {
    this.el.sceneEl.emit(EVENTS.AUDIO_SETTINGS_CHANGED, { patch }, false);
  },

  showTyped() {
    this.roomCode.setAttribute("value", displayRoomCode(this.typed, ROOM.codeLength));
  },

  clearButtons() {
    while (this.list.firstChild) {
      this.list.removeChild(this.list.firstChild);
    }
    this.buttons = [];
  },

  // Plano (alvo dos raios) + texto irmão na frente (como no HUD).
  buildButton(option, x, y, size = MENU_LAYOUT.button) {
    const { width, height } = size;
    const idle = option.soon ? HUD_COLORS.disabled : HUD_COLORS.button;
    const plane = createEntity("a-plane", {
      class: `${HUD_BUTTON_CLASS} menu-button`,
      "data-option": size.id || option.action,
      "data-soon": String(Boolean(option.soon)),
      position: vec3(x, y, 0),
      width, height,
      material: `color: ${idle}; shader: flat`,
    });
    const label = createEntity("a-text", {
      value: option.label, align: "center", color: HUD_COLORS.text,
      "wrap-count": wrap(width, "title"), width, position: vec3(x, y, 0.002),
    });
    const highlight = (on) => {
      const active = on && !option.soon;
      plane.setAttribute("material", "color", active ? HUD_COLORS.buttonHover : idle);
      label.setAttribute("color", active ? HUD_COLORS.textHover : HUD_COLORS.text);
    };
    plane.addEventListener("mouseenter", () => highlight(true));
    plane.addEventListener("mouseleave", () => highlight(false));
    plane.addEventListener("click", () => this.choose(option));
    this.list.appendChild(plane);
    this.list.appendChild(label);
    return { plane, label, option, width, height };
  },

  choose(option) {
    if (!this.isOpen()) {
      return;
    }
    if (this.screen === SCREENS.AUDIO_SETTINGS) {
      const adjustments = {
        [MENU_ACTIONS.MUSIC_DOWN]: ["music", -AUDIO_VOLUME_STEP],
        [MENU_ACTIONS.MUSIC_UP]: ["music", AUDIO_VOLUME_STEP],
        [MENU_ACTIONS.EFFECTS_DOWN]: ["effects", -AUDIO_VOLUME_STEP],
        [MENU_ACTIONS.EFFECTS_UP]: ["effects", AUDIO_VOLUME_STEP],
      };
      const adjustment = adjustments[option.action];
      if (adjustment) {
        const [channel, delta] = adjustment;
        const next = adjustAudioVolume(this.audioSettings, channel, delta);
        const key = channel === "music" ? "musicVolume" : "effectsVolume";
        this.changeAudioSettings({ [key]: next[key] });
        return;
      }
      if (option.action === MENU_ACTIONS.MUTE_TOGGLE) {
        this.changeAudioSettings({ muted: !this.audioSettings.muted });
        return;
      }
    }
    if (this.screen === SCREENS.TEAM) {
      this.chooseTeamOption(option);
      return;
    }
    if (this.screen === SCREENS.TUTORIAL) {
      this.chooseTutorialOption(option);
      return;
    }
    if (option.action === MENU_ACTIONS.KEY || option.action === MENU_ACTIONS.DELETE) {
      this.typed = typeRoomKey(this.typed, option.key ?? "delete", ROOM.codeLength);
      this.showTyped();
      return;
    }
    if (this.screen === SCREENS.VERSUS && option.action === MENU_ACTIONS.JOIN_ROOM) {
      this.joinRole = NETWORK_ROLES.GUEST;
    } else if (this.screen === SCREENS.VERSUS && option.action === MENU_ACTIONS.SPECTATE_ROOM) {
      this.joinRole = NETWORK_ROLES.SPECTATOR;
    }
    const { screen, after, notice, network } = chooseMenuOption(this.screen, option);
    if (notice === "soon") {
      this.setStatus(MENU_TEXTS.soon);
    }
    if (after) {
      this.afterTutorial = after;
      this.tutorialPage = 0;
    }
    if (screen !== this.screen) {
      this.showScreen(screen);
    }
    this.requestNetwork(network);
  },

  requestNetwork(request) {
    const net = this.network();
    if (!request || !net) {
      return;
    }
    if (request === "create") {
      net.createRoom();
    } else if (request === "leave") {
      net.leave();
    } else if (request === "join") {
      if (net.isBusy()) {
        return;
      }
      if (!isValidRoomCode(this.typed, ROOM.codeLength)) {
        this.setStatus(NETWORK_TEXTS.typeCode, { error: true });
        return;
      }
      net.joinRoom(this.typed, this.joinRole);
    }
  },

  // Estado da sala (sistema "network") nas telas "sala criada"/"entrar".
  showNetwork(detail) {
    if (!detail) {
      return;
    }
    const errorText = detail.error ? NETWORK_TEXTS.errors[detail.error] || NETWORK_TEXTS.errors.network : "";
    if (detail.error === "lost" && !this.isOpen()) {
      // Saiu no meio da partida: o menu vai abrir; mostra lá.
      this.pendingNotice = errorText;
      return;
    }
    if (!this.isOpen()) {
      return;
    }
    if (this.screen === SCREENS.HOSTING) {
      const waiting = detail.state === NET.WAITING || detail.state === NET.HANDSHAKE;
      this.roomCode.setAttribute("value", waiting && detail.code ? detail.code.split("").join(" ") : "- - - -");
    }
    if (errorText) {
      this.setStatus(errorText, { error: true, ms: HUD_STATUS_MS * 2 });
      return;
    }
    const text = {
      [NET.OPENING]: NETWORK_TEXTS.opening,
      [NET.WAITING]: NETWORK_TEXTS.waiting,
      [NET.JOINING]: NETWORK_TEXTS.joining,
      [NET.HANDSHAKE]: NETWORK_TEXTS.handshake,
    }[detail.state];
    this.setStatus(text || "", { sticky: true });
  },

  pressAtPinch(event) {
    if (!this.isOpen()) {
      return;
    }
    const point = pinchWorldPoint(event);
    const hit = point && buttonAtPoint(point, this.buttons, HUD_PINCH_REACH);
    if (hit) {
      this.choose(hit.option);
    }
  },

  /**
   * Mensagem no status. `error`: em vermelho; `sticky`: fica até a
   * próxima; `ms`: quanto tempo fica (padrão HUD_STATUS_MS).
   */
  setStatus(text, { error = false, sticky = false, ms = HUD_STATUS_MS } = {}) {
    this.status.setAttribute("value", text);
    this.status.setAttribute("color", error ? MENU_COLORS.error : MENU_COLORS.status);
    clearTimeout(this.statusTimer);
    if (text && !sticky) {
      this.statusTimer = setTimeout(() => this.status.setAttribute("value", ""), ms);
    }
  },

  // Reposiciona logo depois de entrar/sair do VR e sempre que o painel
  // ficar longe ou abaixo da cabeça (ver shouldReplacePanel).
  tick(time, delta) {
    if (!this.isOpen() || !this.el.sceneEl.camera) {
      return;
    }
    if (this.sinceViewMs !== null) {
      this.sinceViewMs += Math.min(delta || 0, MAX_FRAME_MS);
      if (this.sinceViewMs >= MENU_LAYOUT.followMs) {
        this.sinceViewMs = null;
      }
    }
    this.el.sceneEl.camera.getWorldPosition(this.head);
    if (shouldReplacePanel(this.head, this.el.object3D.position, this.sinceViewMs, MENU_LAYOUT)) {
      this.place();
    }
  },

  remove() {
    clearTimeout(this.statusTimer);
    const sceneEl = this.el.sceneEl;
    sceneEl.removeEventListener(EVENTS.GAME_MODE_CHANGED, this.onModeChanged);
    sceneEl.removeEventListener(EVENTS.NETWORK_CHANGED, this.onNetwork);
    sceneEl.removeEventListener(EVENTS.TEAM_SELECTION_CHANGED, this.onTeamSelection);
    sceneEl.removeEventListener(EVENTS.AUDIO_SETTINGS_UPDATED, this.onAudioSettingsUpdated);
    sceneEl.removeEventListener("enter-vr", this.onViewChanged);
    sceneEl.removeEventListener("exit-vr", this.onViewChanged);
    (this.hands || []).forEach((hand) => hand.removeEventListener("pinchstarted", this.onPinch));
  },
});
