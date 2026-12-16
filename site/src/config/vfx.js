// ======================================================================
// EFEITOS VISUAIS DOS GOLPES (components/scene/attack-vfx.js)
// ======================================================================
//
// Chave = id do golpe (config/teachers.js → attacks). Golpe sem entrada
// aqui não tem efeito (os golpes padrão, por enquanto).
//
//   origin    de onde sai: um ponto do modelo do atacante ("pen", "mustache",
//             "hand", "mouth": config/teacher-models.js → anchors) ou
//             "target" (aparece direto no alvo).
//   kind      "projectile" (bola que voa com rastro), "stream" (jato
//             contínuo de fumaça), "mark" (marca no alvo), "model" (um .glb
//             que voa girando em arco: `model`, `size` = maior medida em m,
//             `spin` rad/s, `arc` m; com `aim`, voa de ponta como um dardo,
//             seguindo a curva, sem girar: a ponta é o +Z do .glb), "shout"
//             (anéis de som saindo da boca: `color`, `words` opcional),
//             "laugh" (fila de letras `letters` pulando da boca até o alvo,
//             uma a cada `every` ms: `color`) ou "cloud" (nuvem com chuva sobre o
//             alvo: `cloud`, `rain`), "run" (um .glb que corre pelo chão aos
//             pulinhos até o alvo: `model`, `size`, `hop` m, `hops`), "bolt"
//             (raio tremeluzente: `core`, `color`) ou "spiral" (três fios
//             girando em espiral até o alvo: `colors`, `turns`, `radius`),
//             "quake" (onda de choque rasteira saindo do chão: anéis que
//             correm pelo chão até o alvo, com poeira e faíscas: `color`,
//             `rings`) ou "dizzy" (pontos de interrogação girando sobre a
//             cabeça do alvo: `color`, `marks`, `duration`) ou "screen" (tela
//             gigante na frente do alvo, virada para a câmera: `color`,
//             `face`, `text`, `duration`).
//   arc       (projectile) altura do arco em m (padrão 0,25; 0 = reto).
//   lastPp    (opcional) id de outro efeito usado quando o golpe gasta o
//             último PP (fxFor).
//   launchAt  ms depois do início do golpe (casado com a animação).
//   travel    ms até chegar ao alvo (projectile/stream).
//   duration  ms emitindo (stream).
//   smokeTrail  puffs de fumaça por quadro no rastro (projectile; padrão 0,6).
// Cores em hex. O alvo reage (animação "Dano") no impacto:
// launchAt + travel (ver impactDelay).

