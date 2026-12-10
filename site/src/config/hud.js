// Menu de batalha (HUD) que acompanha o jogador pelo lado esquerdo.
// Textos sem acento: a fonte padrão do A-Frame não tem esses caracteres.

// Posição relativa à cabeça: ângulo do centro do painel para a esquerda
// (graus), distância horizontal e quanto fica abaixo dos olhos (m).
// 10/12: com 44° o registro e o cartão do adversário (à esquerda do painel)
// iam até ~85°, e o jogador tinha de virar a cabeça para trás. Com 26° o
// painel começa ~13° à esquerda do centro (o meio do campo fica livre) e o
// HUD inteiro cabe em ~60° (20° ficou perto demais do centro, pediu o
// usuário). Mais perto (0,65 m, mais fácil de alcançar com a pinça). Com as
// letras maiores (config/text.js) o painel ficou ~28% mais largo: 28° mantém
// a borda de dentro ~11° à esquerda do centro.
export const HUD_ANGLE_DEG = 28;
export const HUD_DISTANCE = 0.65;
export const HUD_DROP = 0.33;
export const HUD_SCALE = 0.7;
// Distância do olho ao HUD em unidades do HUD (medidas abaixo, antes da
// escala): base para o tamanho das letras (domain/text.js → wrapCount).
export const HUD_VIEW_DISTANCE = Math.hypot(HUD_DISTANCE, HUD_DROP) / HUD_SCALE;
// O HUD segue o corpo (rig), não a cabeça: virar a cabeça para olhar o
// menu não o tira do lugar. Como o VR não sabe para onde o tronco aponta,
// se a cabeça ficar virada mais que HUD_RECENTER_DEG para o mesmo lado por
// HUD_RECENTER_DELAY_MS, entende-se que o corpo girou e o HUD vem junto,
// suavemente (HUD_RECENTER_RATE, 1/s).
export const HUD_RECENTER_DEG = 100;
export const HUD_RECENTER_DELAY_MS = 1200;
export const HUD_RECENTER_RATE = 5;
// Folga para movimentos da cabeça (m): inclinar até isto para alcançar um
// botão não move o HUD; andar de verdade além disso o arrasta junto.
export const HUD_POSITION_SLACK = 0.3;
export const HUD_HEIGHT_SLACK = 0.15;

// Medidas em m, antes de HUD_SCALE. Tamanho dos botões e espaço entre eles.
export const HUD_BUTTON = Object.freeze({ width: 0.26, height: 0.085, gap: 0.015 });
// Painel: margem em volta, faixas do título e do status e a linha colorida
// do jogador no topo.
export const HUD_LAYOUT = Object.freeze({ padding: 0.014, title: 0.055, status: 0.045, stripe: 0.006 });
// Espaço entre o painel e o cartão do PokeProf em campo, acima dele (m).
export const HUD_CARD_GAP = 0.015;
// No modo compacto (turno resolvendo) os cartões encolhem para isto: a vida
// continua legível e a luta fica mais à vista.
export const HUD_COMPACT_CARD_SCALE = 0.8;
// Distância máxima da pinça até o botão para apertá-lo (mão rastreada).
export const HUD_PINCH_REACH = 0.05;
// Quanto tempo a mensagem de status fica na tela (ms).
export const HUD_STATUS_MS = 2500;

export const HUD_COLORS = Object.freeze({
  panel: "#1d2533",
  button: "#3a4a63",
  buttonHover: "#ffd23f",
  text: "#ffffff",
  textHover: "#1d1d1d",
  disabled: "#5b5f66",
});

// Badge dos power-ups (o que fazem), numa linha menor embaixo do nome.
export const HUD_DETAIL = Object.freeze({ labelLift: 0.016, rowY: -0.02, badgeWidth: 0.23, badgeHeight: 0.026 });
export const HUD_BADGE_COLORS = Object.freeze({
  attack: "#e0533d",
  speed: "#d9a400",
  defense: "#3b7dd8",
  heal: "#2e9e4f",
});
export const HUD_DETAIL_COLOR = "#c9d6ea";
// Botão de ataque (página "Ataque", linhas mais altas): símbolo do tipo do
// golpe à esquerda (utils/type-icon.js), nome em cima e o detalhe em duas
// linhas de letra maior ("~37 dano SUPER" / "100% | PP 15/15"), colorido
// pela efetividade contra o PokeProf do adversário em campo. textWidth:
// área de texto à direita do símbolo. O "Voltar" dessa página tem a altura
// normal.
export const HUD_ATTACK_BUTTON = Object.freeze({
  height: 0.12, icon: 0.05, textWidth: 0.196, labelY: 0.034, detailY: -0.016,
});
export const HUD_EFFECT_COLORS = Object.freeze({ strong: "#7dff8a", weak: "#ff8a75" });

export const HUD_PAGES = Object.freeze({
  MAIN: "main", ATTACK: "attack", POWERUP: "powerup", GAME_OVER: "gameover",
});

export const HUD_ACTIONS = Object.freeze({
  ATTACK: "attack",
  POWERUP: "powerup",
  SWITCH: "switch",
  GIVE_UP: "giveup",
  BACK: "back",
  PLAY_AGAIN: "playagain",
  // Fim de jogo: volta para a tela inicial (sistema "game-flow").
  MENU: "menu",
});

export const MAIN_OPTIONS = Object.freeze([
  { action: HUD_ACTIONS.ATTACK, label: "Ataque" },
  { action: HUD_ACTIONS.POWERUP, label: "PowerUps" },
  { action: HUD_ACTIONS.SWITCH, label: "Trocar PokeProf" },
  { action: HUD_ACTIONS.GIVE_UP, label: "Desistir" },
]);

export const GAME_OVER_OPTIONS = Object.freeze([
  { action: HUD_ACTIONS.PLAY_AGAIN, label: "Jogar de novo" },
  { action: HUD_ACTIONS.MENU, label: "Menu" },
]);

export const HUD_TEXTS = Object.freeze({
  // Status sem mensagem enquanto o turno espera a escolha do jogador.
  yourTurn: "Sua vez: escolha uma acao",
  waiting: "Aguardando adversario...",
  resolving: "Resolvendo o turno...",
  win: "Voce venceu!",
  lose: "Voce perdeu!",
});
export const HUD_RESULT_COLORS = Object.freeze({ win: "#4cd964", lose: "#ff6b5e" });

// Ataques e power-ups do menu: config/battle.js.

// Registro de batalha: painel do lado de FORA do menu (à esquerda, longe do
// campo) com as últimas ações. Mesma largura do painel e dos cartões (o do
// adversário fica em cima dele).
export const HUD_LOG = Object.freeze({ lines: 5, lineHeight: 0.034, gap: 0.015 });
export const HUD_LOG_COLORS = Object.freeze({ p1: "#7fb6ff", p2: "#ff8a75", turn: "#9aa4b5" });
