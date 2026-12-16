// Medidas e cores da arena. Campo de 10 x 16 m centrado na origem; o
// jogador começa perto de z = +7 olhando para -z (lado do adversário).
// Quadra de areia cercada, arquibancada de madeira e fachada com a cara do
// Inteli: modelos do Blender (blender/scripts/arena.py, que repete as medidas
// de WALL, BLEACHERS e BUILDING — mudou aqui, reexporte de lá).

export const COLORS = Object.freeze({
  grass: "#5c9c55",
  line: "#ffffff",
  pole: "#6b6b6b",
});

export const ARENA_MODEL_DIR = "assets/models/arena";
export const ARENA_MODELS = Object.freeze({
  fence: `${ARENA_MODEL_DIR}/cerca.glb`,
  bleachers: `${ARENA_MODEL_DIR}/arquibancada.glb`,
  building: `${ARENA_MODEL_DIR}/predio.glb`,
  crowd: `${ARENA_MODEL_DIR}/plateia.glb`,
  trainer: `${ARENA_MODEL_DIR}/treinador.glb`,
});

// Areia: cobre todo o lado de dentro da cerca; a textura repete a cada `tile` m.
export const SAND = Object.freeze({ src: `${ARENA_MODEL_DIR}/areia.jpg`, tile: 2 });

export const GROUND_SIZE = 60;
export const FIELD = Object.freeze({ width: 10, length: 16 });
export const LINE_WIDTH = 0.1;
export const TRAINER_BOX_Z = 6.9;

// Cada camada desenhada no chão sobe alguns milímetros para não "piscar"
// (z-fighting) com a de baixo.
export const FLOOR_LAYER = 0.005;

// Cerca (base de blocos + tela amarela): o lado de dentro fica em x = ±7 e z = ±10.
export const WALL = Object.freeze({
  innerHalfWidth: 7,
  innerHalfLength: 10,
  thickness: 0.3,
  height: 1.0,
});

// Limite da arena para as pokébolas: o lado de dentro das muretas. Bola
// solta além disto (arquibancada, em cima da mureta, fora do estádio) não
// solta o PokeProf e volta voando para o suporte (ver ball-rack).
export const ARENA_BOUNDS = Object.freeze({
  halfWidth: WALL.innerHalfWidth,
  halfLength: WALL.innerHalfLength,
});

// Arquibancada de madeira (lado esquerdo, x < 0): degraus de 45 cm, escada no
// meio e grade no alto (backWall = a grade, para as pokébolas não passarem).
export const BLEACHERS = Object.freeze({
  firstStepX: 7.8,
  stepWidth: 0.8,
  stepHeights: [0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.15],
  length: 18,
  backWall: { x: 13.35, width: 0.1, height: 4.25 },
});

// Fachada do prédio (lado direito, de frente para a quadra): caixa física do
// terraço até o fundo, para a pokébola não atravessar a parede.
export const BUILDING = Object.freeze({
  front: 15,
  terrace: 2.5,
  depth: 10,
  halfWidth: 13,
  height: 7.9,
});

export const LIGHT_TOWERS = Object.freeze({
  halfX: 12,
  halfZ: 11,
  height: 8,
});
