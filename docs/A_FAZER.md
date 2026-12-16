# A fazer

O que falta implementar, validar ou decidir. Ao terminar um item, mova-o
para **Concluídas** (no fim) em uma linha e registre os detalhes em
`docs/HISTORICO.md`. Ideias novas entram em **Ideias**.

---

## Para implementar

### Sons

- [ ] Novo som de plateia para a arena (os três provisórios foram removidos
  a pedido do usuário). Na batalha não há música; a torcida faz o clima.

### Batalha

- [ ] Diferenciar também os golpes de 40/50/60 do próprio tipo (hoje ainda
  vale o mais forte).
- [ ] CPU: escolher o golpe pelo tipo do adversário (hoje sorteia); ajustar
  tempo "pensando", chance de power-up (25%) e mira (`CPU` em
  `config/battle.js`).

### Interação e VR

- [ ] Gesto só com as mãos para resetar (sem B/Y) e para andar.

## Ideias

- Placar e torres de luz no estilo da arena nova; plantas da escada do
  Inteli; porta azul de celeiro.

---

## Concluídas

Detalhes em `docs/HISTORICO.md`.

### Implementadas

- Turnos, CPU, power-ups, precisão e PP, troca gastando o turno, desistir
  (volta à tela inicial em qualquer partida), desmaio e fim de jogo.
- Pokébola: segurada não atravessa paredes; fora da arena volta ao suporte.
- Tela inicial, créditos, controles de áudio e J1 x J2 por P2P (salas,
  sincronização da batalha e dos arremessos).
- 6 professores com modelo 3D, animações, golpes próprios, efeitos, desmaios
  com cena e sons (Rodinha, Murilo, Fabi, André, Nicola, Michele; falas gravadas
  do André e do Murilo).
- Tipos em hexágono (Fogo, Fada, Grama, Elétrico, Água, Metal — cada um vence
  dois, perde de dois e é neutro contra o oposto) e seleção do time (3 de 6,
  time do adversário escondido).
- Arena com a cara do Inteli, hexágono de vantagens no suporte, plateia
  diversificada reativa na arquibancada e avatar do treinador adversário
  (animado no J1 x COMP e sincronizado por pose + caminhada no J1 x J2).
- Feedback de jogador (10/12): HUD mais à frente, "Sua vez" no status,
  tutorial antes de toda partida, golpe de cobertura com símbolo do tipo,
  escala única de texto nos painéis e pentágono ao lado do menu.
- e2e estável (loop real desligado; `vfxDogRunning` não oscila mais).

### Validadas no Quest 3 e na rede (16/12)

- Física da bola, pinça, carretilha, colisões, troca mão ↔ controle e prévia.
- Partida contra a CPU (ritmo, HUD, cartões, fim de jogo), PP/precisão,
  troca e bola fora da arena.
- Partida online J1 x J2 na rede: salas, sincronização da batalha, arremessos
  e avatar do adversário (cabeça, mãos e caminhada).
- HUD com escala nova de texto (28°), botões de ataque (símbolos dos tipos,
  SUPER/FRACO, legenda maior) e menus pré-partida ampliados (`scale: 1.38`:
  início, tutorial, seleção do time e pentágono ao lado).
- Todos os 5 professores (Rodinha, Murilo, Fabi, André incluindo `Peteleco`, e
  Nicola com Tela Azul e moai no desmaio): modelos, golpes, efeitos e sons.
- Arena nova (cerca de 1 m, tela, letras, logo, pentágono no suporte) e
  desempenho com a plateia de 34 pessoas e suas reações.
- Áudio espacial, volume, equilíbrio e falas gravadas do André e do Murilo
  (incluindo Imitação do Nicola), tanto local quanto em J1 x J2.

### Validadas no navegador do PC

- Mouse e teclado, HUD compacto, registro da batalha visível.