// Grito com anéis de som (Senhores e Senhoritas do Murilo e a Imitação do Nicola).
const SHOUT_FX = Object.freeze({
  origin: "mouth", kind: "shout", launchAt: 400, travel: 600, duration: 850,
  color: "#8fd3ff", fire: ["#ffffff", "#8fd3ff"], smoke: "#d8f0ff",
});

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

  // ---------------- Murilo ----------------
  // Arremessa a pokébola (quadro 16): ela voa girando e "captura" com um clarão.
  capturar: Object.freeze({
    origin: "hand", kind: "model", launchAt: 520, travel: 650,
    model: "assets/models/pokeball-pack-brynleabuilds/pokeball.glb", size: 0.22, spin: 14, arc: 0.6,
    fire: ["#ffffff", "#ff3b30"], smoke: "#e8e8e8", lastPp: "capturar-filho",
  }),
  // Easter egg (último PP de Capturar): arremessa o filho (quadro 29), que chega
  // dando choque amarelo.
  "capturar-filho": Object.freeze({
    origin: "hand", kind: "model", launchAt: 940, travel: 800,
    model: "assets/models/professores/murilo_filho.glb", size: 0.6, spin: 9, arc: 0.9,
    fire: ["#fff36b", "#ffc81e"], smoke: "#fff4b0",
  }),
  // Grito (quadros 12 a 38): anéis de som azuis (tipo água) da boca até o alvo.
  "senhores-e-senhoritas": SHOUT_FX,
  // Gargalhada (quadros 11 a 41): "H A H A H A..." sai da boca letra por letra,
  // pulando em fila até o alvo (de longe dá para ver a risada avançando).
  "risada-ensurdecedora": Object.freeze({
    origin: "mouth", kind: "laugh", launchAt: 330, travel: 900, duration: 1000, every: 100,
    letters: "HA", color: "#ffe066", fire: ["#ffffff", "#ffe066"], smoke: "#fff3c4",
  }),
  // Aponta para o adversário (quadro 12): nuvem preta em cima dele, com chuva.
  "peso-na-consciencia": Object.freeze({
    origin: "target", kind: "cloud", launchAt: 400, travel: 350, duration: 1700,
    cloud: "#2a2a33", rain: "#5aa9ff", fire: ["#ffffff", "#5aa9ff"], smoke: "#2a2a33",
  }),

  // ---------------- Fabi ----------------
  // O cachorro dispara (quadro 13) e corre aos pulinhos até o adversário: mordida + poeira.
  cachorrada: Object.freeze({
    origin: "dog", kind: "run", launchAt: 430, travel: 950,
    model: "assets/models/professores/fabi_cao.glb", size: 0.4, hop: 0.07, hops: 7,
    fire: ["#ffffff", "#d9a066"], smoke: "#c9b49a",
  }),
  // Os hashis saem da mão dela (quadro 18) gigantes e voam de ponta, como dardos.
  sayonaralho: Object.freeze({
    origin: "hand", kind: "model", launchAt: 600, travel: 600,
    model: "assets/models/professores/fabi_hashi.glb", size: 0.9, spin: 0, arc: 0.35, aim: true,
    fire: ["#ffffff", "#d9b36a"], smoke: "#f4efe6",
  }),
  // Mãos juntas à frente (quadros 8 a 34): raio verde tremeluzente (tipo grama).
  "raio-verde": Object.freeze({
    origin: "hand", kind: "bolt", launchAt: 300, travel: 120, duration: 850,
    core: "#eaffdc", color: "#5cff4d", fire: ["#eaffdc", "#5cff4d"], smoke: "#2e6b2a",
  }),
  // Depois da voltinha (quadro 23): espiral roxa de três fios até o alvo.
  tda: Object.freeze({
    origin: "hand", kind: "spiral", launchAt: 760, travel: 700, duration: 450,
    colors: ["#c06bff", "#ff5ce6"], turns: 3.5, radius: 0.16,
    fire: ["#f3d9ff", "#c06bff"], smoke: "#4a1f6b",
  }),

  // ---------------- André (elétrico) ----------------
  // Peteleco (quadro 12): faísca pequena e rapidíssima, em linha reta, que
  // estoura no alvo.
  peteleco: Object.freeze({
    origin: "flick", kind: "projectile", launchAt: 400, travel: 230, arc: 0,
    core: "#ffffff", fire: ["#7fd8ff", "#ffe14d"], smoke: "#9fb7c9", size: 0.13, smokeTrail: 0,
  }),
  // IAI (quadros 12 a 36): grito com anéis elétricos amarelos e o "IAI" voando.
  iai: Object.freeze({
    origin: "mouth", kind: "shout", launchAt: 400, travel: 600, duration: 800,
    color: "#ffe14d", words: "IAI", fire: ["#ffffff", "#ffe14d"], smoke: "#fff3b0",
  }),
  // Que? (quadro 10): pontos de interrogação elétricos girando na cabeça do alvo.
  que: Object.freeze({
    origin: "target", kind: "dizzy", launchAt: 330, travel: 250, duration: 1600, marks: 3,
    color: "#ffe14d", fire: ["#ffffff", "#7fd8ff"], smoke: "#fff3b0",
  }),
  // Sai Cachorro (quadro 20: bate a chave no chão): onda de choque rasteira
  // correndo pelo chão até o adversário, com poeira e faíscas.
  "sai-cachorro": Object.freeze({
    origin: "tool", kind: "quake", launchAt: 667, travel: 650, rings: 6,
    color: "#ffe14d", fire: ["#ffffff", "#7fd8ff"], smoke: "#c9b49a",
  }),

  // ---------------- Nicola (metal) ----------------
  // Imitação: o mesmo grito do Murilo (quadros 12 a 38).
  imitacao: SHOUT_FX,
  // Tira a paçoca do bolso e arremessa (quadro 16): ela voa girando e esfarela no alvo.
  pacoca: Object.freeze({
    origin: "hand", kind: "model", launchAt: 500, travel: 650,
    model: "assets/models/professores/nicola_pacoca.glb", size: 0.24, spin: 12, arc: 0.5,
    fire: ["#fff1d6", "#d9a35b"], smoke: "#d8b98a",
  }),
  // Desce o notebook fechado (quadro 14): lâmina de metal brilhante que corta o ar.
  notebookada: Object.freeze({
    origin: "tool", kind: "projectile", launchAt: 433, travel: 450, arc: 0.1,
    core: "#eef3f8", fire: ["#9fb3c8", "#ffffff"], smoke: "#6b7480", size: 0.26, smokeTrail: 1,
  }),
  // Abre o notebook para o adversário (quadro 18): tela azul gigante na cara dele.
  "tela-azul": Object.freeze({
    origin: "target", kind: "screen", launchAt: 567, duration: 1300,
    color: "#1565d8", face: ":(", text: "TELA AZUL", fire: ["#ffffff", "#5c9dff"], smoke: "#0b3b8c",
  }),

  // ---------------- Michele (fada) ----------------
  // O gatinho dispara (quadro 13) e corre aos pulinhos até o adversário: arranhada + brilho fada.
  gataiada: Object.freeze({
    origin: "cat", kind: "run", launchAt: 430, travel: 950,
    model: "assets/models/professores/michele_gato.glb", size: 0.4, hop: 0.09, hops: 7,
    fire: ["#ffffff", "#ff8fd8"], smoke: "#f7d6ea",
  }),
  // Mãos à frente (quadros 8 a 34): raio azul tremeluzente (tipo água, cobertura).
  "correcao-de-faltas": Object.freeze({
    origin: "hand", kind: "bolt", launchAt: 300, travel: 120, duration: 850,
    core: "#e8f8ff", color: "#4db8ff", fire: ["#e8f8ff", "#4db8ff"], smoke: "#1e5b8c",
  }),
  // Arremessa a carta de demissão (quadro 16): papel desliza reto de frente até o adversário.
  demissao: Object.freeze({
    origin: "hand", kind: "model", launchAt: 530, travel: 620,
    model: "assets/models/professores/michele_demissao.glb", size: 0.48, spin: 0, arc: 0.22, aim: true,
    fire: ["#ffffff", "#ff5c7c"], smoke: "#f5e6e8",
  }),
  // Lança um coração gigante brilhante com as duas mãos (quadro 20).
  "amor-de-mae": Object.freeze({
    origin: "heart", kind: "model", launchAt: 670, travel: 650,
    model: "assets/models/professores/michele_coracao.glb", size: 0.78, spin: 0, arc: 0.35, aim: true,
    fire: ["#ffffff", "#ff4f9a"], smoke: "#ffc7e2",
  }),
});

