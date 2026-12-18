// Tela inicial (painel 3D na arena) e modos de jogo.
// Textos sem acento: a fonte padrão do A-Frame não tem esses caracteres.

// O jogo começa no menu; escolher um modo abre a partida.
export const GAME_MODES = Object.freeze({ MENU: "menu", MATCH: "match" });

// Adversário da partida.
export const OPPONENTS = Object.freeze({ CPU: "cpu", PLAYER: "player" });

export const MENU_SCREENS = Object.freeze({
  HOME: "home", VERSUS: "versus", CREDITS: "credits", AUDIO_SETTINGS: "audio-settings",
  // J1 x J2: sala criada (mostra o código) e entrar (teclado numérico).
  HOSTING: "hosting", JOIN: "join",
  // Seleção do time (3 PokeProfs) antes da partida (config/team.js).
  TEAM: "team",
  // Como jogar: páginas antes de toda partida (TUTORIAL_PAGES).
  TUTORIAL: "tutorial",
});

export const MENU_ACTIONS = Object.freeze({
  VS_CPU: "vs-cpu",
  VS_PLAYER: "vs-player",
  CREDITS: "credits",
  AUDIO_SETTINGS: "audio-settings",
  MUSIC_DOWN: "music-down",
  MUSIC_UP: "music-up",
  EFFECTS_DOWN: "effects-down",
  EFFECTS_UP: "effects-up",
  MUTE_TOGGLE: "mute-toggle",
  CREATE_ROOM: "create-room",
  JOIN_ROOM: "join-room",
  SPECTATE_ROOM: "spectate-room",
  BACK: "back",
  // Teclado numérico da tela "Entrar": um dígito (option.key), apagar o
  // último e entrar na sala com o código digitado.
  KEY: "key",
  DELETE: "delete",
  ENTER: "enter",
  // Seleção do time: marcar/desmarcar um professor (option.name) e confirmar.
  PICK: "pick",
  CONFIRM_TEAM: "confirm-team",
  // Tutorial: próxima página (na última, segue para a partida) e pular.
  NEXT: "next",
  SKIP: "skip",
});

// Para onde "Voltar"/"Cancelar" leva em cada tela.
export const MENU_BACK = Object.freeze({
  [MENU_SCREENS.VERSUS]: MENU_SCREENS.HOME,
  [MENU_SCREENS.CREDITS]: MENU_SCREENS.HOME,
  [MENU_SCREENS.AUDIO_SETTINGS]: MENU_SCREENS.HOME,
  [MENU_SCREENS.HOSTING]: MENU_SCREENS.VERSUS,
  [MENU_SCREENS.JOIN]: MENU_SCREENS.VERSUS,
});

// Teclado da tela "Entrar", linha a linha (3 colunas).
export const KEYPAD_KEYS = Object.freeze([
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["delete", "0", "enter"],
]);
export const KEYPAD_LABELS = Object.freeze({ delete: "Apagar", enter: "Entrar" });

// Botões de cada tela, de cima para baixo. `soon`: ainda não existe
// (aparece cinza e só mostra o aviso).
export const MENU_OPTIONS = Object.freeze({
  [MENU_SCREENS.HOME]: Object.freeze([
    { action: MENU_ACTIONS.VS_CPU, label: "J1 x COMP" },
    { action: MENU_ACTIONS.VS_PLAYER, label: "J1 x J2" },
    { action: MENU_ACTIONS.CREDITS, label: "Creditos" },
    { action: MENU_ACTIONS.AUDIO_SETTINGS, label: "Som" },
  ]),
  [MENU_SCREENS.VERSUS]: Object.freeze([
    { action: MENU_ACTIONS.CREATE_ROOM, label: "Criar sala" },
    { action: MENU_ACTIONS.JOIN_ROOM, label: "Entrar" },
    { action: MENU_ACTIONS.SPECTATE_ROOM, label: "Espectador" },
    { action: MENU_ACTIONS.BACK, label: "Voltar" },
  ]),
  [MENU_SCREENS.CREDITS]: Object.freeze([
    { action: MENU_ACTIONS.BACK, label: "Voltar" },
  ]),
  [MENU_SCREENS.AUDIO_SETTINGS]: Object.freeze([
    { action: MENU_ACTIONS.BACK, label: "Voltar" },
  ]),
  [MENU_SCREENS.HOSTING]: Object.freeze([
    { action: MENU_ACTIONS.BACK, label: "Cancelar" },
  ]),
  // O teclado (KEYPAD_KEYS) fica acima deste botão.
  [MENU_SCREENS.JOIN]: Object.freeze([
    { action: MENU_ACTIONS.BACK, label: "Voltar" },
  ]),
});

