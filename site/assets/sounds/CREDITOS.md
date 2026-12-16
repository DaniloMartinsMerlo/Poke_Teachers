# Créditos e licenças dos sons (`site/assets/sounds/`)

Todos os arquivos `.mp3` desta pasta foram **gerados proceduralmente** em
Python + FFmpeg especificamente para o **Poke Teachers VR**, sem uso de
áudios da franquia Pokémon ou de terceiros com direitos autorais.

- **Autor:** Danilo Martins Merlo (síntese procedural do projeto, 08/12/2026)
- **Licença:** CC0 1.0 (domínio público)

## Lista de arquivos

- **P1 — Pokébola:** `ball-grab.mp3`, `ball-throw.mp3`, `ball-bounce.mp3`, `ball-open.mp3`, `ball-recall.mp3`, `ball-blocked.mp3`
- **P1 — HUD e Menu:** `ui-hover.mp3`, `ui-click.mp3`, `ui-disabled.mp3`, `room-joined.mp3`, `room-left.mp3`
- **P1 — Batalha e Fim de Jogo:** `hit.mp3`, `miss.mp3`, `super-effective.mp3`, `not-effective.mp3`, `faint.mp3`, `boost.mp3`, `heal.mp3`, `victory.mp3`, `defeat.mp3`
- **P2 — Rodinha:** `cry-rodinha.mp3`, `canetada.mp3`, `bigodada.mp3`, `fumaca-neles.mp3`, `reprovar.mp3`
- **P2 — Murilo:** `cry-murilo.mp3`, `capturar.mp3`, `capturar-filho.mp3`, `peso-na-consciencia.mp3` (gerados); `senhores-e-senhoritas.mp3` e `risada-ensurdecedora.mp3` (gravações — ver abaixo)
- **P2 — Fabi:** `cry-fabi.mp3`, `cachorrada.mp3`, `sayonaralho.mp3`, `raio-verde.mp3`, `tda.mp3`
- **P2 — Golpes padrão:** `prova-surpresa.mp3`, `chamada-oral.mp3`, `trabalho-em-grupo.mp3`, `reprovacao.mp3`
- **P3 — Música:** `menu-music.mp3`

## Murilo (gravações)

- `senhores-e-senhoritas.mp3` e `risada-ensurdecedora.mp3`: gravações do
  próprio professor, fornecidas pelo autor do projeto (convertidas para MP3
  mono, 44,1 kHz, 64 kbps e com volume normalizado via FFmpeg `loudnorm`).

## André (gravações)

- `cry-andre.mp3`, `hurt-andre.mp3`, `iai.mp3`, `sai-cachorro.mp3`: gravações
  do próprio professor, fornecidas pelo autor do projeto (convertidas para MP3
  mono e com volume normalizado via FFmpeg).
- `peteleco.mp3` e `que.mp3`: gerados proceduralmente com FFmpeg (`aevalsrc`),
  CC0. `que.mp3` é provisório até a gravação do professor.

## Nicola (gerados)

- `cry-nicola.mp3` (acorde calmo de "notebook ligando"), `pacoca.mp3`
  (arremesso + farelos), `notebookada.mp3` (vush + clang metálico) e
  `tela-azul.mp3` (bipes de erro, estática e tela desligando): síntese
  procedural em Python + FFmpeg (09/12/2026), CC0.
- A Imitação usa o mesmo `senhores-e-senhoritas.mp3` do Murilo.

## Michele (gerados)

- `cry-michele.mp3` (arpejo mágico de fada + miadinho), `gataiada.mp3`
  (miado ágil + arranhões), `correcao-de-faltas.mp3` (tiques de caneta +
  brilho mágico), `demissao.mp3` (vush de papel + carimbo) e
  `amor-de-mae.mp3` (harpa mágica + pulso de coração): síntese procedural em
  Python + FFmpeg (16/12/2026), CC0.
