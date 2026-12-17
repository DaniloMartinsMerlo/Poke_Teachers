// ======================================================================
// CATÁLOGO DE SONS DO JOGO (site/assets/sounds/)
// ======================================================================
//
// Cada entrada define:
//   file        nome do arquivo em SOUND_DIR (.mp3 curto; mono nos posicionais)
//   label       rótulo para a página de teste (sem acento para consistência)
//   group       grupo na tela de teste (SOUND_GROUPS)
//   channel     "sfx" (efeitos) ou "music" (música do menu)
//   volume      volume relativo padrão (0–1)
//   positional  true = áudio espacial 3D no mundo; false = som global (HUD/música)
//   loop        (opcional) true para loops contínuos (música)
//   prof        (opcional) professor associado na página de teste
//   clip        (opcional) animação do modelo .glb associada ao golpe/ação

export const SOUND_DIR = "assets/sounds";
export const AUDIO_SETTINGS_STORAGE_KEY = "poke-teachers.audio-settings";
// Ganho geral aplicado a todos os sons (música e efeitos) para manter o volume
// confortável no headset e no navegador mesmo com os controles em 100%.
export const MASTER_VOLUME = 0.65;

export const SOUND_CHANNELS = Object.freeze({
  SFX: "sfx",
  MUSIC: "music",
});

export const SOUND_GROUPS = Object.freeze([
  { id: "pokeball", label: "Pokebola (P1)" },
  { id: "hud", label: "HUD e Menu (P1)" },
  { id: "battle", label: "Batalha e Fim (P1)" },
  { id: "rodinha", label: "Rodinha (P2)" },
  { id: "murilo", label: "Murilo (P2)" },
  { id: "fabi", label: "Fabi (P2)" },
  { id: "andre", label: "Andre (P2)" },
  { id: "nicola", label: "Nicola (P2)" },
  { id: "michele", label: "Michele (P2)" },
  { id: "default-attacks", label: "Golpes padrao (P2)" },
  { id: "ambient", label: "Musica do menu (P3)" },
].map(Object.freeze));

const sfx = (file, label, group, extra = {}) => Object.freeze({
  file,
  label,
  group,
  channel: SOUND_CHANNELS.SFX,
  volume: 0.85,
  positional: true,
  loop: false,
  ...extra,
});