// Efeito ao desmaiar, por professor (nome em config/teachers.js). Começa
// `after` ms depois de o golpe chegar (quando a animação "Desmaio" começa).
//   kind "poof": explosão de fumaça no chão, com fagulhas (`fire`, `smoke`).
//   kind "drop": um .glb (`model`, `size` = maior medida em m) despenca de
//        `from` m em `fall` ms e fica em cima do professor, com a base a
//        `rest` × altura dele, até ele voltar para a bola.
export const FAINT_FX = Object.freeze({
  // Bate no chão (quadro 42 do "Desmaio") e explode em fumaça; a fumaça
  // baixa e ele fica deitado, com a caneta caída à frente.
  Rodinha: Object.freeze({
    kind: "poof", after: 1350, fire: ["#ff3b1f", "#ffb347"], smoke: "#6e6e6e",
  }),
  // Olha para cima, tranquilo, e acena; o moai cai no quadro 25 do "Desmaio"
  // (after + fall = 800 ms) e o deixa achatado (22% da altura).
  Nicola: Object.freeze({
    kind: "drop", after: 400, fall: 400, from: 3.5, rest: 0.2,
    model: "assets/models/professores/nicola_moai.glb", size: 1.5,
    fire: ["#ffffff", "#c9b49a"], smoke: "#b9ad97",
  }),
});

/** Efeito de desmaio do professor `name`, ou null. */
export function faintFxFor(name) {
  return FAINT_FX[name] || null;
}

// Limite de partículas vivas (Quest): acima disso, as novas são ignoradas.
export const MAX_PARTICLES = 700;

// Altura do "peito" do PokeProf, como fração da altura dele: mira dos
// efeitos e origem quando o modelo não tem o ponto pedido.
export const FX_AIM_RATIO = 0.58;

// Golpe que erra passa ao lado do alvo e segue esta distância (m).
export const MISS_OFFSET = 0.8;

// Duração (ms) da marca "REPROVADO".
export const MARK_DURATION = 1100;

/**
 * Efeito do golpe `attackId`, considerando a variante de último PP
 * (`ppLeft` = PP que sobrou depois de usar). null se não houver efeito.
 */
export function fxFor(attackId, ppLeft = null) {
  const fx = ATTACK_FX[attackId];
  if (fx?.lastPp && ppLeft === 0) {
    return ATTACK_FX[fx.lastPp] || fx;
  }
  return fx || null;
}

/** ms entre o início do golpe e o impacto no alvo (null se não houver efeito). */
export function impactDelay(attackId, ppLeft = null) {
  const fx = fxFor(attackId, ppLeft);
  if (!fx) {
    return null;
  }
  return fx.launchAt + (fx.travel || 0);
}
