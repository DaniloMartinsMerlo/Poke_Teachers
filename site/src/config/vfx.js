// ======================================================================
// EFEITOS VISUAIS DOS GOLPES (components/scene/attack-vfx.js)
// ======================================================================
//
// Chave = id do golpe (config/teachers.js → attacks). Golpe sem entrada
// aqui não tem efeito (os golpes padrão, por enquanto).
//
//   origin    de onde sai: "pen" (ponta da caneta), "mustache" (bigode) ou
//             "target" (aparece direto no alvo). Os pontos vêm dos nós do
//             modelo (config/teacher-models.js → anchors).
//   kind      "projectile" (bola que voa com rastro), "stream" (jato
//             contínuo de fumaça) ou "mark" (marca no alvo).
//   launchAt  ms depois do início do golpe (casado com a animação).
//   travel    ms até chegar ao alvo (projectile/stream).
//   duration  ms emitindo (stream).
//   smokeTrail  puffs de fumaça por quadro no rastro (projectile; padrão 0,6).
// Cores em hex. O alvo reage (animação "Dano") no impacto:
// launchAt + travel (ver impactDelay).

export const ATTACK_FX = Object.freeze({
  // Desce a caneta (quadro 17 de 30 fps) e lança uma bola de fogo.
  canetada: Object.freeze({
    origin: "pen", kind: "projectile", launchAt: 530, travel: 450,
    core: "#ffd27a", fire: ["#ff3b1f", "#ff9a1f"], smoke: "#4a4a4a", size: 0.28,
  }),
  // Cabeçada (quadro 14): o bigode dispara uma onda escura (rastro grosso de
  // fumaça marrom) com brasas.
  bigodada: Object.freeze({
    origin: "mustache", kind: "projectile", launchAt: 450, travel: 500,
    core: "#5a2a12", fire: ["#ff4a1f", "#ffb347"], smoke: "#2b2018", size: 0.34, smokeTrail: 3,
  }),
  // Aponta a caneta e segura (quadros 8 a 40): jato de fumaça com brasas.
  "fumaca-neles": Object.freeze({
    origin: "pen", kind: "stream", launchAt: 270, travel: 650, duration: 1050,
    fire: ["#ff5a1f", "#ffb01f"], smoke: "#8d8d8d",
  }),
  // Começa a balançar a caneta dizendo "não" (quadro 13): X vermelho e
  // "REPROVADO" carimbados no alvo, com chamas.
  reprovar: Object.freeze({
    origin: "target", kind: "mark", launchAt: 430,
    mark: "#e3201b", fire: ["#ff3b1f", "#ff9a1f"], smoke: "#3a3a3a", text: "REPROVADO",
  }),
});

// Limite de partículas vivas (Quest): acima disso, as novas são ignoradas.
export const MAX_PARTICLES = 700;

// Altura do "peito" do PokeProf, como fração da altura dele: mira dos
// efeitos e origem quando o modelo não tem o ponto pedido.
export const FX_AIM_RATIO = 0.58;

// Golpe que erra passa ao lado do alvo e segue esta distância (m).
export const MISS_OFFSET = 0.8;

// Duração (ms) da marca "REPROVADO".
export const MARK_DURATION = 1100;

/** ms entre o início do golpe e o impacto no alvo (null se não houver efeito). */
export function impactDelay(attackId) {
  const fx = ATTACK_FX[attackId];
  if (!fx) {
    return null;
  }
  return fx.launchAt + (fx.travel || 0);
}
