// ======================================================================
// PROFESSORES (os "pokémons" do jogo) — arquivo para balancear o jogo.
// ======================================================================
//
// Cada professor tem:
//   image    arquivo em site/assets/img/ (o nome do professor = chave)
//   hp       vida máxima
//   attack   ataque: quanto mais, mais dano causa
//   defense  defesa: reduz o dano recebido com retorno decrescente
//            (ver DEFENSE_SCALE em config/battle.js):
//              defesa 0   → recebe 100% do dano
//              defesa 50  → recebe ~67%
//              defesa 100 → recebe 50%
//              defesa 200 → recebe ~33%  (nunca chega a 0%)
//   speed    velocidade: em um turno, o mais rápido ataca primeiro
//   type     tipo (chave de TYPES): define a vantagem
//   attacks  (opcional) golpes próprios do professor, no mesmo formato de
//            ATTACKS (config/battle.js: id, label, power, accuracy, pp).
//            Sem `attacks`, o professor usa os golpes padrão (ATTACKS). Os
//            ids precisam ser únicos entre todos os professores: o efeito
//            visual (config/vfx.js) e a animação do modelo
//            (config/teacher-models.js) são escolhidos pelo id.
//            `type` (opcional) é o tipo do golpe; sem ele, o do professor.
//
// Golpe de cobertura: cada professor tem UM golpe de outro tipo (o mais
// fraco, 30 de poder), justamente o tipo oposto no hexágono, que vence os dois
// tipos que vencem ele (Fogo → Eletrico, Fada → Agua, Grama → Metal,
// Eletrico → Fogo, Agua → Fada, Metal → Grama). Contra quem tem vantagem sobre
// ele, esse golpe fraco bate mais que o mais forte (30 × 1,5 contra 60 × 0,67):
// a escolha do golpe depende do adversário em campo (testado).
//
// Vantagem por TIPO: hexágono simétrico (TYPE_CHART_ORDER) onde cada tipo
// vence os 2 seguintes, perde dos 2 anteriores e é neutro contra o oposto:
//   Fogo > Fada/Grama, Fada > Grama/Eletrico, Grama > Eletrico/Agua,
//   Eletrico > Agua/Metal, Agua > Metal/Fogo, Metal > Fogo/Fada.
// Contra o tipo que vence, o dano é multiplicado por STRONG_MULTIPLIER;
// contra o que perde, por WEAK_MULTIPLIER; neutro ou mesmo tipo, 1.
//
// Depois de mexer nos números rode `npm test`: o teste "balanceamento"
// simula todos os duelos 1x1 e falha se algum professor deixar de vencer
// quem ele deveria vencer.

import { ATTACKS } from "./battle.js";

export const TEACHER_IMAGE_DIR = "assets/img";

// Tipos: rótulo (sem acento, fonte do A-Frame) e cor no cartão.
export const TYPES = Object.freeze({
  fogo: Object.freeze({ label: "Fogo", color: "#ff8a4c" }),
  fada: Object.freeze({ label: "Fada", color: "#ff8fd8" }),
  grama: Object.freeze({ label: "Grama", color: "#7bd96f" }),
  eletrico: Object.freeze({ label: "Eletrico", color: "#ffd23f" }),
  agua: Object.freeze({ label: "Agua", color: "#5cb8ff" }),
  metal: Object.freeze({ label: "Metal", color: "#b8c4d0" }),
});

// Quais tipos cada tipo vence (hexágono: cada um vence 2, perde de 2 e é
// neutro contra o tipo oposto — sem vantagem mútua; testado em domain.test.js).
export const TYPE_BEATS = Object.freeze({
  fogo: Object.freeze(["fada", "grama"]),
  fada: Object.freeze(["grama", "eletrico"]),
  grama: Object.freeze(["eletrico", "agua"]),
  eletrico: Object.freeze(["agua", "metal"]),
  agua: Object.freeze(["metal", "fogo"]),
  metal: Object.freeze(["fogo", "fada"]),
});

// Ordem dos tipos em volta do hexágono de vantagens (lateral do suporte das
// pokébolas): cada um vence os 2 seguintes (Fogo > Fada > Grama > Eletrico >
// Agua > Metal > Fogo); as segundas vantagens formam dois triângulos internos.
export const TYPE_CHART_ORDER = Object.freeze(["fogo", "fada", "grama", "eletrico", "agua", "metal"]);

