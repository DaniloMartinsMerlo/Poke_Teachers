// Seleção do time antes da partida (tela "team" do menu inicial e sistema
// "team"). Textos sem acento: a fonte padrão do A-Frame não tem esses
// caracteres.

// Quantos PokeProfs cada jogador leva (= bolas do suporte).
export const TEAM_SIZE = 3;

export const TEAM_TEXTS = Object.freeze({
  subtitle: "Escolha 3 PokeProfs",
  confirm: "Confirmar",
  waiting: "Aguardando o adversario escolher...",
  starting: "Times prontos! Comecando...",
});

// Cartões da tela de seleção (m): 2 colunas; foto à esquerda, nome e tipo
// à direita; número da ordem escolhida no canto.
export const TEAM_LAYOUT = Object.freeze({
  columns: 2,
  card: Object.freeze({ width: 0.4, height: 0.15, gap: 0.025 }),
  photo: 0.12,
  // Altura do painel = topo (título/subtítulo) + linhas de cartões + botões + status.
  top: 0.26,
  bottom: 0.2,
});

export const TEAM_COLORS = Object.freeze({
  card: "#3a4a63",
  picked: "#2e9e4f",
  order: "#ffd23f",
});

// Fases da seleção (sistema "team"): escolhendo, esperando o adversário
// (J1 x J2) e pronta (a partida vai começar).
export const TEAM_PHASES = Object.freeze({ IDLE: "idle", PICKING: "picking", WAITING: "waiting", DONE: "done" });
