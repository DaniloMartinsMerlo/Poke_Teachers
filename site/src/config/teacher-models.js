// ======================================================================
// MODELOS 3D DOS PROFESSORES (.glb exportados do Blender)
// ======================================================================
//
// Os arquivos de trabalho do Blender ficam em blender/ (fora do git); só o
// .glb exportado vai para site/assets/models/professores/. Professor sem
// modelo aqui continua com a criatura genérica (components/scene/
// generic-pokemon.js).
//
// `height` (opcional) é a altura em campo; sem ela, POKEMON_SIZE. `lastPp`
// (opcional) troca a animação do golpe quando ele é usado no último PP.
// Cada modelo tem as animações "Parado" (loop), "Dano" e "Desmaio" (termina
// deitado) e uma animação por golpe. `attacks` liga o id do golpe do jogo
// (config/teachers.js → attacks, ou ATTACKS padrão) à animação do modelo.
// `anchors` nomeia os nós do .glb de onde saem os efeitos (config/vfx.js →
// origin); o three.js tira os pontos dos nomes ("Caneta.Ponta" → "CanetaPonta").

import { POKEMON_SIZE } from "./pokemon.js";

export const TEACHER_MODEL_DIR = "assets/models/professores";

// Nomes das animações comuns a todos os modelos.
export const MODEL_CLIPS = Object.freeze({
  idle: "Parado",
  hit: "Dano",
  faint: "Desmaio",
});

// Atraso (ms) entre o golpe começar e o alvo reagir, para golpes sem efeito
// visual (com efeito, vale o impacto em config/vfx.js → impactDelay).
export const HIT_REACTION_DELAY = 500;

// Transição entre uma animação e outra (s).
export const CLIP_FADE = 0.15;

export const TEACHER_MODELS = Object.freeze({
  Rodinha: Object.freeze({
    file: "rodinha.glb",
    // Altura em campo (m): mais ou menos o peito do jogador (olhos a 1,6 m).
    height: 1.3,
    attacks: Object.freeze({
      canetada: "Canetada",
      bigodada: "Bigodada",
      "fumaca-neles": "FumacaNeles",
      reprovar: "Reprovar",
    }),
    // Nó "Caneta" do Blender: origem na ponta da caneta. "Mustache": osso do bigode.
    anchors: Object.freeze({ pen: "Caneta", mustache: "Mustache" }),
  }),
  Murilo: Object.freeze({
    file: "murilo.glb",
    // Um pouco maior que o Rodinha (ele é mais alto).
    height: 1.4,
    attacks: Object.freeze({
      capturar: "Capturar",
      "senhores-e-senhoritas": "SenhoresESenhoritas",
      "risada-ensurdecedora": "RisadaEnsurdecedora",
      "peso-na-consciencia": "PesoNaConsciencia",
    }),
    // No último PP do golpe, toca esta animação no lugar (easter egg: arremessa o filho).
    lastPp: Object.freeze({ capturar: "CapturarFilho" }),
    // "Ball": osso da pokébola na mão direita. "Mouth": osso da boca.
    anchors: Object.freeze({ hand: "Ball", mouth: "Mouth" }),
  }),
  Fabi: Object.freeze({
    file: "fabi.glb",
    // Um pouco menor que o Rodinha (ela é mais baixa).
    height: 1.25,
    attacks: Object.freeze({
      cachorrada: "Cachorrada",
      sayonaralho: "Sayonaralho",
      "raio-verde": "RaioVerde",
      tda: "TDA",
    }),
    // "Hashi": osso dos hashis na mão direita. "Dog": osso do cachorro (nos pés dele).
    anchors: Object.freeze({ hand: "Hashi", dog: "Dog" }),
  }),
  Andre: Object.freeze({
    file: "andre.glb",
    // Corpo + cabeça na altura do Rodinha e do Nicola (1,3 m): os tufos do
    // cabelo aumentam a caixa total em ~16%, por isso height = 1,51.
    height: 1.51,
    attacks: Object.freeze({
      iai: "Iai",
      "sai-cachorro": "SaiCachorro",
      peteleco: "Peteleco",
      que: "Que",
    }),
    // "Chave": nó com origem na ponta da boca da chave inglesa. "Mouth": osso da boca.
    // "MaoL": mão esquerda (o three.js tira o ponto de "Mao.L"), do peteleco.
    anchors: Object.freeze({ tool: "Chave", mouth: "Mouth", flick: "MaoL" }),
  }),
  Nicola: Object.freeze({
    file: "nicola.glb",
    // 1,70 m, como o Rodinha e o André.
    height: 1.3,
    attacks: Object.freeze({
      imitacao: "Imitacao",
      pacoca: "Pacoca",
      notebookada: "Notebookada",
      "tela-azul": "TelaAzul",
    }),
    // Ossos: "HandR" (mão direita, a paçoca sai dali), "Notebook" (borda do
    // notebook na mão esquerda) e "Mouth" (boca).
    anchors: Object.freeze({ hand: "HandR", tool: "Notebook", mouth: "Mouth" }),
  }),
  Michele: Object.freeze({
    file: "michele.glb",
    // Não muito alta (mesma estatura da Fabi).
    height: 1.25,
    attacks: Object.freeze({
      gataiada: "Gataiada",
      "correcao-de-faltas": "CorrecaoDeFaltas",
      demissao: "Demissao",
      "amor-de-mae": "AmorDeMae",
    }),
    // "Paper": osso do papel na mão direita. "Heart": coração à frente do peito. "Cat": gatinho.
    anchors: Object.freeze({ hand: "Paper", heart: "Heart", cat: "Cat" }),
  }),
});

/** Configuração do modelo do professor, ou null se ele não tiver modelo. */
export function teacherModel(name) {
  return TEACHER_MODELS[name] || null;
}

/** Altura do PokeProf em campo (m): a do modelo ou a padrão (POKEMON_SIZE). */
export function teacherHeight(name) {
  return teacherModel(name)?.height ?? POKEMON_SIZE;
}

/** Caminho do .glb do professor, ou null. */
export function teacherModelSrc(name) {
  const model = teacherModel(name);
  return model ? `${TEACHER_MODEL_DIR}/${model.file}` : null;
}
