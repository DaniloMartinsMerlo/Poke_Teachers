# A fazer

O que falta implementar, validar ou decidir. Ao terminar um item, mova-o
para **Concluídas** (no fim) em uma linha e registre os detalhes em
`docs/HISTORICO.md`. Ideias novas entram em **Ideias**.

---

## Para implementar

### Antes da apresentação

- [ ] **Plano B de rede.** A rede da faculdade bloqueia P2P (testado com
  `net-test.html`); no roteador de casa funciona. Opções: servidor TURN
  gratuito, trocar o transporte (`src/net/`) por Supabase Realtime (porta
  443) ou levar um roteador próprio.
- [ ] **Desistir** no HUD (hoje não faz nada; dá para reusar o fim de jogo).

### Sons

- [ ] Novo som de plateia para a arena (os três provisórios foram removidos
  a pedido do usuário). Na batalha não há música; a torcida faz o clima.
- [ ] Vozes dos professores: trocar os sons procedurais restantes pelas
  gravações autorizadas (decidido: misto, gravações reais em alguns golpes e
  efeitos CC0 no resto). Já gravados: André (entrada, dano, IAI, Sai Cachorro)
  e Murilo (Senhores e Senhoritas, Risada Ensurdecedora). Falta o "Que?" do
  André e demais falas.
- [ ] Possível som de pedra na queda do moai (desmaio do Nicola).

### Batalha

- [ ] Diferenciar também os golpes de 40/50/60 do próprio tipo (hoje ainda
  vale o mais forte).
- [ ] CPU: escolher o golpe pelo tipo do adversário (hoje sorteia); ajustar
  tempo "pensando", chance de power-up (25%) e mira (`CPU` em
  `config/battle.js`).

### Interação e VR

- [ ] Mãos rastreadas não mostram a prévia da pokébola (não têm raio):
  mostrar o cartão quando a mão chega perto da bola.
- [ ] Gesto só com as mãos para resetar (sem B/Y) e para andar.

### Código e testes

- [ ] e2e de rede: duas cenas ligadas por um transporte falso em memória,
  partida J1 x J2 completa até o fim de jogo (etapa 6 dos 2 jogadores).
- [ ] Conferir o anchor `flick: "MaoL"` do André: o nó da malha tem origem
  na origem do armature, então o peteleco pode sair do lugar errado (o
  Nicola usa um osso, `HandR`).

## Validar no Quest 3

- [ ] HUD com a escala nova de texto (28°, painel ~28% mais largo, vai até
  ~70° com o registro): leitura, conforto, se tampa o PokeProf perto, alcance
  da pinça.
- [ ] Tutorial e seleção do time: leitura do texto e do pentágono no painel
  ao lado.
- [ ] Botões de ataque: símbolos dos tipos, SUPER/FRACO, legenda maior.
- [ ] Tela de seleção do time (leitura dos cartões, pinça).
- [ ] André: golpes, efeitos e sons.
- [ ] Nicola: barba e notebook de longe, Tela Azul (notebook na palma), moai
  no desmaio, sons.
- [ ] Arena: tela da cerca de longe, letras e logo, desempenho (com a plateia de
  34 pessoas na arquibancada e suas reações), cerca de 1 m, pentágono do
  suporte legível de onde o treinador fica.
- [ ] Áudio: posição, volume, atraso, equilíbrio, falas do Murilo (e Imitação
  do Nicola) e J1 x J2.

## Ideias

- Placar e torres de luz no estilo da arena nova; plantas da escada do
  Inteli; porta azul de celeiro.

---

## Concluídas

Detalhes em `docs/HISTORICO.md`.

### Implementadas

- Turnos, CPU, power-ups, precisão e PP, troca gastando o turno, desmaio e
  fim de jogo.
- Pokébola: segurada não atravessa paredes; fora da arena volta ao suporte.
- Tela inicial, créditos, controles de áudio e J1 x J2 por P2P (salas,
  sincronização da batalha e dos arremessos).
- 5 professores com modelo 3D, animações, golpes próprios, efeitos, desmaios
  com cena e sons provisórios (Rodinha, Murilo, Fabi, André, Nicola).
- Tipos em pentágono (cada um vence dois e perde de dois) e seleção do time
  (3 de 5, time do adversário escondido).
- Arena com a cara do Inteli, pentágono de vantagens no suporte e plateia
  diversificada (homens, mulheres e crianças) reativa na arquibancada.
- Feedback de jogador (10/12): HUD mais à frente, "Sua vez" no status,
  tutorial antes de toda partida, golpe de cobertura com símbolo do tipo,
  escala única de texto nos painéis e pentágono ao lado do menu.
- e2e estável (loop real desligado; `vfxDogRunning` não oscila mais).

### Validadas no Quest 3

- Física da bola, pinça, carretilha, colisões, troca mão ↔ controle.
- Partida contra a CPU (ritmo, HUD, cartões, fim de jogo), PP/precisão,
  troca e bola fora da arena.
- Tela inicial e salas J1 x J2 (PC x Quest), arremessos sincronizados.
- HUD na posição de 08/12 (44°), já substituída pela de 10/12.
- Modelos, efeitos e desmaios de Rodinha, Murilo e Fabi.

### Validadas no navegador do PC

- Mouse e teclado, HUD compacto, registro da batalha visível.