export const TEACHERS = Object.freeze({
  // Grama. Equilibrada. Calma e sorridente, com o cachorrinho do lado.
  Fabi: Object.freeze({
    image: "Fabi.png", type: "grama", hp: 100, attack: 55, defense: 45, speed: 60,
    attacks: Object.freeze([
      { id: "cachorrada", label: "Cachorrada", power: 40, accuracy: 90, pp: 10 },
      { id: "sayonaralho", label: "Sayonaralho", power: 30, accuracy: 100, pp: 15, type: "metal" },
      { id: "raio-verde", label: "Raio Verde", power: 60, accuracy: 65, pp: 5 },
      { id: "tda", label: "TDA", power: 50, accuracy: 80, pp: 8 },
    ].map(Object.freeze)),
  }),
  // Agua. Tanque: muita vida e defesa, lento. Sempre sorrindo, com o filho
  // (fantasia amarela) do lado. Capturar tem 5 PP: no último, ele arremessa o
  // filho em vez da pokébola (config/vfx.js → lastPp).
  Murilo: Object.freeze({
    image: "Murilo.jpg", type: "agua", hp: 120, attack: 45, defense: 60, speed: 40,
    attacks: Object.freeze([
      { id: "capturar", label: "Capturar", power: 60, accuracy: 65, pp: 5 },
      { id: "senhores-e-senhoritas", label: "Senhores e Senhoritas", power: 30, accuracy: 100, pp: 15, type: "fada" },
      { id: "risada-ensurdecedora", label: "Risada Ensurdecedora", power: 40, accuracy: 90, pp: 10 },
      { id: "peso-na-consciencia", label: "Peso na Consciencia", power: 50, accuracy: 80, pp: 8 },
    ].map(Object.freeze)),
  }),
  // Fogo. Rápido e forte, mas frágil. Ataca com a caneta vermelha gigante
  // (fogo e fumaça saem da ponta). Mesmos degraus de força dos golpes padrão.
  Rodinha: Object.freeze({
    image: "Rodinha.png", type: "fogo", hp: 90, attack: 65, defense: 35, speed: 70,
    attacks: Object.freeze([
      { id: "canetada", label: "Canetada", power: 40, accuracy: 90, pp: 10 },
      { id: "bigodada", label: "Bigodada", power: 30, accuracy: 100, pp: 15, type: "eletrico" },
      { id: "fumaca-neles", label: "Fumaca Neles", power: 50, accuracy: 80, pp: 8 },
      { id: "reprovar", label: "Reprovar", power: 60, accuracy: 65, pp: 5 },
    ].map(Object.freeze)),
  }),
  // Eletrico. Técnico do laboratório, calmo (e um pouco estressado), com a
  // chave inglesa gigante. O mais rápido, mas frágil.
  Andre: Object.freeze({
    image: "Andre.jpg", type: "eletrico", hp: 95, attack: 60, defense: 40, speed: 75,
    attacks: Object.freeze([
      { id: "peteleco", label: "Peteleco", power: 30, accuracy: 100, pp: 15, type: "fogo" },
      { id: "iai", label: "IAI", power: 40, accuracy: 90, pp: 10 },
      { id: "que", label: "Que?", power: 50, accuracy: 80, pp: 8 },
      { id: "sai-cachorro", label: "Sai Cachorro", power: 60, accuracy: 65, pp: 5 },
    ].map(Object.freeze)),
  }),
  // Metal. Calmo, muito calmo: defesa alta, lento. O notebook é a arma; a
  // Imitação é o "Senhores e Senhoritas" do Murilo (mesmo efeito e som).
  Nicola: Object.freeze({
    image: "Nicola.jpg", type: "metal", hp: 110, attack: 50, defense: 70, speed: 35,
    attacks: Object.freeze([
      { id: "imitacao", label: "Imitacao", power: 30, accuracy: 100, pp: 15, type: "grama" },
      { id: "pacoca", label: "Pacoca", power: 40, accuracy: 90, pp: 10 },
      { id: "notebookada", label: "Notebookada", power: 50, accuracy: 80, pp: 8 },
      { id: "tela-azul", label: "Tela Azul", power: 60, accuracy: 65, pp: 5 },
    ].map(Object.freeze)),
  }),
  // Fada. Equilibrada e resistente, com o gatinho ao lado. Correcao de Faltas
  // cobre Fogo e Metal (tipo Agua).
  Michele: Object.freeze({
    image: "Michele.jpg", type: "fada", hp: 105, attack: 55, defense: 50, speed: 55,
    attacks: Object.freeze([
      { id: "gataiada", label: "Gataiada", power: 40, accuracy: 90, pp: 10 },
      { id: "correcao-de-faltas", label: "Correcao de Faltas", power: 30, accuracy: 100, pp: 15, type: "agua" },
      { id: "demissao", label: "Demissao", power: 50, accuracy: 80, pp: 8 },
      { id: "amor-de-mae", label: "Amor de Mae", power: 60, accuracy: 65, pp: 5 },
    ].map(Object.freeze)),
  }),
});

// Bola sem professor configurado (nome desconhecido) usa estes valores.
export const DEFAULT_STATS = Object.freeze({ hp: 100, attack: 50, defense: 50, speed: 50 });

export const TEACHER_NAMES = Object.freeze(Object.keys(TEACHERS));

/** Caminho da imagem do professor, ou null se não houver. */
export function teacherImage(name) {
  const file = TEACHERS[name]?.image;
  return file ? `${TEACHER_IMAGE_DIR}/${file}` : null;
}

/** Tipo do professor (chave de TYPES), ou null. */
export function teacherType(name) {
  return TEACHERS[name]?.type ?? null;
}

/** Rótulo do tipo ("Fogo"), ou "" se não houver. */
export function typeLabel(type) {
  return TYPES[type]?.label ?? "";
}

/** Atributos base do professor (ou os padrões, se não existir). */
export function teacherStats(name) {
  const { hp, attack, defense, speed } = TEACHERS[name] || DEFAULT_STATS;
  return { hp, attack, defense, speed };
}

/** Golpes do professor: os próprios ou, sem lista, os padrão (ATTACKS). */
export function attacksOf(name) {
  return TEACHERS[name]?.attacks || ATTACKS;
}

/** Todos os golpes do jogo (padrão + próprios), sem repetir id. */
export const ALL_ATTACKS = Object.freeze([...new Map(
  [ATTACKS, ...Object.values(TEACHERS).map((t) => t.attacks || [])].flat().map((m) => [m.id, m]),
).values()]);

