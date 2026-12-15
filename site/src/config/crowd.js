// ======================================================================
// PLATEIA DA ARQUIBANCADA — arquétipos, paleta de roupas e reações
// ======================================================================
// Os 8 arquétipos vêm de site/assets/models/arena/plateia.glb
// (gerado por blender/scripts/crowd.py), cada um com 4 partes articuladas:
//   <nome>_Corpo, <nome>_Cabeca, <nome>_BracoL, <nome>_BracoR
// O material "CR_Roupa" é trocado em tempo de execução por cores da paleta.

export const CROWD_SHIRT_MATERIAL = "CR_Roupa";

export const CROWD_ARCHETYPES = Object.freeze([
  { id: "HomemA", category: "man" },
  { id: "HomemB", category: "man" },
  { id: "HomemC", category: "man" },
  { id: "MulherA", category: "woman" },
  { id: "MulherB", category: "woman" },
  { id: "MulherC", category: "woman" },
  { id: "CriancaA", category: "child" },
  { id: "CriancaB", category: "child" },
].map(Object.freeze));

// Cores de camiseta/vestido distribuídas entre os espectadores.
export const CROWD_SHIRT_PALETTE = Object.freeze([
  "#E05246", // vermelho coral
  "#3B82C4", // azul vibrante
  "#F2B830", // amarelo mostarda
  "#4EA864", // verde folha
  "#7C56B5", // roxo Inteli
  "#EE7B30", // laranja
  "#38A3A5", // azul petróleo
  "#E05B8C", // rosa
  "#F0EDE6", // branco gelo
  "#324A5E", // azul marinho
]);

// Área ocupável nos degraus da arquibancada (evita a escada central |z| < 1.35
// e mantém folga nas bordas da arquibancada de 18 m).
export const CROWD_LAYOUT = Object.freeze({
  seed: 20261215,
  count: 34,
  stairClearHalfZ: 1.45,
  edgeMarginZ: 0.65,
  minSpacingZ: 0.95,
  stepOffsetMin: 0.35, // fração da profundidade do degrau (a partir da frente)
  stepOffsetMax: 0.72,
  childMaxRow: 3,      // crianças ficam nos degraus mais baixos para boa visão
});

export const CROWD_MODES = Object.freeze({
  IDLE: "idle",
  CHEER: "cheer",       // ataque super efetivo
  GASP: "gasp",         // PokeProf desmaiou
  VICTORY: "victory",   // fim de jogo / vitória da partida
});

// Duração (s) de cada reação temporária; VICTORY dura até o reset / menu.
export const CROWD_REACTION_DURATION = Object.freeze({
  [CROWD_MODES.CHEER]: 2.2,
  [CROWD_MODES.GASP]: 2.6,
});

// Prioridade de reações simultâneas no mesmo turno (ex.: golpe super efetivo
// que também derruba o PokeProf toca GASP, e VICTORY nunca é interrompida).
export const CROWD_PRIORITY = Object.freeze({
  [CROWD_MODES.IDLE]: 0,
  [CROWD_MODES.CHEER]: 1,
  [CROWD_MODES.GASP]: 2,
  [CROWD_MODES.VICTORY]: 3,
});