export const MENU_TEXTS = Object.freeze({
  title: "POKE PROFS",
  [MENU_SCREENS.HOME]: "Escolha o modo de jogo",
  [MENU_SCREENS.AUDIO_SETTINGS]: "Configure musica e efeitos",
  [MENU_SCREENS.VERSUS]: "J1 x J2: um cria a sala, o outro entra",
  [MENU_SCREENS.HOSTING]: "Sala criada! Passe o codigo:",
  [MENU_SCREENS.JOIN]: "Digite o codigo da sala",
  spectateJoin: "Espectador: digite o codigo da sala",
  [MENU_SCREENS.TEAM]: "Escolha 3 PokeProfs",
  soon: "Em breve",
  tutorialTitle: "COMO JOGAR",
});

// Tutorial antes de TODA partida (J1 x COMP e J1 x J2), com "Pular": numa
// apresentação várias pessoas usam o mesmo headset (decisão do usuário em
// 10/12). Uma página por tema; `chart`: mostra o pentágono de vantagens no
// painel ao lado (MENU_LAYOUT.chartPanel). Parágrafos separados por linha em
// branco.
export const TUTORIAL_PAGES = Object.freeze([
  {
    title: "Objetivo",
    text: [
      "Cada treinador leva 3 PokeProfs (os professores), um em cada pokebola.",
      "Derrube os 3 do adversario para vencer.",
      "A cada turno os dois escolhem uma acao. O PokeProf mais rapido (VEL) age primeiro.",
    ],
  },
  {
    title: "Pegar a pokebola",
    text: [
      "As pokebolas ficam no suporte a sua direita. Jogue uma no campo: quando ela cai, o PokeProf sai. Um em campo por vez.",
      "Maos: faca pinca (polegar + indicador) na bola e solte os dedos ao jogar.",
      "Controle: aponte o laser, segure o gatilho e solte ao jogar. O analogico afasta ou puxa a bola.",
      "Computador: clique na bola e clique de novo para jogar.",
    ],
  },
  {
    title: "Tipos: vantagem e fraqueza",
    chart: true,
    text: [
      "Cada PokeProf tem um tipo, com um simbolo. A seta A -> B quer dizer: A vence B.",
      "Contra quem ele vence: dano x1,5. Contra quem vence ele: so x0,67.",
      "Cada um tem 1 golpe de outro tipo, forte contra quem vence ele.",
      "O quadro ao lado tambem fica no suporte das pokebolas e na escolha do time.",
    ],
  },
  {
    title: "Menu de batalha",
    text: [
      "Com seu PokeProf em campo, o menu aparece a sua esquerda. Use o laser, o dedo ou o mouse.",
      "Ataque: o simbolo e o tipo do golpe. Embaixo, o dano estimado (SUPER = x1,5, FRACO = x0,67), a precisao e o PP.",
      "PowerUps: ATQ, VEL ou DEF no turno seguinte, ou cura. Trocar PokeProf gasta o turno.",
      "Em cima do menu, os cartoes mostram a vida dos PokeProfs em campo.",
    ],
  },
]);

// Créditos (por enquanto, piada interna): tela branca com a foto real do
// Murilo (separada dos retratos 3D dos professores).
export const CREDITS_IMAGE = "assets/img/Murilo_creditos.jpg";

// Painel (m): à frente da cabeça, um pouco abaixo dos olhos.
//   minHeight: o centro nunca fica abaixo disto (cabeça ainda sem posição).
//   Ao entrar/sair do VR o headset corrige a posição da cabeça nos
//   primeiros quadros: durante followMs o painel acompanha a cabeça a cada
//   quadro (só com ela acima de headReadyHeight). Depois, se ficar a mais
//   de maxDistance da cabeça ou mais de maxBelow abaixo dela, volta para a
//   frente dela.
export const MENU_LAYOUT = Object.freeze({
  distance: 1.4,
  scale: 1.38,
  drop: 0.15,
  minHeight: 0.9,
  headReadyHeight: 0.5,
  followMs: 2500,
  maxDistance: 3,
  maxBelow: 1,
  width: 0.9,
  height: 0.8,
  homeHeight: 0.94,
  audioSettingsHeight: 0.94,
  button: Object.freeze({ width: 0.5, height: 0.1, gap: 0.03 }),
  creditsImage: 0.5,
  // Tela "Entrar": painel mais alto, teclado 3 x 4 e o código digitado.
  joinHeight: 1.02,
  // Tutorial: painel mais alto e 3 botões numa linha embaixo.
  tutorialHeight: 1.06,
  tutorialButton: Object.freeze({ width: 0.26, height: 0.09 }),
  // Pentágono de vantagens num painel ao lado (à direita), virado para a
  // cabeça: na página de tipos do tutorial e na seleção do time. size: lado
  // do pentágono; gap: espaço até o painel principal (m).
  chartPanel: Object.freeze({ size: 0.8, gap: 0.05 }),
  key: Object.freeze({ width: 0.16, height: 0.08, gap: 0.02 }),
});

export const MENU_COLORS = Object.freeze({
  panel: "#1d2533",
  credits: "#ffffff",
  title: "#ffd23f",
  subtitle: "#c9d6ea",
  status: "#ffd23f",
  error: "#ff6b5e",
  code: "#ffffff",
});