export const SOUNDS = Object.freeze({
  // ---------------- P1: Pokébola ----------------
  "ball-grab": sfx("ball-grab.mp3", "Pegar bola", "pokeball", { volume: 0.7 }),
  "ball-throw": sfx("ball-throw.mp3", "Arremesso (vush)", "pokeball", { volume: 0.85 }),
  "ball-bounce": sfx("ball-bounce.mp3", "Quique no chao", "pokeball", { volume: 0.8 }),
  "ball-open": sfx("ball-open.mp3", "Abrir / soltar PokeProf", "pokeball", { volume: 0.9 }),
  "ball-recall": sfx("ball-recall.mp3", "Recolher bola", "pokeball", { volume: 0.85 }),
  "ball-blocked": sfx("ball-blocked.mp3", "Bloqueada (nao pode)", "pokeball", { volume: 0.8 }),

  // ---------------- P1: HUD / Menu ----------------
  "ui-hover": sfx("ui-hover.mp3", "Hover no botao", "hud", { positional: false, volume: 0.45 }),
  "ui-click": sfx("ui-click.mp3", "Clique no botao", "hud", { positional: false, volume: 0.7 }),
  "ui-disabled": sfx("ui-disabled.mp3", "Botao desativado", "hud", { positional: false, volume: 0.65 }),
  "room-joined": sfx("room-joined.mp3", "Sala: adversario entrou", "hud", { positional: false, volume: 0.75 }),
  "room-left": sfx("room-left.mp3", "Sala: adversario saiu", "hud", { positional: false, volume: 0.75 }),

  // ---------------- P1: Batalha e Fim de Jogo ----------------
  hit: sfx("hit.mp3", "Acerto", "battle", { volume: 0.9 }),
  miss: sfx("miss.mp3", "Errou", "battle", { volume: 0.8 }),
  "super-effective": sfx("super-effective.mp3", "Super efetivo!", "battle", { volume: 0.95 }),
  "not-effective": sfx("not-effective.mp3", "Pouco efetivo...", "battle", { volume: 0.85 }),
  faint: sfx("faint.mp3", "Desmaio", "battle", { volume: 0.95 }),
  boost: sfx("boost.mp3", "Power-up (ATQ/DEF/VEL)", "battle", { volume: 0.85 }),
  heal: sfx("heal.mp3", "Cura (Intervalo)", "battle", { volume: 0.85 }),
  victory: sfx("victory.mp3", "Vitoria", "battle", { positional: false, volume: 0.9 }),
  defeat: sfx("defeat.mp3", "Derrota", "battle", { positional: false, volume: 0.9 }),

  // ---------------- P2: Rodinha ----------------
  "cry-rodinha": sfx("cry-rodinha.mp3", "Grito Rodinha", "rodinha", { prof: "Rodinha", clip: "Parado", volume: 0.9 }),
  canetada: sfx("canetada.mp3", "Canetada", "rodinha", { prof: "Rodinha", clip: "Canetada", volume: 0.9 }),
  bigodada: sfx("bigodada.mp3", "Bigodada", "rodinha", { prof: "Rodinha", clip: "Bigodada", volume: 0.9 }),
  "fumaca-neles": sfx("fumaca-neles.mp3", "Fumaca Neles", "rodinha", { prof: "Rodinha", clip: "FumacaNeles", volume: 0.9 }),
  reprovar: sfx("reprovar.mp3", "Reprovar", "rodinha", { prof: "Rodinha", clip: "Reprovar", volume: 0.95 }),

  // ---------------- P2: Murilo (senhores-e-senhoritas e risada-ensurdecedora gravados) ----------------
  "cry-murilo": sfx("cry-murilo.mp3", "Grito Murilo", "murilo", { prof: "Murilo", clip: "Parado", volume: 0.9 }),
  capturar: sfx("capturar.mp3", "Capturar", "murilo", { prof: "Murilo", clip: "Capturar", volume: 0.9 }),
  "capturar-filho": sfx("capturar-filho.mp3", "Capturar (ultimo PP: filho!)", "murilo", { prof: "Murilo", clip: "CapturarFilho", volume: 0.95 }),
  "senhores-e-senhoritas": sfx("senhores-e-senhoritas.mp3", "Senhores e Senhoritas", "murilo", { prof: "Murilo", clip: "SenhoresESenhoritas", volume: 0.95 }),
  "risada-ensurdecedora": sfx("risada-ensurdecedora.mp3", "Risada Ensurdecedora", "murilo", { prof: "Murilo", clip: "RisadaEnsurdecedora", volume: 0.95 }),
  "peso-na-consciencia": sfx("peso-na-consciencia.mp3", "Peso na Consciencia", "murilo", { prof: "Murilo", clip: "PesoNaConsciencia", volume: 0.95 }),

  // ---------------- P2: Fabi ----------------
  "cry-fabi": sfx("cry-fabi.mp3", "Grito Fabi", "fabi", { prof: "Fabi", clip: "Parado", volume: 0.9 }),
  cachorrada: sfx("cachorrada.mp3", "Cachorrada", "fabi", { prof: "Fabi", clip: "Cachorrada", volume: 0.9 }),
  sayonaralho: sfx("sayonaralho.mp3", "Sayonaralho", "fabi", { prof: "Fabi", clip: "Sayonaralho", volume: 0.9 }),
  "raio-verde": sfx("raio-verde.mp3", "Raio Verde", "fabi", { prof: "Fabi", clip: "RaioVerde", volume: 0.9 }),
  tda: sfx("tda.mp3", "TDA", "fabi", { prof: "Fabi", clip: "TDA", volume: 0.9 }),

  // ---------------- P2: Andre (gravações do professor; peteleco/que gerados) ----------------
  "cry-andre": sfx("cry-andre.mp3", "Entrada Andre", "andre", { prof: "Andre", clip: "Parado", volume: 0.95 }),
  "hurt-andre": sfx("hurt-andre.mp3", "Dano Andre (Ain)", "andre", { prof: "Andre", clip: "Dano", volume: 0.95 }),
  iai: sfx("iai.mp3", "IAI", "andre", { prof: "Andre", clip: "Iai", volume: 0.95 }),
  "sai-cachorro": sfx("sai-cachorro.mp3", "Sai Cachorro", "andre", { prof: "Andre", clip: "SaiCachorro", volume: 0.95 }),
  peteleco: sfx("peteleco.mp3", "Peteleco", "andre", { prof: "Andre", clip: "Peteleco", volume: 0.9 }),
  que: sfx("que.mp3", "Que?", "andre", { prof: "Andre", clip: "Que", volume: 0.9 }),

  // ---------------- P2: Nicola (gerados; Imitacao usa o áudio do Murilo) ----------------
  "cry-nicola": sfx("cry-nicola.mp3", "Entrada Nicola", "nicola", { prof: "Nicola", clip: "Parado", volume: 0.85 }),
  imitacao: sfx("senhores-e-senhoritas.mp3", "Imitacao (Senhores e Senhoritas)", "nicola", { prof: "Nicola", clip: "Imitacao", volume: 0.95 }),
  pacoca: sfx("pacoca.mp3", "Pacoca", "nicola", { prof: "Nicola", clip: "Pacoca", volume: 0.9 }),
  notebookada: sfx("notebookada.mp3", "Notebookada", "nicola", { prof: "Nicola", clip: "Notebookada", volume: 0.9 }),
  "tela-azul": sfx("tela-azul.mp3", "Tela Azul", "nicola", { prof: "Nicola", clip: "TelaAzul", volume: 0.9 }),

  // ---------------- P2: Michele (gerados) ----------------
  "cry-michele": sfx("cry-michele.mp3", "Entrada Michele", "michele", { prof: "Michele", clip: "Parado", volume: 0.9 }),
  gataiada: sfx("gataiada.mp3", "Gataiada", "michele", { prof: "Michele", clip: "Gataiada", volume: 0.9 }),
  "correcao-de-faltas": sfx("correcao-de-faltas.mp3", "Correcao de Faltas", "michele", { prof: "Michele", clip: "CorrecaoDeFaltas", volume: 0.9 }),
  demissao: sfx("demissao.mp3", "Demissao", "michele", { prof: "Michele", clip: "Demissao", volume: 0.9 }),
  "amor-de-mae": sfx("amor-de-mae.mp3", "Amor de Mae", "michele", { prof: "Michele", clip: "AmorDeMae", volume: 0.95 }),

  // ---------------- P2: Golpes padrão ----------------
  "prova-surpresa": sfx("prova-surpresa.mp3", "Prova Surpresa", "default-attacks", { volume: 0.85 }),
  "chamada-oral": sfx("chamada-oral.mp3", "Chamada Oral", "default-attacks", { volume: 0.85 }),
  "trabalho-em-grupo": sfx("trabalho-em-grupo.mp3", "Trabalho em Grupo", "default-attacks", { volume: 0.85 }),
  reprovacao: sfx("reprovacao.mp3", "Reprovar (padrao)", "default-attacks", { volume: 0.9 }),

  // ---------------- P3: Ambiência e Música ----------------
  "menu-music": Object.freeze({
    file: "menu-music.mp3",
    label: "Musica do menu (cartoon)",
    group: "ambient",
    channel: SOUND_CHANNELS.MUSIC,
    volume: 0.35,
    positional: false,
    loop: true,
  }),
});

export const SOUND_IDS = Object.freeze(Object.keys(SOUNDS));

/** Caminho completo do arquivo de som `id` (ou null se não existir). */
export function soundSrc(id) {
  const entry = SOUNDS[id];
  return entry ? `${SOUND_DIR}/${entry.file}` : null;
}
