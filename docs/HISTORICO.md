# Histórico do jogo

Registro do que já foi feito e **por quê**. Leia antes de mudar o jogo e
acrescente uma entrada nova no fim a cada sessão de trabalho (mais recente
por último). Formato: data, o que mudou, decisões e o motivo, pendências.

---

## Antes de 2026-11-17 — ponto de partida

- Cena A-Frame 1.8 servida pelo Caddy em Docker (HTTPS local, necessário
  para WebXR no Quest).
- Tudo em um único `site/index.html` (~1100 linhas): física com cannon.js
  0.6.2, arena Pokémon (campo, muretas, arquibancadas, placar, torres de
  luz), cesta de basquete provisória com placar de cestas, 3 pokébolas
  sobre um suporte, pegar com pinça / controle / mouse, locomoção com
  analógicos, botão físico vermelho de reset.

## 2026-11-17 — refatoração, pinça + controles, colisão do jogador

### Mudanças
- **Pinça e controles na mesma sessão.** Causa do problema: no A-Frame o
  `laser-controls` aceita a mão rastreada como "controle genérico" (perfil
  `generic-hand` casa com o prefixo `generic`), então a pinça disparava
  `pinchstarted` **e** `triggerdown`, e dois pegadores disputavam a bola.
  Solução: sistema `input-mode` (`site/src/systems/input-mode.js`) que lê
  `tracked-controls.controllers` a cada `controllersupdated` e diz, por mão,
  se é `hand` ou `controller`. Gatilho, laser, analógicos só agem em modo
  `controller`; trocar de modo no meio de uma pegada solta a bola.
- **Colisão jogador × muretas.** `player-collision` no rig: círculo de
  0,25 m em volta da cabeça contra retângulos (AABB) das entidades com
  classe `player-obstacle`, lidos uma vez no `loaded`. Corrige teclado,
  analógico e andar de verdade (o rig é empurrado de volta). Guarda a
  última posição segura para não "atravessar" num passo grande.
- **Suporte das pokébolas ao lado** do jogador (`ball-rack` em
  `0.6 0 7`, girado 90°), bolas em fila ao longo do corpo.
- **Reset:** removidos o botão físico, o texto "RESET" e o texto de
  instruções. Reset no VR só por B/Y; tecla R mantida para o computador.
- **Clean code / clean architecture:** código movido para `site/src/` em
  camadas (`config` → `domain` → `systems` → `components`), `index.html`
  com ~70 linhas, cenário montado por componentes.
- Modelos movidos para `site/assets/models/`.
- Testes: `npm test` (regras puras) e `npm run test:e2e` (cena real no
  Chrome headless).

### Decisões e motivos
- **ES modules sem build.** O A-Frame 1.8 só monta a cena depois de
  `document.readyState === "complete"`, então registrar componentes em
  `<script type="module">` é seguro. Sem bundler para manter o fluxo
  "editou, recarregou" do docker-compose.
- **Comunicação por eventos da cena** (`gamereset`, `scorechanged`,
  `inputmodechanged`) em vez de um componente chamar o outro.
- **`domain/` sem A-Frame/THREE** para ser testável no Node.
- **Pokébolas são filhas da `<a-scene>`**, não do suporte: pegadores e
  física assumem que a posição local do objeto solto é a de mundo.
- **Componentes compostos `player-hand` / `player-controller`** para não
  repetir `hand: left` em quatro componentes no HTML.
- **Removidos** (não eram usados): `aframe-extras`, `physics-pusher`
  (empurrar mesa com o controle), corpo físico `compound`.
- **Getters no objeto do componente quebram** (o A-Frame avalia na hora do
  registro, com `this.data` indefinido). Usar métodos.

### Pendências / ideias
- Não testado em headset; só simulado. Validar no Quest 3: pinça, troca
  mão↔controle, colisão andando de verdade.
- Só com as mãos não há como andar artificialmente nem resetar (sem
  analógico nem B/Y). Possível gesto para isso.
- A cesta de basquete é provisória.

## 2026-11-17 — remoção da cesta e colisão completa das pokébolas

### Mudanças
- Removida a cesta provisória, sua pontuação, modelo 3D e componentes
  exclusivos.
- Adicionados corpos estáticos às arquibancadas, torres, placar e ao tampo
  do suporte das pokébolas; os postes passaram a usar caixas físicas.
- Mantidas as pokébolas como corpos dinâmicos com contato contra todos os
  obstáculos físicos da arena.

### Decisões e motivos
- Os obstáculos visuais passaram a usar `physics-body` porque o cannon.js
  só detecta colisão entre corpos registrados; assim as pokébolas não
  atravessam estruturas da arena.

### Pendências
- Validar a resposta das colisões no Quest 3, especialmente arremessos
  contra arquibancadas e torres.

## 2026-11-17 — professores nas pokébolas, pedestal do adversário, pouso

O projeto (faculdade): batalha Pokémon em que os pokémons são os
professores.

### Mudanças
- **Pedestal do adversário** do outro lado do campo (`-0.6 0 -7`, girado
  -90°), à direita de quem está lá, também com 3 pokébolas.
- **Professores nas bolas:** `ball-rack` ganhou `pokemon` (lista de nomes,
  na ordem das bolas). Nomes = nomes dos arquivos em `site/assets/img/`,
  mapeados em `src/config/teachers.js`.
- **Prévia ao apontar:** componente `pokemon-preview`. Enquanto algum
  raio (mouse, laser do controle ou olhar no VR) aponta para a bola, um
  cartão com foto e nome aparece 32 cm acima dela, virado para a câmera.
  Some quando a bola está na mão.
- **Bola para onde cai:** no primeiro contato "de cima" (normal com
  |y| ≥ 0,7, ver `domain/landing.js`) a bola fica com 20% da velocidade
  horizontal e do giro e passa a ter amortecimento alto. Ao pegar ou
  resetar volta ao normal. Quique contra chão/madeira reduzido.
- **Arremesso mais forte:** `throwBoost` 0,7 → 1, limite 8 → 12 m/s;
  mouse 2,5 → 4,5 m/s (+1,2 para cima).
- **Puxar a bola de longe:** laser alcança 15 m (`config/grab.js`).
  Segurando com o controle, o analógico daquela mão vira carretilha
  (frente afasta, trás puxa; 0,15–15 m) e a locomoção dessa mão pausa.
  No computador, a rodinha do mouse faz o mesmo.
- **Encaixes no suporte:** marcas no tampo em cada posição de bola.
  Soltar a bola a menos de 30 cm de um encaixe livre a trava ali, em pé e
  parada; a marca fica amarela enquanto a bola segurada está ao alcance.
  Os pegadores emitem `grabreleased` (sobe até a cena) ao soltar.
- **Pokémon sai da bola:** componente `pokemon-release`. Quando a bola
  pousa no chão (material `ground`; o tampo do suporte não conta), um
  pokémon genérico (`generic-pokemon`, criatura original feita de
  primitivas) aparece 35 cm à frente dela, virado para o box do
  adversário (lado oposto ao suporte de onde a bola veio), com
  "pop" e clarão. Volta para a bola ao pegar ou resetar. Cada professor
  tem um visual fixo (`config/pokemon.js`). `physics-body` agora emite
  `balllanded` (com a superfície) e `balltakeoff`.

### Decisões e motivos
- Cartão da prévia é filho da cena, não da bola: a bola tem escala 0,01 e
  gira.
- Prévia via eventos `raycaster-intersected(-cleared)`: vale para mouse e
  laser sem código específico de cada um. Batida de lado (parede) não
  conta como pouso, para a bola não "grudar" na parede.
- Pokémons feitos em primitivas por enquanto (sem MCP do Blender na
  sessão); trocar por `.glb` exportado do Blender quando houver modelos.
- Adversário com os mesmos 3 professores (ordem invertida) porque só há
  3 imagens por enquanto.

### Pendências
- Mãos rastreadas não têm raio, então não mostram a prévia (possível:
  mostrar quando a mão chega perto).
- Janela à esquerda do jogador para escolher ataques e itens.
- Definir os professores do adversário quando houver mais imagens.

## 2026-11-18 — HUD de batalha, um PokeProf por jogador, donos

### Mudanças
- **HUD de batalha** em grade 2x2 (`components/game/battle-hud.js`, textos e medidas em
  `config/hud.js`): painel à esquerda do jogador (38°, 75 cm, 30 cm abaixo
  dos olhos) que segue a cabeça. Menu: Ataque, PowerUps, Trocar PokeProf,
  Desistir. Ataque e PowerUps abrem páginas com 4 opções (2x2) + Voltar na
  linha de baixo, largura inteira; o painel se ajusta às linhas de cada
  página (sem espaço vazio); escolher
  volta ao menu principal. Cada escolha emite `hudaction` na cena. Ataques
  e power-ups ainda só mostram mensagem (sem efeito). Desistir não faz nada.
- **Botões** respondem ao mouse (olhar + clique), ao laser do controle
  (gatilho) e à pinça da mão rastreada encostada no botão (5 cm).
- **Jogadores** (`config/players.js`): `ball-rack` e `battle-hud` têm
  `player` (`p1` azul, `p2` vermelho). O pokémon solto ganha anel no chão
  e plaquinha "J1 Fabi" na cor do dono; a faixa do tampo do suporte também
  usa a cor.
- **Um PokeProf por vez** (sistema `battle`, regra em `domain/battle.js`):
  se o jogador já tem um em campo, a segunda bola não abre, o HUD avisa e a
  bola volta voando para o suporte.
- **Trocar PokeProf:** o pokémon encolhe com um clarão vermelho e a bola
  volta em arco (sobe 1 m, gira 2 voltas, 0,9 s) até o encaixe dela (ou o
  primeiro livre). No voo a bola é cinemática (`physics-body.beginScripted`)
  e marcada `data-returning`: ninguém a pega no caminho.

### Decisões e motivos
- HUD filho da cena, não da câmera: posição imediata, mas o giro é
  suavizado — painel preso ao rosto enjoa no VR.
- Texto do botão é irmão do plano, não filho: o raycaster acusaria o
  `a-text` em vez do botão.
- Textos do HUD sem acento: a fonte padrão do A-Frame não tem os glifos.
- Constantes de páginas/ações ficam em `config/hud.js` e o domínio importa
  delas (config é a camada mais interna).

### Pendências
- Efeitos reais de ataques e power-ups; Desistir.
- HUD do jogador 2 / CPU (o componente já aceita `player: p2`).
- Validar no Quest 3: legibilidade do HUD, pinça nos botões, conforto do
  acompanhamento.
- No WSL sem `google-chrome`, o e2e roda com o Chrome do Windows via um
  script `google-chrome` no PATH que chama `chrome.exe` (trocando
  `--user-data-dir` por uma pasta do Windows).

### Ajuste no mesmo dia — HUD segue o corpo, não a cabeça
- Antes o HUD girava com a cabeça: ao virar para clicar, ele fugia. Agora
  é filho do rig (`index.html`): anda e gira com WASD/analógicos, mas
  fica parado quando só a cabeça vira ou inclina.
- Andar de verdade no quarto: folga de 30 cm (15 cm na altura) antes de o
  HUD ser arrastado (`domain/hud.js` → `pullWithin`), para inclinar até um
  botão não o mover.
- Girar o corpo de verdade: o VR não sabe para onde o tronco aponta, então
  se a cabeça fica mais de 100° virada por 1,2 s, o HUD se recentraliza
  devagar. Também reancora ao entrar/sair do VR. Valores em
  `config/hud.js`.
- No computador o mouse só gira a câmera: o HUD fica parado à esquerda e
  basta olhar para ele para clicar.

## 2026-11-18 — carretilha reta ao longo do laser

### Mudanças
- Com o controle, afastar/aproximar a bola pelo analógico agora move a
  bola paralela ao laser (`domain/reel.js` → `reelAlongRay`). Antes ela
  ia na linha "centro do controle → bola" e entortava em relação ao laser.

### Decisões e motivos
- No Quest o `laser-controls` aplica origem e direção do raio vindas do
  modelo do controle (evento `controllermodelready`): o laser não sai reto
  do centro do controle. A carretilha lê `raycaster.origin/direction` e
  mantém o desvio lateral da bola, para não "pular" para o raio.
- Mouse continua com `moveAlongHoldLine`: o cursor sai do centro da
  câmera, então lá as duas linhas coincidem.

## 2026-11-18 — atributos dos PokeProfs, vida no card

### Mudanças
- **Atributos base** em `config/teachers.js` (arquivo de balanceamento):
  `hp`, `attack`, `defense`, `speed` por professor + `BEATS`, o ciclo de
  vantagem Fabi > Murilo > Rodinha > Fabi.
- **Regras** em `config/battle.js` (fórmula de dano, multiplicadores de
  vantagem 1,5 / 0,67, ataques com `power`; ataques e power-ups saíram de
  `config/hud.js`).
- **Domínio:** classe `Pokeprof` (`domain/pokeprof.js`: vida atual,
  `takeDamage`, `heal`, `isFainted`, `hpRatio`) e `domain/combat.js`
  (`calculateDamage`, `advantageMultiplier`, `turnOrder` por velocidade,
  `simulateDuel`, `isAdvantageCycle`).
- **Componente `pokeprof`** em cada pokébola (instância própria: o mesmo
  professor nos dois lados tem vidas separadas). Reset do jogo cura todos.
- **Card do professor** mostra barra de vida (verde/amarela/vermelha),
  "HP atual/máx" (ou "Desmaiado"), ATQ/DEF/VEL e "Forte contra X";
  atualiza quando a vida muda. Subiu para 55 cm acima da bola.
- **Ataque provisório:** escolher um ataque no HUD com os dois jogadores
  em campo tira vida do PokeProf adversário na hora; o HUD mostra o dano.

### Decisões e motivos
- Defesa com retorno decrescente, `100 / (100 + defesa)`: nunca zera o
  dano, não precisa de teto como uma porcentagem direta, e "defesa 100 =
  metade do dano" é fácil de ajustar de cabeça.
- Teste "balanceamento" (`npm test`) simula os duelos 1x1 com um ataque
  médio (`BALANCE_TEST_POWER`) e falha se o ciclo 1 > 2 > 3 > 1 quebrar
  depois de mudar os números.
- `turnOrder` (velocidade) já existe e está testado, mas ainda não é
  usado: falta o sistema de turnos.

### Pendências
- Sistema de turnos (os dois escolhem, o mais rápido ataca primeiro).
- O que acontece ao desmaiar (trocar obrigatoriamente, fim de jogo).
- Power-ups, Desistir, HUD do jogador 2 / CPU.

## 2026-11-18 — lista "a fazer"

- Criado `docs/A_FAZER.md` com o que falta implementar (README, turnos,
  recolher PokeProf desmaiado, card do PokeProf em campo acima do HUD) e
  as pendências espalhadas nas entradas anteriores deste histórico. A
  partir daqui, pendências novas vão para lá.

## 2026-11-18 — card do PokeProf em campo acima do HUD

### Mudanças
- `PokeprofCard` (`components/game/pokeprof-card.js`): o cartão (foto,
  nome, barra e número de vida, ATQ/DEF/VEL, "Forte contra") virou uma
  peça reutilizável com dois formatos: `vertical` (prévia sobre a
  pokébola) e `horizontal` (acima do HUD, com a largura do painel).
- `battle-hud`: quando o PokeProf do jogador sai da bola, o cartão
  horizontal aparece logo acima do painel (acompanha a altura do painel
  em cada página) e atualiza a vida ao vivo; some ao recolher.
- `pokemon-preview`: não aparece mais enquanto o professor está em campo.

### Decisões e motivos
- Formato horizontal acima do HUD: o vertical somado ao painel ficaria
  com ~65 cm de altura, obrigando a olhar para cima.
- A barra de vida é ajustada por `setAttribute` (posição/escala), não
  por `object3D`: no 1º `refresh` a entidade ainda não carregou e o
  A-Frame reaplicaria a posição do atributo ao carregar. E a altura da
  barra fica guardada na classe: antes de carregar, `getAttribute`
  devolve a string crua.

### Ajuste no mesmo dia — cartão do adversário
- O HUD também mostra o cartão do PokeProf do adversário em campo,
  empilhado acima do cartão do jogador (como nas batalhas Pokémon: o
  adversário em cima). Sem o PokeProf do jogador, o do adversário desce
  para logo acima do painel.
- `PokeprofCard` aceita `owner`: rótulo ao lado do nome ("Rodinha (J2)")
  e faixa na borda esquerda com a cor do dono.
- Com os dois cartões, a pilha passa ~17 cm acima da altura dos olhos;
  se incomodar no Quest, aumentar `HUD_DROP` em `config/hud.js`.

## 2026-11-18 — PokeProf desmaiado volta para a bola

### Mudanças
- Vida chega a 0: o componente `pokeprof` emite `pokeproffainted` (sobe
  até a cena). Depois de `FAINT_RECALL_DELAY` (900 ms, `config/battle.js`)
  com a barra zerada e "Desmaiado" à vista no cartão, o suporte recolhe o
  pokémon com a mesma animação do "Trocar PokeProf" (encolhe + bola voa ao
  suporte) — `ball-rack.recallBall`.
- Bola de desmaiado jogada de novo não abre: `sendoutblocked` com
  `reason: "fainted"`, a bola volta sozinha e o HUD avisa "X esta
  desmaiado!". O reset do jogo cura todos.
- HUD: ao derrubar o adversário mostra "X desmaiou! -N HP"; o dono do
  desmaiado vê "X desmaiou!". `pokemondamaged` ganhou `defenderPlayer` e
  `fainted`.

### Decisões e motivos
- Desmaiado não volta à batalha até o reset (como no Pokémon); era o
  "provável" anotado no A_FAZER.
- Espera antes de recolher para o jogador ver o golpe final na barra.
- O atraso é contado nos `tick`s do suporte, não com `setTimeout`: pausa
  junto com a cena e funciona no e2e com quadros simulados.

## 2026-11-19 — turnos, CPU, power-ups, tipos, fim de jogo, bola segurada

### Mudanças
- **Tipos** (`config/teachers.js`): Rodinha **Fogo**, Fabi **Grama**,
  Murilo **Agua**; `TYPE_BEATS` Fogo > Grama > Agua > Fogo substitui o
  `BEATS` entre professores. `advantageMultiplier`/`calculateDamage`
  comparam tipos. O cartão mostra "Tipo Fogo > Grama" na cor do tipo.
- **Turnos** (`domain/turn.js`, sistema `battle`): cada jogador escolhe
  um ataque ou power-up; nada é aplicado até os dois escolherem. Depois o
  turno resolve aos poucos (0,5 s, e 1,1 s entre as ações): o mais rápido
  (com power-up ativo) age primeiro; se derrubar o outro, o segundo não
  age. Cada ação vira `turnaction`; o HUD mostra "Aguardando
  adversario...", "Resolvendo o turno..." e o resultado de cada ação.
  Ataque e PowerUps ficam cinza (travados) depois de escolher; Trocar só
  trava durante a resolução. Trocar/recolher apaga a escolha do jogador
  e tira os power-ups do PokeProf. O ataque instantâneo provisório e o
  evento `pokemondamaged` saíram.
- **Power-ups** (`POWERUPS` em `config/battle.js`): Ponto Extra ATQ +50%,
  Cola Liberada VEL +80%, Feriado DEF +100% (valem no turno seguinte ao
  uso, por 1 turno), Intervalo cura 35% da vida máxima na hora. O cartão
  em campo mostra o power-up ("Feriado: DEF +100% (este turno)" ou
  "(prox. turno)") e os atributos já com o bônus.
- **CPU** (`domain/cpu.js` + componente `cpu-player` no suporte do J2,
  `control: "cpu"`): aguardando → escolher PokeProf → arremessar →
  escolher ação → aguardar turno, voltando a escolher PokeProf quando o
  dela desmaia; para no fim de jogo, reset recomeça. A bola sobe 35 cm
  do suporte e é lançada em arco balístico (1,1 s) até |z| = 3,5 do lado
  dela, x sorteado; solta o PokeProf pelo fluxo normal de pouso. Se não
  soltar em 3,5 s, a bola volta e ela tenta de novo. Pessoas não pegam as
  bolas da CPU (`data-no-grab`).
- **Fim de jogo:** todos os PokeProfs de um jogador desmaiados → depois
  de `GAME_OVER_DELAY` (1,7 s) evento `gameover`; o HUD vira a página
  "Fim de jogo" com "Voce venceu!/perdeu!" e "Jogar de novo" (emite
  `gamereset`: bolas voltam, todos curados, CPU aguardando).
- **Bola segurada não atravessa parede, chão nem móveis:** no sistema de
  física (que roda depois dos `tick` dos pegadores), um raio do cannon.js
  da última posição válida até a posição pedida pela mão testa corpos
  estáticos; batendo, a bola fica rente à superfície e desliza
  (`domain/held.js`). Nunca fica abaixo do chão.

### Decisões e motivos
- **CPU com 25% de chance de power-up** e nunca repetindo o último
  power-up que usou (pedido do usuário: evitar dois seguidos). Também não
  escolhe Intervalo com a vida cheia.
- **Cura vale na hora** (na vez dele na ordem do turno); só os de
  atributo esperam o turno seguinte — curar "no turno seguinte" pareceria
  que o botão não funcionou.
- **Jogador pode repetir power-up** em turnos seguidos (a regra de não
  repetir é só da CPU, como pedido). O efeito não acumula: o novo
  substitui o pendente.
- **Nomes → efeitos:** Ponto Extra = ataque, Cola Liberada = velocidade
  ("responde mais rápido"), Feriado = defesa (descanso), Intervalo = cura.
- **Trocar continua livre** (não gasta o turno), como já era; ficou como
  pendência decidir.
- **Bola segurada corrigida só no desenho do quadro:** a posição pedida
  pela mão é guardada e restaurada no quadro seguinte, senão a "pegada"
  do controle/mouse (posição local) mudaria para sempre depois de
  encostar numa parede. Ao soltar, a bola sai da posição corrigida.
- A CPU chama `systems.battle.choose()` direto (API do sistema, como o
  `ball-rack` já faz com `activeBall`), em vez de fingir um clique no HUD.
- Esperas do turno e da CPU contadas nos `tick`s (pausam com a cena e
  funcionam no e2e com quadros simulados).

### Pendências
- Dois jogadores humanos na mesma partida (rede) — anotado no A_FAZER.
- Trocar gasta o turno? Desistir.
- Validar no Quest: ritmo do turno, legibilidade das mensagens e do
  cartão com power-up, bola encostando nas paredes.
### Ajuste no mesmo dia — poder dos ataques, badges dos power-ups
- Botões de ataque mostram, embaixo do nome, "Poder 60 (~33 dano)": o
  dano estimado contra o PokeProf do adversário em campo (tipo e
  power-ups de agora); sem adversário, só o poder. A página se refaz
  quando alguém entra/sai de campo.
- Botões de power-up ganharam um badge colorido com o efeito ("ATQ +50%
  (1 turno)", "Cura 35% HP"...). Cores em `HUD_BADGE_COLORS`
  (`config/hud.js`); texto em `domain/hud.js` → `optionDetail`.
- Mensagem de desmaio diz de quem é ("Rodinha (J2) desmaiou!"): os dois
  times têm os mesmos professores e antes era ambíguo.
- Pergunta do usuário: "a CPU escolhe o PokeProf com base no meu?" Não:
  sorteio uniforme entre os de pé (1/3 de chance de ter vantagem de
  tipo). Simulação de 20 mil partidas com as regras atuais: jogador
  atacando ao acaso vence ~70%; sempre "Reprovar" vence ~87%. Sem
  mudança de números por enquanto — o mais provável era o jogador não
  saber o poder de cada ataque (Chamada Oral 30 x Reprovar 60), que agora
  aparece no botão.

### Ajuste no mesmo dia — ações do turno mais à vista, cartão sem estourar
- **Balões no campo** (componente `battle-callouts`, uma entidade no
  `index.html`): a cada ação, o nome do golpe/power-up aparece sobre o
  PokeProf que agiu (faixa na cor do dono) e o dano sobre quem levou, com
  "Super efetivo!" / "Pouco efetivo..." / "Desmaiou!". Sobem e somem em
  2,2 s, viram para a câmera e crescem com a distância (o do outro lado
  do campo continua legível). Valores em `FIELD_CALLOUT` (`config/hud.js`).
- **Registro da batalha** à direita do menu: "Turno N" e as últimas 7
  ações, na cor do dono ("J2 Rodinha: Chamada Oral -40 (super)"), e o
  vencedor no fim. O status amarelo ficou só para "Aguardando
  adversario..." / "Resolvendo o turno..." e avisos.
- `performAction` devolve `multiplier` (vantagem de tipo) para mostrar a
  efetividade. Textos em `domain/hud.js` (`calloutTexts`, `logLine`).
- Cartão em campo: a linha do power-up estourava a moldura ("Feriado: DEF
  +100% (este turno)", 2 linhas). Agora "DEF +100% ativo" / "DEF +100%
  prox. turno" (cabe na coluna de ~26 caracteres).
- Motivo: o usuário achou as ações do turno escondidas na linha amarela
  embaixo do HUD.

## 2026-11-23 — validação no Quest 3, precisão e PP, troca gasta o turno, bola fora da arena

### Validação no Quest 3 (usuário)
- Ok: bola segurada desliza rente; partida contra a CPU legível; balões,
  registro e HUD legíveis; pinça; colisões na arquibancada (não abre);
  carretilha reta (bola defasada ao passar o laser pelo chão: aceito).
- Novos itens no A_FAZER: balões que se sobrepõem, texto de efetividade
  apagado, prévia e gesto de reset com as mãos.

### Mudanças
- **Precisão e PP** (`ATTACKS` em `config/battle.js`): Chamada Oral 30 /
  100% / 15 PP, Prova Surpresa 40 / 90% / 10, Trabalho em Grupo 50 / 80% /
  8, Reprovar 60 / 65% / 5. `performAction` gasta 1 PP e sorteia o acerto
  (`rollHit`, `random` injetável); errou = `missed`, sem dano. PP contado
  por PokeProf (`Pokeprof.ppLeft/spendPp/restorePp`); o reset devolve.
  Ataque sem PP: botão travado e `battle.choose` recusa; a CPU só sorteia
  ataques com PP (sem nenhum, usa power-up).
- HUD: detalhe do botão virou "~33 dano | 65% | PP 5/5" (sem adversário
  em campo: "Poder 60 | 65% | PP 5/5"). Balão "Errou!" em branco; registro
  "J2 Rodinha: Reprovar errou!".
- **Trocar gasta o turno:** recolher um PokeProf de pé com o turno aberto
  (botão Trocar ou pegando a bola do campo) vira a escolha `switch`,
  substituindo outra já feita. O adversário pode escolher enquanto isso
  (`canChoose` aceita adversário "trocando"), mas o turno só começa quando
  o novo PokeProf pousa (`maybeStartTurn` no `POKEMON_RELEASED`). A troca
  vai primeiro no turno; o ataque do adversário acerta quem entrou. Balão
  "Vai, X!", registro "J1 trocou: X entrou", status "Volte, X! (gasta o
  turno)".
- **Bola fora da arena** (`ARENA_BOUNDS` = lado de dentro das muretas,
  `isOutsideArena` em `domain/battle.js`): solta fora por 0,8 s
  (`OUT_OF_ARENA_RETURN_DELAY`) volta voando ao suporte do dono
  (`ball-rack.checkOutOfArena`); fora da arena o PokeProf não sai, nem no
  chão atrás da mureta (antes saía).

### Decisões e motivos
- **Valores de precisão/PP** são os sugeridos no A_FAZER (usuário não
  mudou). Teste garante "mais poder → precisão e PP menores ou iguais".
- **PP gasto ao executar**, não ao escolher: se o PokeProf desmaia antes
  de agir, ou o alvo já caiu, não perde PP (como no Pokémon). Errar gasta.
- **Troca livre fora do turno aberto:** repor um desmaiado ou lançar
  enquanto o adversário não tem ninguém em campo não é "trocar".
- **Pegar a bola do campo também conta como troca**, para não haver um
  jeito de trocar de graça.
- Bola fora da arena: espera de 0,8 s para ver a bola bater na
  arquibancada antes de voltar; segurada, voando ou com PokeProf fora não
  conta (laser alcança 15 m).
- Testes de turno passam um `random` fixo (`HIT`/`MISS`): com a precisão,
  `Math.random` deixaria os testes instáveis.

### Pendências
- Validar no Quest 3 (lista no A_FAZER).

## 2026-11-23 — tela inicial (etapa 1 dos 2 jogadores)

### Mudanças
- **Sistema `game-flow`** (`systems/game-flow.js`): modo `menu` ou
  `match` (com `opponent`, por ora só `cpu`). O jogo começa no menu.
  `startMatch(opponent)` / `openMenu()` resetam o jogo (GAME_RESET) e
  avisam GAME_MODE_CHANGED. Constantes em `config/menu.js`.
- **Tela inicial** (componente `main-menu`, uma entidade no
  `index.html`): painel 3D 1,4 m à frente da cabeça. Telas: início (J1 x
  COMP, J1 x J2, Creditos), J1 x J2 (Criar sala / Entrar cinzas com aviso
  "Em breve: partida online", Voltar) e créditos (painel branco com a foto
  do Murilo e "Voltar"). Navegação pura em `domain/menu.js`
  (`chooseMenuOption`, `panelPlacement`, `stackPositions`).
- **No menu:** nenhuma bola pode ser pega (`isFreeGrabbable` consulta o
  `game-flow`), o HUD de batalha some e fica sem botões, a CPU não joga
  (`cpu-player` só age em partida contra a CPU).
- **Fim de jogo:** HUD com "Jogar de novo" e "Menu" lado a lado; "Menu"
  (`HUD_ACTIONS.MENU`) volta para a tela inicial.
- Pinça em botões de painel extraída para `utils/pinch.js`
  (`pinchWorldPoint`, `buttonAtPoint`), usada pelo HUD e pelo menu.

### Decisões e motivos
- Painel parado no mundo, posicionado ao abrir o menu e ao entrar/sair do
  VR (a cabeça "pula"): seguir a cabeça enjoa, e o jogador não anda no
  menu.
- Painel e HUD escondidos ficam **sem botões** (não só invisíveis): o
  raycaster do A-Frame acerta objetos invisíveis, e um botão escondido
  poderia "roubar" o laser ou o clique.
- Trocar de modo sempre reseta: a partida começa limpa e o menu não
  guarda PokeProf em campo.
- Créditos com a foto do Murilo: pedido do usuário (piada interna,
  provisório).

### Pendências
- Etapas 2–6 dos 2 jogadores (A_FAZER). Validar o painel no Quest 3.

### Ajuste no mesmo dia — menu abaixo do chão ao entrar no VR; aba "PokeProf"
- No Quest, ao apertar VR o painel ia para baixo do chão: era
  reposicionado logo no `enter-vr`, quando a câmera ainda está na altura 0
  (o headset só manda a posição da cabeça nos quadros seguintes). 1ª
  tentativa (esperar a cabeça passar de 0,5 m e posicionar uma vez) não
  resolveu no Quest. Agora o `main-menu` acompanha a cabeça a cada quadro
  por 2,5 s depois de entrar/sair do VR (vale a última posição do headset)
  e, depois disso, volta para a frente da cabeça se ficar a mais de 3 m
  dela ou mais de 1 m abaixo (`shouldReplacePanel`); o centro nunca fica
  abaixo de 0,9 m (`minHeight` em `config/menu.js`). Mesmo princípio do
  HUD, que relê a cabeça a cada quadro e funciona no Quest.
- Título da aba do navegador: "PokeProf".

## 2026-11-23 — controles no PC corrigidos; teste de conexão (etapa 2)

### Mudanças
- **Mouse no navegador do PC:** o `<a-cursor>` de olhar (raio fixo no
  centro da tela) virou `cursor="rayOrigin: mouse"` (`#mouse-cursor`): o
  raio sai do ponteiro. `cursor-grabber`: clique na bola pega e ela vem
  para a "mão" (`MOUSE_HOLD_OFFSET`, 60 cm à frente da câmera); segurando,
  clique em qualquer lugar do canvas arremessa na direção do raio do mouse
  (`MOUSE_THROW_SPEED` 6 m/s + 2 m/s para cima); arrastar mais de 6 px
  (girar a câmera) não arremessa (`domain/mouse.js`). No VR o cursor do
  mouse desliga (`desktop-cursor`). Coluna "Computador" de volta na
  tabela de controles do README.
- **Etapa 2 (J1 x J2):** `site/net-test.html` (página 2D) cria/entra numa
  sala de 4 dígitos, troca pings a cada 2 s e mostra o tempo de ida e
  volta e o tipo de conexão (rede local, P2P pela internet ou TURN).
  Usa o transporte que o jogo vai usar: `src/net/peer-transport.js`
  (PeerJS 1.5.4 via unpkg; `host`/`join`/`send`/`on`/`close`/`stats`,
  erros `room-taken`, `not-found`, `full`, `timeout`, `network`),
  `domain/room.js` e `config/network.js`.

### Decisões e motivos
- **Causa do "não funciona no navegador":** o cursor ficava no centro da
  tela (não seguia o mouse), o 2º clique precisava acertar a própria bola
  e, principalmente, a bola pega continuava em cima do suporte — ao soltar,
  o suporte a encaixava de volta e anulava o arremesso. Agora a bola vem
  para a frente da câmera e bola arremessada (`data-thrown`) não é
  encaixada.
- **J2 no PC ou no Quest:** o usuário quer testar PC (navegador) x Quest;
  no Quest a partida é em VR (imersão), no PC com mouse/teclado. A página
  de teste é 2D só para medir a rede.
- Transporte testado de verdade (Chrome headless, duas conexões na mesma
  página, servidor público do PeerJS): sala abre, convidado entra,
  mensagens chegam, 3º recebe "full", código inexistente "not-found",
  código repetido "room-taken", saída percebida. Conexão local = "host".

### Pendências
- Testar PC x Quest na rede do Inteli com `net-test.html` (A_FAZER).
- Validar o mouse no navegador do PC.

## 2026-11-23 — salas J1 x J2 (etapa 3)

### Resultado da etapa 2
- Teste com `net-test.html`: na rede da faculdade o **P2P é bloqueado**;
  no roteador de casa conecta. Decisão do usuário: seguir com P2P e
  validar em casa; plano B (TURN/Supabase/roteador próprio) antes da
  apresentação (A_FAZER).

### Mudanças
- **Sistema `network`** (`systems/network.js`): `createRoom()` (sorteia o
  código; em uso → outro, até 5 vezes), `joinRoom(code)`, `leave()` (manda
  "bye"), `send(msg)`. Estados em `NETWORK_CHANGED` (idle, opening,
  waiting, joining, handshake, ready) com o erro. Conectados, os dois
  trocam `hello` com a versão do protocolo; iguais → `game-flow.startMatch
  ("player", role)`. O outro sair na partida → `NETWORK_LOST` + menu com
  "O adversario saiu da partida". Voltar ao menu encerra a conexão.
  Outras mensagens → `NETWORK_MESSAGE` (etapa 4). `TransportClass`
  trocável (o e2e usa um transporte falso, sem internet).
- **Menu:** "Criar sala" → tela com o código grande, "Aguardando J2..." e
  Cancelar; "Entrar" → código digitado ("4 8 _ _") + teclado 3 x 4 (0–9,
  Apagar, Entrar) + Voltar, painel mais alto (1,02 m). Erros em vermelho
  (`NETWORK_TEXTS` em `config/network.js`). Regras puras em
  `domain/room.js` (`typeRoomKey`, `displayRoomCode`, `isCompatibleHello`)
  e `domain/menu.js` (`chooseMenuOption` devolve `network`: create, join,
  leave; `MENU_BACK`).
- `game-flow` guarda `role` (host/guest); a CPU não joga em J1 x J2.
- PeerJS 1.5.4 carregada no `index.html`.

### Decisões e motivos
- **Troca de "hello" com versão** antes de começar: Pages e Docker local
  podem servir versões diferentes do jogo nos dois aparelhos; melhor
  avisar do que dessincronizar.
- **Aviso de saída no menu, não no HUD:** o jogo volta ao menu quando o
  outro sai (não dá para continuar sozinho); o aviso fica guardado e
  aparece quando o painel abre.
- Etapa 3 só conecta e abre a partida nos dois: a batalha ainda roda
  separada em cada aparelho (sincronizar = etapa 4).

### Pendências
- Etapa 4 (sincronizar a batalha, J2 do outro lado do campo). Validar as
  salas PC x Quest em casa.

## 2026-11-24 — sincronização da batalha J1 x J2 (etapa 4)

### Mudanças
- **Protocolo da batalha** (`domain/protocol.js`, `MESSAGE_TYPES` em
  `config/network.js`): montagem e validação das mensagens entre J1 e J2
  (`throw`, `choose`, `recall`, `playAgain`, `released`, `recalled`,
  `blocked`, `turnStarted`, `turnAction`, `turnResolved`, `gameOver`,
  `reset`). `applyTurnAction` em `domain/turn.js` aplica no convidado o
  resultado já calculado pelo anfitrião (mesmo dano, PP, cura e boost).
- **Convidado (J2) do outro lado do campo:** `PLAYERS.p2.spawn` em
  `z = -7` virado para `+z` (`yaw = π`); `player-rig` posiciona o rig no
  box do jogador local (`game-flow.localPlayer()`) e zera `lastSafeHead` da
  colisão; `battle-hud` troca para `player: p2` (faixa vermelha e título
  "J2").
- **Autoridade no anfitrião (`systems/battle.js`):** no convidado, escolher
  ataque/power-up não inicia o turno localmente nem agenda fim de jogo —
  `startRemoteTurn`, `applyRemoteAction`, `finishRemoteTurn` e
  `applyRemoteGameOver` aplicam o que chega do J1.
- **Componente `remote-player`** (`components/game/remote-player.js`, no
  suporte do J2 ao lado do `cpu-player`): trava as bolas do adversário
  (`data-no-grab`) nos dois aparelhos; no J1 recebe `throw`, `choose`,
  `recall` e `playAgain` do J2 e transmite `released`, `recalled`,
  `blocked`, `turnStarted`, `turnAction`, `turnResolved`, `gameOver` e
  `reset`; no J2 envia as ações locais e aplica as mensagens do J1.
- **Soltura autoritativa (`pokemon-release`, `physics-body`):**
  `throwFromHand` emite `BALL_THROWN`; no convidado, `pokemon-release`
  espera o `released` do anfitrião (`settleAt` + `releaseAt`) para os dois
  lados verem o PokeProf na mesma posição.

### Decisões e motivos
- **Sem espelhar coordenadas:** cada jogador fica no seu lado real da
  arena (`p1` em `+7` olhando `-z`, `p2` em `-7` olhando `+z`), então
  posições de bolas e PokeProfs são trocadas direto em coordenadas de
  mundo.
- **J2 não sorteia acerto nem dano:** `applyTurnAction` usa os números
  mandados pelo J1, evitando que um ataque acerte num aparelho e erre no
  outro.
- **`settleAt` ao pousar bola remota:** mantém `landedOn = "ground"` para
  que pegar a bola do campo depois continue disparando `BALL_TAKEOFF` e
  recolhendo o PokeProf.
- **WASD no navegador segue o olhar da câmera (`vertical-controls`):** o
  `wasd-controls` padrão do A-Frame no `#camera-rig` lia só o atributo
  `rotation` do rig e ignorava o giro da câmera filha (`look-controls`) e
  o `rotation.y = π` do J2, fazendo o `W` andar para trás ao girar a visão
  em 180°. O movimento por teclado (WASD/setas) passou a usar
  `camera.getWorldDirection()` projetado no chão e `player-rig.translate()`,
  igual ao analógico do controle.

### Pendências
- Validar partida completa PC x Quest 3 em casa (arremesso, turnos, troca,
  fim de jogo e jogar de novo).

## 2026-12-01 — modelo 3D do Rodinha (primeiro passe)

### Mudanças
- `site/assets/models/professores/rodinha.glb` (~15 mil triângulos, 276 KB,
  51 peças, sem rig nem animação). **Ainda não usado no jogo.**
- Pasta `blender/` (no `.gitignore`): `rodinha.blend` e os scripts que geram
  o modelo pela extensão MCP do Blender (`scripts/lib.py`, `rodinha.py`,
  `render.py`, `export.py`, `bl.py` envia um script para a porta 9876).

### Decisões e motivos
- **Estilo chibi caricato:** semelhança pelos traços marcantes (óculos, bigode,
  cabelo), não realismo, que fica estranho.
- **Peças rígidas separadas** com nomes `.L`/`.R`: cada uma vai ser parenteada
  a um osso; animar fica simples e o export continua leve.
- Modelado com ~1 m de altura, olhando para `-Y` no Blender (`+Z` no glTF).
  No jogo, escalar para a altura do PokeProf (`POKEMON_SIZE`).
- Caneta é um Empty `Caneta` com as peças filhas: a ponta fica na origem local
  dele, que é de onde vão sair os efeitos de fogo.
- Só os `.glb` sobem; fontes do Blender ficam fora do git.

### Pendências
- Rig + animações (parado, ataque com a caneta, dano, desmaio).
- Trocar a primitiva do Rodinha pelo `.glb` no jogo.
- Ataques por professor (hoje `ATTACKS` é global): Rodinha com "Canetada",
  "Reprovar", "Fumaça neles", "Bigodada" e VFX vermelhos/fumaça.

## 2026-12-01 — Rodinha: ajustes do modelo, rig e animações

### Mudanças
- Modelo: cabeça 1,45× (mais cômica), costeleta saindo do próprio cabelo
  (corte da linha do cabelo desce na frente da orelha), ombros dentro do
  tronco, bolso curvo projetado no peito com caneta encaixada, cordão saindo
  da gola e crachá pendurado na presilha.
- Rig `Rodinha.Rig` (peças rígidas presas a ossos, sem skinning): Root, Hips,
  Spine, Head, Brow.L/R, Mustache, Pen (+ Grip.L/R), UpperArm/Forearm L/R,
  Leg L/R. As mãos seguem a caneta por IK (com esticada leve); o exportador
  converte o IK em quadros-chave.
- Animações no `.glb` (30 fps): `Parado` (loop, 1–41), `Canetada` (1–36),
  `Reprovar` (1–48), `FumacaNeles` (1–50), `Bigodada` (1–40), `Dano` (1–26),
  `Desmaio` (1–56, termina deitado). `rodinha.glb` tem 410 KB.
- `site/model-test.html`: página de teste fora do jogo (`?prof=`, `&clip=`),
  com botões/teclas por animação.
- Scripts em `blender/scripts/`: `rodinha_rig.py` (rig + animações) roda no
  mesmo envio depois de `lib.py` e `rodinha.py`.

### Decisões e motivos
- **IK nas mãos, animação só na caneta e no corpo:** a caneta é segurada com
  as duas mãos; animar os braços à mão faria as mãos escaparem dela.
- **Ponta da caneta sempre do lado direito dele:** os braços do chibi
  alcançam só ~0,29 m; com a ponta à esquerda, a mão direita não chega. O
  script mede a folga mão–pega em cada quadro-chave.
- **Fumaça neles gira o tronco 25° para a esquerda** para a ponta da caneta
  apontar para o adversário (frente), com a cabeça compensando.
- **Método `playClip`, não `play`:** `play` é método do ciclo de vida do
  componente A-Frame; ele é envolvido e ignorado quando a entidade já está
  tocando, então as animações não trocavam.
- **Volta para `Parado` só quando termina a animação atual:** o golpe
  anterior, ainda saindo na transição, terminava e cancelava o `Desmaio`.

### Pendências
- Usar o `.glb` no jogo no lugar da primitiva do Rodinha, ligando os
  golpes/dano/desmaio aos eventos da batalha.
- Ataques por professor (hoje `ATTACKS` é global) e VFX de fogo/fumaça
  saindo da ponta da caneta (nó `Caneta`, origem na ponta).
- Testar o `model-test.html` no Quest (tamanho, desempenho).

## 2026-12-01 — Rodinha no jogo (modelo 3D animado)

### Mudanças
- `config/teacher-models.js`: professores com `.glb` (`TEACHER_MODELS`),
  nomes das animações comuns (`MODEL_CLIPS`: Parado, Dano, Desmaio),
  `HIT_REACTION_DELAY` (500 ms) e `CLIP_FADE`. Rodinha liga os golpes atuais
  às animações dele: Prova Surpresa → Canetada, Chamada Oral → Bigodada,
  Trabalho em Grupo → FumacaNeles, Reprovar → Reprovar.
- `domain/animation.js` → `reactionFor(detail, player, clips)`: decide a
  animação a partir do `TURN_ACTION` (quem ataca toca o golpe na hora; o alvo
  toca Dano ou Desmaio depois do impacto; erro, power-up e troca não animam).
- Componente `teacher-model` (`components/scene/`): carrega o `.glb`, ajusta a
  altura para `POKEMON_SIZE` com os pés no chão, toca "Parado" em loop e reage
  ao `TURN_ACTION`; volta para "Parado" ao fim de cada golpe; o "Desmaio" fica
  no chão.
- `pokemon-release` usa `teacher-model` quando o professor tem modelo e
  `generic-pokemon` nos demais.
- `FAINT_RECALL_DELAY` 900 → 2500 ms.
- Testes: `reactionFor` e "todo golpe tem animação em cada modelo" em
  `tests/domain.test.js`; e2e confere modelo carregado (0,61 m, pés em y 0),
  Parado → golpe → Dano no turno e Desmaio antes de recolher.

### Decisões e motivos
- **Animações disparadas pelo `TURN_ACTION`**, que já é emitido nos dois
  aparelhos (anfitrião em `performStep`, convidado em `applyRemoteAction`):
  nenhuma mensagem nova na rede, e os dois lados veem a mesma animação.
- **`FAINT_RECALL_DELAY` 2,5 s:** com 0,9 s o PokeProf voltava para a bola
  antes de cair; agora cabe o impacto (0,5 s) + o "Desmaio" (~1,9 s).
  `GAME_OVER_DELAY` (= FAINT_RECALL_DELAY + 800) cresce junto.
- **Mapeamento golpe → animação no config** até existirem ataques por
  professor (hoje `ATTACKS` é global); o teste de domínio falha se um golpe
  novo não tiver animação no modelo.
- **Altura medida no carregamento** (`Box3`) em vez de escala fixa: vale para
  qualquer `.glb` exportado, sem depender da altura do modelo no Blender.

### Pendências
- Testar no Quest: tamanho na arena, desempenho com o modelo, leitura dos
  golpes de longe e partida J1 x J2 com o Rodinha dos dois lados.
- Ataques próprios do Rodinha (nomes do pedido: Canetada, Reprovar, Fumaça
  neles, Bigodada) e VFX de fogo/fumaça saindo da ponta da caneta.
- Modelar Fabi e Murilo.

## 2026-12-01 — golpes por professor e efeitos visuais (Rodinha)

### Mudanças
- `config/teachers.js`: campo opcional `attacks` por professor, `attacksOf(nome)`
  (sem lista → `ATTACKS` padrão) e `ALL_ATTACKS`. Rodinha: Canetada (40/90/10),
  Bigodada (30/100/15), Fumaca Neles (50/80/8), Reprovar (60/65/5) — os mesmos
  degraus de força dos golpes padrão.
- `domain/turn.js`: `rules.attacks` aceita lista ou função nome → golpes
  (`movesOf`); `performAction` e `applyTurnAction` usam os golpes de quem age.
  `systems/battle.js` (validação da escolha, PP), `cpu-player` e `battle-hud`
  (página de ataques do PokeProf em campo) usam `attacksOf`.
- `config/vfx.js` + componente `attack-vfx` (`components/scene/`, entidade no
  `index.html`): efeitos por id de golpe — Canetada (bola de fogo da ponta da
  caneta), Bigodada (onda com rastro grosso de fumaça marrom saindo do bigode),
  Fumaca Neles (jato de fumaça com brasas da ponta da caneta), Reprovar (X
  vermelho + "REPROVADO" no alvo). Golpe que erra passa ao lado.
- Partículas: dois `THREE.Points` com shader próprio (cor/tamanho/alfa por
  partícula; fogo aditivo, fumaça normal), máx. 700 vivas.
- `teacher-model`: expõe `anchorWorld("pen" | "mustache")` (nós `Caneta` e
  `Mustache` do `.glb`, em `config/teacher-models.js → anchors`); o alvo reage
  no impacto do efeito (`impactDelay`), senão em `HIT_REACTION_DELAY`.
- `FAINT_RECALL_DELAY` 2500 → 3000 ms.
- **Correção:** a altura do modelo era medida em coordenadas de mundo durante
  o "pop" da soltura (escala ~0,01→1), e o Rodinha ficava gigante quando o
  `.glb` terminava de carregar antes do pop acabar. Agora é medida no espaço
  do próprio modelo.

### Decisões e motivos
- **Golpes por professor como dado no config**, com os padrão como reserva:
  Fabi e Murilo continuam iguais até terem golpes próprios; ids únicos (teste)
  porque efeito e animação são escolhidos pelo id.
- **Mesmos números dos golpes padrão** para não mexer no balanceamento agora
  (o teste de balanceamento usa poder médio, não os golpes).
- **Efeitos disparados pelo `TURN_ACTION`**, como as animações: aparecem nos
  dois aparelhos sem mensagem nova na rede.
- **Partículas próprias em vez de biblioteca:** 2 chamadas de desenho, sem
  dependência nova; tamanho em pixels calculado pela projeção da câmera (e do
  olho, no VR).
- **e2e mede a altura no espaço do PokeProf:** medir em mundo escondia o bug
  acima (a medida coincidia com o erro no mesmo instante do pop).

### Pendências
- Testar no Quest: leitura dos efeitos a 7 m, desempenho com fumaça densa.
- Golpes próprios e efeitos para Fabi e Murilo (depois dos modelos).

## 2026-12-01 — Rodinha na altura do peito do jogador

### Mudanças
- `config/teacher-models.js`: `height` por modelo (Rodinha 1,3 m) e
  `teacherHeight(nome)` (sem `height` → `POKEMON_SIZE`).
- A criatura guarda a altura em `data-height` (`config/pokemon.js →
  creatureHeight`): plaquinha do dono (`OWNER_TAG_GAP` acima do topo),
  clarões de soltura/troca, balões (`FIELD_CALLOUT.height` + diferença para
  `POKEMON_SIZE`) e mira dos efeitos (`FX_AIM_RATIO` × altura) acompanham.

### Decisões e motivos
- **Altura por professor, não um `POKEMON_SIZE` maior:** as criaturas
  genéricas continuam do tamanho de antes; cada modelo novo escolhe a sua.
- **1,3 m:** o usuário pediu "na altura do peito"; os olhos do jogador ficam
  a 1,6 m.

### Pendências
- Conferir no Quest se 1,3 m fica bom de longe e de perto.

## 2026-12-01 — Murilo: modelo, animações, golpes e easter egg

### Mudanças
- Modelo (`blender/scripts/murilo.py`, `murilo.blend` fora do git): chibi com
  cabeça 1,45×, sorrisão (boca em "D" com dentes e língua), olhos fechados de
  riso, óculos retangulares (frente preta, hastes vermelhas), cabelo grisalho
  penteado de lado, corpo cheio com barriga, camiseta clara com estampa de
  pokébola projetada no corpo, jeans, tênis, relógio; pokébola na mão direita;
  filho de fantasia amarela (capuz com orelhas, rabo de raio) ao lado.
- Rig (`murilo_rig.py`): braços por direção (sem IK — a pokébola fica em uma
  mão), osso `Mouth` (abre a boca no grito/risada), `Ball` (some da mão no
  arremesso), filho com esqueleto próprio sem pai (`Kid`, `KidHead`,
  `KidArm.L/R`: não cai junto no desmaio). 8 animações: Parado, Capturar,
  CapturarFilho, SenhoresESenhoritas, RisadaEnsurdecedora, PesoNaConsciencia,
  Dano, Desmaio. `murilo.glb` (658 KB) + `murilo_filho.glb` (171 KB, só o
  filho, para o projétil; `export_part.py`).
- Golpes do Murilo em `config/teachers.js`: Capturar (60/65/5), Senhores e
  Senhoritas (30/100/15), Risada Ensurdecedora (40/90/10), Peso na Consciencia
  (50/80/8).
- `config/teacher-models.js`: Murilo (altura 1,4 m, anchors `hand`/`mouth`,
  `lastPp: { capturar: "CapturarFilho" }`). `reactionFor` aceita `lastPp` e o
  `hitDelay` recebe o detail (atraso do efeito certo).
- `config/vfx.js`: `fxFor(id, ppLeft)` (variante `lastPp`), `impactDelay(id,
  ppLeft)`; novos tipos no `attack-vfx`: `model` (.glb voando girando em arco —
  a pokébola do pacote de modelos e o filho), `shout` (anéis de som + palavras
  voando) e `cloud` (nuvem preta com chuva e relâmpagos sobre o alvo).
- HUD: nomes de golpe longos encolhem para caber numa linha.
- `FAINT_RECALL_DELAY` 3000 → 3600 ms (impacto do filho ~1,7 s + Desmaio).

### Decisões e motivos
- **Easter egg pelo `ppLeft` do `TURN_ACTION`:** o anfitrião já manda o PP
  restante e o convidado recalcula ao aplicar; os dois veem o filho voando sem
  mensagem nova.
- **Projéteis com modelo carregados uma vez e clonados:** sem espera de rede
  no meio do golpe; tamanho normalizado pela maior medida do .glb.
- **Filho exportado à parte antes do rig:** o projétil precisa só das peças do
  filho, sem esqueleto.

### Pendências
- Testar no Quest: tamanho, leitura dos anéis e da nuvem a 7 m, desempenho
  com os dois modelos em campo.
- Fabi: modelo, golpes e efeitos.

## 2026-12-02 — Fabi: modelo, animações, golpes e efeitos

### Mudanças
- Modelo (`blender/scripts/fabi.py`, `fabi.blend` fora do git): chibi com
  cabeça 1,45×, olhos amendoados e puxados (canto de fora levantado, linha dos
  cílios), sorriso com dentes, argola de frente no septo, óculos de armação
  fina dourada, colar com pingente; cabelo longo e liso em dois objetos (casco
  + mechas da frente, para o metaball não criar "membranas" no pescoço);
  camiseta com estampa de praia projetada no corpo, jeans flare, sandália de
  salto; bracinhos abertos; cachorrinho (rabo em curva) e sushi (nigiri) na mão.
- Rig (`fabi_rig.py`): braços por direção, `Mouth`, `Sushi` (escondido; só
  aparece no Sayonaralho — `DEFAULTS` no primeiro/último quadro), cachorro com
  esqueleto próprio sem pai (`Dog`, `DogHead`, `DogTail`). 7 animações:
  Parado, Cachorrada, Sayonaralho, RaioVerde, TDA, Dano, Desmaio. `fabi.glb`
  (756 KB) + `fabi_cao.glb` e `fabi_sushi.glb` (projéteis).
- Golpes da Fabi em `config/teachers.js`: Cachorrada (40/90/10), Sayonaralho
  (30/100/15), Raio Verde (60/65/5), TDA (50/80/8). Agora os três professores
  têm golpes próprios; `ATTACKS` fica como reserva.
- `attack-vfx`: tipos `run` (o cachorro corre aos pulinhos até o alvo, com
  poeira, e para antes dele), `bolt` (raio redesenhado a cada ~45 ms) e
  `spiral` (três fios girando em espiral); moldes guardam o ponto mais baixo
  (pés no chão).
- `blender/scripts/stitch.py`: folha de contato montada dentro do Blender (o
  Pillow deixou de estar disponível no Python do sistema).

### Decisões e motivos
- **Olhos puxados a pedido do usuário**, no mesmo estilo cartum dos outros
  (amêndoa inclinada), sem exagero.
- **Cabelo em dois objetos:** com um só metaball, o casco e as mechas se
  fundiam perto do pescoço em membranas estranhas.
- **Cachorro e sushi independentes:** somem da cena no lançamento e o jogo
  lança um clone; o cachorro volta trotando no fim da animação.

### Pendências
- Testar no Quest: tamanho, leitura do raio/espiral, desempenho com dois
  modelos em campo.

## 2026-12-02 — Fabi: ajustes de visual

### Mudanças
- Sem bochechas rosadas; camiseta azul petróleo com estampa de girassol
  (projetada no peito); calça branca; nariz vermelho no cachorro.
- Cabelo refeito: em vez de metaball, uma superfície contínua montada em
  colunas ao redor da cabeça (casco que acompanha a cabeça, risca no meio,
  testa à mostra; abaixo da cabeça desce liso e assenta nos ombros/costas;
  mechas da frente emoldurando o rosto; sulcos de fios e pontas em V).
  `fabi.glb` 727 KB, ~33 mil triângulos.

### Decisões e motivos
- **Cabelo por colunas (loft) em vez de metaball:** o metaball deixava o
  cabelo com cara de capacete brilhante e mechas em tubo; a superfície
  controlada por função dá a silhueta de cabelo liso caindo, sem emendas, e a
  borda do rosto sai lisa (cada coluna da frente termina na linha do cabelo).
- **Girassol como estampa** (o pedido inicial era na mão; o usuário corrigiu).
- Hastes dos óculos rosa-claro (frente continua dourada); boca e dentes mais
  rentes, acompanhando a curva do rosto (cada vértice segue a superfície da
  cabeça), para não saltarem de perfil.
- Golpe "Raio Verde" renomeado para "Raio Verde Lesbico" (só o rótulo; o id `raio-verde` segue igual).

## 2026-12-04 — HUD compacto na luta; óculos e delineado da Fabi

### Mudanças
- HUD (feedback: ocupava a maior parte da tela e tirava o foco da luta):
  - Modo compacto enquanto o turno resolve (`domain/hud.js → isHudCompact`):
    some a grade de botões e o registro, o painel fica só com título + status
    e os cartões dos PokeProfs encolhem para 70% (`HUD_COMPACT_CARD_SCALE`).
    Volta completo quando o turno termina (`hud.dataset.compact`).
  - HUD em escala 0,8 (`HUD_SCALE`), mais para o lado (44°) e mais baixo
    (0,36 m abaixo dos olhos); alcance da pinça corrigido pela escala.
  - Registro da batalha do lado de fora do painel (longe do campo), 5 linhas.
- Fabi: delineado refeito como traço liso (curva com espessura que afina até
  a ponta do "gatinho") e óculos com contorno entre o oval e o quadrado
  (superelipse) e o canto de fora de cima puxado. Helper `tube()` (curva
  NURBS com espessura → malha) em `fabi.py`.

### Decisões e motivos
- **Compacto só durante a resolução, não enquanto espera o adversário:**
  esperando, o jogador ainda pode trocar a escolha (Trocar); resolvendo, a
  luta acontece no campo e o menu não tem nada a oferecer.
- **Cartões continuam no compacto (menores):** a vida caindo é a informação
  mais importante durante a luta.
- e2e: `logRightOfPanel` virou `logOutsideLeftOfPanel`; `switchLockedWhileResolving`
  virou `hudCompactWhileResolving`/`hudNoButtonsWhileResolving`/`hudLogHiddenWhileResolving`;
  novo `hudFullAfterTurn`.

### Pendências
- Validar no Quest se o HUD na nova posição continua confortável de alcançar
  com a pinça e o laser.
- Cartões dos PokeProfs lado a lado na linha de cima (pedido do usuário): o
  do jogador sobre o painel, o do adversário à esquerda, em cima do registro
  da batalha, com lugar fixo. e2e: `opponentCardBesideMine`,
  `opponentCardKeepsPlace`.
- Pendência: no PC, o registro da batalha (à esquerda do painel desde a
  mudança do HUD compacto) fica fora da tela; no VR aparece ao virar a cabeça.
- Removidos os balões de texto sobre os PokeProfs (nome do golpe, dano,
  "Errou!", efetividade, desmaio): componente `battle-callouts` apagado, com
  `FIELD_CALLOUT` (`config/hud.js`) e `calloutTexts`/`effectivenessNote`
  (`domain/hud.js`) e seus testes. Motivo (pedido do usuário): poluíam o
  campo e se sobrepunham; agora os efeitos dos golpes, a barra de vida nos
  cartões e o registro do HUD contam o que aconteceu.
- Registro da batalha com a mesma largura do painel e dos cartões (`HUD_LOG.width` 0,439, `wrapCount` 52): o cartão do adversário fica alinhado em cima dele.


## 2026-12-04 — desmaios com cena, hashis da Fabi, Rodinha explode em fumaça

### Mudanças
- Golpe da Fabi volta a se chamar "Raio Verde" (pedido do usuário; id igual).
- **Desmaios refeitos no Blender** (`*_rig.py`), com o objeto da mão caindo:
  - `lib.py → bake_drop(...)`: solta um osso no quadro `f0` e grava um
    quadro-chave por quadro (arco até o chão, quique, rolagem; `lay_flat`
    deita objetos compridos). Calcula no espaço do armature e converte para o
    osso, então funciona com o pai caindo junto.
  - Rodinha: a caneta escapa das mãos no quadro 30 e cai deitada à frente
    (sem giro: girando, ela atravessava o rosto dele). O IK das mãos é
    desligado no mesmo quadro (influência animada; ligada em todas as outras
    actions para o exportador não herdar o 0).
  - Murilo: a pokébola cai e rola; o filho se assusta, corre até a barriga do
    pai, dá tapinhas e termina olhando para a frente, preocupado. "Desmaio"
    1,9 → 3,3 s.
  - Fabi: o cachorro dá a volta pelo lado direito dela (contornando o braço
    aberto), pula no peito e lambe o queixo. "Desmaio" 1,9 → 3,5 s.
- **Hashis no lugar do sushi** (Fabi): dois palitos de laca vermelha com faixa
  dourada e ponta de madeira, na linha do antebraço; osso/nó `Hashi`
  (`anchors.hand`). Projétil `fabi_hashi.glb` (Sayonaralho, `size` 0,9 m:
  "hashis gigantes"); `fabi_sushi.glb` apagado.
- **Rodinha explode em fumaça ao desmaiar:** `FAINT_FX` / `faintFxFor` em
  `config/vfx.js` (por professor) e tipo `poof` no `attack-vfx` (anel de
  fumaça no chão, coluna subindo, fagulhas). Começa no impacto do golpe +
  `after` (1,35 s = quando ele bate no chão).
- `FAINT_RECALL_DELAY` 3600 → 5400 ms (impacto mais lento ~1,7 s + desmaio
  mais longo ~3,5 s); `GAME_OVER_DELAY` cresce junto.
- e2e: `fabiHandAnchor`, `faintClipsMs`, `faintFitsRecallDelay` (todo
  "Desmaio" + impacto mais lento cabe no `FAINT_RECALL_DELAY`),
  `rodinhaPoofQueued`, `rodinhaFaintSmoke`; esperas do desmaio ajustadas.

### Decisões e motivos
- **Queda do objeto no Blender, não no jogo:** a animação já roda nos dois
  aparelhos pelo `TURN_ACTION`, sem código novo de física nem mensagem de rede;
  filho e cachorro também precisavam de animação nova de qualquer jeito.
- **Cachorro no peito, não ao lado da cabeça:** deitada, ela olha para cima e
  de lado o focinho só alcançava o cabelo; em cima do peito a lambida fica
  legível de longe.
- **Fumaça sem esconder o Rodinha:** ele fica deitado sob a fumaça e, quando
  ela baixa, a caneta caída continua à vista (os dois pedidos juntos).
- **Checagens do e2e que medem o desmaio ficam depois dos golpes da Fabi:** um
  `await import(...)` no meio deles mudava o tempo do carregamento e quebrava
  `vfxDogRunning`/`vfxSpiralHeads`.

### Pendências
- Testar no Quest: leitura da caneta/pokébola caídas, do filho e do cachorro a
  7 m; fumaça do Rodinha (desempenho com 68 puffs grandes); se 5,4 s até
  recolher parece longo demais.
- `vfxDogRunning` no e2e oscilou entre execuções com o mesmo código
  (true/false); provável corrida com o carregamento do molde `fabi_cao.glb`.
  Investigar.
- Fontes do Blender (`blender/`) seguem fora do git: os `.blend` e scripts
  novos só existem nesta máquina.

## 2026-12-04 — Risada com efeito próprio; hashis voam como dardos

### Mudanças
- **Risada Ensurdecedora** deixa de usar os anéis do grito (era o mesmo
  efeito do Senhores e Senhoritas): novo tipo `laugh` no `attack-vfx`. As
  letras "H", "A", "H", "A"... saem da boca uma a cada 100 ms e vão pulando
  em fila até o alvo, de frente para a câmera, crescendo e balançando, com
  fagulhas amarelas. Senhores e Senhoritas fica só com os anéis de som.
- **Hashis como dardos:** `aim: true` no tipo `model` (`config/vfx.js`): o
  projétil voa de ponta seguindo a curva (olha para um ponto um pouco à
  frente no arco), sem girar, com um leve balanço. `fabi_hashi.glb`
  reexportado com a ponta em +Z (`export_part.py` ganhou `ALIGN_ROOT` /
  `ALIGN_FROM`, que giram o pai só durante o export). Arco 0,5 → 0,35 m.
- e2e: `laughLetters`, `laughLettersText`, `laughNoRings`, `shoutRings`,
  `hashiFliesTipFirst` (produto escalar da frente do hashi com a direção do
  alvo; 0,99) e `vfxLaughHashiCleaned`.

### Decisões e motivos
- **Letras espalhadas pelo caminho, não uma palavra só:** os jogadores veem o
  golpe de trás (atacante) ou de frente (alvo); uma palavra voando na linha do
  olhar parece parada. A fila de letras pulando mostra a risada avançando
  (pedido do usuário: "ver ele indo para frente").
- **Ponta no próprio .glb (+Z):** o `lookAt` do three.js aponta o +Z; alinhar
  no export evita calcular o eixo do modelo no jogo.

### Pendências
- Ver no Quest se as letras (~0,35 m) ficam legíveis a 7 m e se os hashis
  de ponta ficam claros vistos de trás da Fabi.

## 2026-12-08 — validação completa no Quest 3

### Validação no Quest 3 (usuário)
- Aprovados no headset: salas J1 x J2 (PC x Quest, criação/entrada, erros e
  aviso de saída), trajetória visual dos arremessos sincronizados (etapa 5
  dos 2 jogadores), tela inicial (1,4 m, botões com pinça/laser, créditos e
  "Menu"), PP/precisão no HUD, troca gastando o turno, espera de 0,8 s para
  bola fora da arena, troca mão ↔ controle, colisão andando de verdade e
  alcance/conforto do HUD na posição nova (44°, mais baixo, escala 0,8).
- Modelos 3D, efeitos e desmaios aprovados no Quest 3: Rodinha, Murilo
  (1,4 m) e Fabi (1,25 m) em campo, desempenho com dois modelos, letras
  "HAHA" da Risada e hashis de ponta a 7 m, fumaça do desmaio do Rodinha e
  tempo até recolher (5,4 s).

### Pendências
- Itens de código/teste ainda em aberto no `A_FAZER.md`: etapa 6 de rede
  (e2e com duas cenas em memória), oscilação de `vfxDogRunning` no e2e,
  plano B de rede para a faculdade, botão "Desistir", semana de sons e
  seleção de 3 entre 5 professores.

## 2026-12-08 — pacote de sons gerados e tela de teste (`sound-test.html`)

### Mudanças
- Gerados 44 arquivos `.mp3` procedurais (Python + FFmpeg) em
  `site/assets/sounds/`, com licenças registradas em
  `site/assets/sounds/CREDITOS.md` (CC0, sem áudios da franquia Pokémon):
  - P1: pokébola (pegar, arremesso, quique, abrir, recolher, bloqueio),
    HUD/menu (hover, clique, desativado), salas (entrou/saiu), batalha
    (acerto, errou, super/pouco efetivo, desmaio, boost, cura) e fim de jogo
    (vitória, derrota).
  - P2: gritos de entrada e golpes próprios de Rodinha, Murilo (incluindo
    `capturar-filho`) e Fabi, além dos golpes padrão.
  - P3: loop da torcida da arena, reações da torcida (`crowd-cheer`,
    `crowd-ooh`) e música cartoon de menu em loop (`menu-music`).
- Criado `site/src/config/sounds.js` como catálogo único (`SOUNDS`,
  `SOUND_GROUPS`, `SOUND_CHANNELS`, `soundSrc`).
- Criada a página `site/sound-test.html` no mesmo estilo de
  `model-test.html`: cena 3D com o professor no pedestal, abas por categoria,
  atalhos `1–9`, controles de volume (efeitos/música/mudo), alternância de
  áudio espacial 3D (`THREE.PositionalAudio`) vs global e disparo da
  animação correspondente no modelo ao testar golpes de um professor.
- Adicionados botões de troca de professor (`Rodinha`, `Murilo`, `Fabi`, via
  `TEACHER_MODELS`) em `site/model-test.html` para alternar o modelo sem
  mudar a URL (limpando o mixer e os listeners anteriores ao trocar).
- Teste em `tests/domain.test.js` garante que toda entrada de `SOUNDS`
  aponta para um `.mp3` existente e que todo golpe/efeito tem som.

### Decisões e motivos
- **Tela `sound-test.html` no molde de `model-test.html`:** permite ouvir
  todos os áudios com o professor e a animação correspondente na cena 3D e
  validar o posicionamento espacial antes de ligar o `game-audio` no jogo.
- **Efeitos mono e música/torcida estéreo:** `THREE.PositionalAudio`
  espacializa fontes mono no Quest 3; arquivos curtos (1,6–20 KB nos SFX)
  mantêm o carregamento leve.

### Pendências
- Validar os áudios gerados em `sound-test.html` e ajustar os que precisar
  (ou substituir vozes gravadas dos professores).
- Implementar `domain/sound.js` e o componente `game-audio` para ligar os
  sons aos eventos do jogo.

## 2026-12-08 — sons na partida e HUD condicionado ao PokeProf

### Mudanças
- Ligado `game-audio` à cena: o áudio espacial toca junto da pokébola ou do
  professor; clique/hover do HUD e menu, salas, batalha, vitória/derrota e
  demais eventos usam os sons do catálogo. O arremesso e o quique variam o
  volume com a velocidade; o último PP de Capturar usa `capturar-filho`.
- Música cartoon toca no menu; na partida ela é substituída pelo loop da
  torcida, com reações a golpes fortes, erros e desmaios. O áudio só começa
  depois de um gesto do jogador.
- `domain/sound.js` escolhe os sons por ação. Os arquivos de áudio próprios
  dos golpes padrão não são usados: os impactos genéricos dão retorno sem
  mostrar esses ataques.
- O HUD fica oculto e sem botões até o PokeProf do jogador entrar em campo;
  assim, não há como abrir a página que mostraria os ataques padrão. A tela
  de resultado continua disponível após o fim da partida.
- Testes cobrem o mapeamento de sons e a visibilidade do HUD no e2e.

### Decisões e motivos
- Mantive os sons atuais dos professores como temporários, conforme pedido:
  poderão ser substituídos por gravações autorizadas sem mudar o fluxo da
  partida.
- Mantive som espacial para bolas e professores e sons globais para
  interface, música e torcida, para que o som acompanhe a origem correta no
  Quest.

### Pendências
- Validar posição e equilíbrio dos sons no Quest 3.
- Trocar os sons procedurais dos professores por gravações autorizadas e
  adicionar controles de volume separados para música/efeitos e mudo.

## 2026-12-08 — correção da reprodução de áudio no navegador

### Mudanças
- Renomeado o método do componente de áudio de `play` para `playSound`.
  O A-Frame reserva `play` para o ciclo de vida e substituía a implementação,
  impedindo que qualquer som carregasse.
- O e2e agora confirma que o desbloqueio solicita o buffer da música do menu,
  em vez de apenas registrar que um evento tentou tocar um som.

### Decisões e motivos
- A causa foi confirmada no navegador: `play` era o wrapper de ciclo de vida do
  A-Frame. O teste anterior interceptava esse wrapper e passava sem verificar
  o carregamento real.
- Após a correção, o navegador carregou os arquivos de áudio com HTTP 200,
  deixou o contexto em estado `running` e iniciou o loop ambiente.

### Pendências
- Confirmar no Quest 3 que os sons são audíveis e equilibrar a posição e o
  volume; a verificação no navegador não substitui o teste no headset.

## 2026-12-08 — torcida mais clara e configuração de áudio

### Mudanças
- Refeitos os três sons de torcida (`crowd-ambient`, `crowd-cheer` e
  `crowd-ooh`) com camadas de vozes sintéticas, para substituir o chiado
  parecido com ruído branco.
- Adicionada a tela **Som** ao menu inicial: volume de música e efeitos em
  passos de 10%, botão de mudo e persistência das preferências no navegador.
- Confirmado que a música fica restrita ao menu; durante a partida toca a
  torcida. A tela de configuração foi conferida visualmente no navegador.
- README, pendências e relatório de status atualizados.

### Decisões e motivos
- Usei vozes sintéticas sobrepostas para dar à torcida uma textura de
  pessoas reagindo, sem adicionar gravações de terceiros nem dependência em
  tempo de execução.
- Separei música e efeitos para permitir que o jogador ajuste a ambiência do
  menu sem alterar os sons da partida; mantive o mudo como controle rápido.

### Validação e pendências
- `npm test` (83 testes), `npm run test:e2e` e `git diff --check` passaram.
- Ainda falta ouvir e equilibrar os sons no Quest 3; os sons dos professores
  continuam provisórios até haver gravações autorizadas.

## 2026-12-09 — legendas maiores nos controles de áudio

### Mudanças e decisões
- Aumentado o tamanho das legendas de música e efeitos na tela de configuração
  de áudio, inclusive os símbolos `+` e `-` dos botões de volume. O ajuste
  melhora a leitura sem alterar o tamanho dos controles.
- Motivo: o usuário pediu para deixar maior a legenda dos botões de música e
  volume.

### Validação e pendências
- Validar a legibilidade no Quest 3; os testes automatizados verificam a
  tela e a persistência das preferências, mas não substituem a leitura no
  headset.

## 2026-12-09 — André (elétrico) e seleção do time

### Mudanças
- **André** (4º professor, tipo **Elétrico**): modelo (`blender/scripts/andre.py`:
  topete alto, cavanhaque moldado no rosto por grade projetada na cabeça,
  chave de fenda gigante amarela com nó `Chave` na ponta, tatuagem, relógio),
  rig e 7 animações (`andre_rig.py`: Parado, Iai, SaiCachorro, Peteleco, Que,
  Dano, Desmaio com a chave caindo via `bake_drop`). `andre.glb` (675 KB),
  foto `assets/img/Andre.jpg`.
- Golpes: Peteleco (30/100/15), IAI (40/90/10), Que? (50/80/8), Sai Cachorro
  (60/65/5). Atributos 95/60/40/75 (o mais rápido, frágil).
- **Tipo elétrico:** `TYPE_BEATS` virou lista por tipo (`beatsOf`): Eletrico >
  Agua, Grama > Agua e Eletrico. `isAdvantageCycle` → `isValidAdvantageMap`
  (todo tipo vence e perde de alguém, sem vantagem mútua — já serve para o
  pentágono com o 5º tipo). Cartão mostra "Tipo Grama > Agua/Eletrico".
  Balanceamento testa cada vantagem nos dois sentidos (André vence Murilo,
  Fabi vence André).
- **Efeitos novos** (`attack-vfx`): `quake` (Sai Cachorro: anéis correndo pelo
  chão do ponto da batida até o alvo, com poeira e faíscas) e `dizzy` (Que?:
  "?" girando na cabeça do alvo); projétil com `arc` (Peteleco reto e rápido,
  saindo da mão esquerda — anchor `flick: "MaoL"`); IAI reusa `shout` com
  "IAI" voando.
- **Sons:** `iai`, `sai-cachorro`, `cry-andre` ("Fimose", entrada) e
  `hurt-andre` ("Ain") convertidos das gravações na raiz (FFmpeg, mono,
  loudnorm); `peteleco` e `que` gerados. `domain/sound.js →
  hurtForTeacher`: som próprio de quem leva golpe (não toca no desmaio nem no
  erro). Removidos o primeiro segundo e um segundo final sem fala de
  `cry-andre.mp3`, para cortar a introdução e a pausa. Créditos em
  `site/assets/sounds/CREDITOS.md`.
- **Seleção do time** (etapas 1–3 do plano "5 professores"):
  - `domain/team.js` (`togglePick`, `isTeamComplete`, `isValidTeam`,
    `randomTeam`) + testes; `config/team.js` (`TEAM_SIZE` 3, textos, layout).
  - Sistema `team`: J1 x COMP → o computador sorteia 3 entre todos e a partida
    começa; J1 x J2 → depois do "hello" os dois escolhem; o J2 manda `team`,
    o J1 (com os dois) manda `teams` e os dois começam. Mensagens validadas em
    `domain/protocol.js`. Ganchos de teste: `cpuTeamOverride`, `random`.
  - Tela `team` dentro do menu inicial (`main-menu`): cartões com foto, nome,
    tipo e ordem marcada; "Confirmar (x/3)" só libera com 3; "Voltar" (online
    sai da sala); "Aguardando o adversario escolher..." no J1 x J2.
  - `ball-rack.setTeam` (evento `TEAMS_CHOSEN`): recria `pokeprof`, prévia e
    soltura nas bolas, na ordem escolhida; só o suporte local tem prévia (time
    do adversário escondido).
- e2e: seleção no anfitrião, no convidado e contra o computador
  (`hostTeamScreen`, `teamConfirmLockedWith2`, `hostWaitsGuestTeam`,
  `hostSentTeams`, `guestSentTeam`, `cpuTeamsApplied`, `opponentBallsHidden`,
  `ownBallsPreview`); o cartão do adversário passou a ser lido no HUD;
  `hudPointableByMouse` medido com o PokeProf em campo (antes passava por
  causa de botões do menu já removidos).

### Decisões e motivos
- **Seleção dentro do menu inicial**, não em modo novo: herda painel, laser,
  pinça e posicionamento já validados no Quest, e o jogo segue "no menu"
  durante a escolha (bolas travadas, HUD escondido, CPU parada, música).
- **Times pelo anfitrião:** o J1 só começa com os dois times e manda os dois
  ao J2 — os dois aparelhos montam as bolas iguais.
- **`startMatch` direto continua funcionando** com os times do HTML (testes e
  telas de teste não precisam passar pela seleção).

### Pendências
- Validar no Quest: tela de seleção (leitura dos cartões, pinça), efeitos do
  André a 7 m (no Chrome headless os textos grandes "?"/"IAI" aparecem com uma
  placa amarela, como as letras da Risada, que no Quest estão corretas).
- Gravação do "Que?" (hoje provisória). Os arquivos originais `.m4a.mp4` na
  raiz do repositório podem ser apagados (já convertidos).
- 5º professor e 5º tipo (fechar o pentágono de vantagens).

## 2026-12-09 — remoção dos sons provisórios de plateia

### Mudanças e decisões
- Removidos `crowd-ambient`, `crowd-cheer` e `crowd-ooh` do catálogo, da
  reprodução na partida e dos arquivos de áudio.
- As ações de erro, acerto super efetivo e desmaio mantêm seus efeitos
  próprios, sem as reações de plateia. A partida fica sem som de fundo até a
  escolha de novos áudios.
- Motivo: o usuário considerou os três sons ruins e vai procurar substitutos.

### Validação e pendências
- `npm test` (90 testes) e `npm run test:e2e` passaram; o e2e confirmou que
  não há loop de plateia nem música durante a partida.
- Validar os demais efeitos e a experiência auditiva no Quest 3.
- Aguardando a escolha de novos sons de plateia.

## 2026-12-09 — corte do silêncio no áudio do IAI

### Mudanças e decisões
- Removido cerca de 1 segundo de silêncio antes da voz e 0,69 segundo do
  final de `iai.mp3`; o clipe passou de 2,69 s para aproximadamente 1,02 s.
- Mantidos o áudio mono, a taxa de 44,1 kHz e o bitrate original de 64 kbps.
- Motivo: o atraso entre o começo da animação e o grito deixava o movimento
  do André fora de sincronia com o áudio.

### Validação e pendências
- Confirmar no Quest 3 que o grito acompanha a animação.

## 2026-12-09 — André: novo cabelo, olhos, barba e áudio de entrada

### Mudanças e decisões
- `blender/scripts/andre.py`: o topete liso deu lugar a um cabelo espetado
  estilo Vegeta, com 11 espetos (cones `Cabelo.Espeto*`) que saem de uma massa
  no topo (`Cabelo.Massa`). O casco agora é uma malha em grade (ângulo x
  altura) que começa exatamente na linha do cabelo. Assim a borda sai lisa e
  as duas entradas fundas desenham o "M", com o bico no meio da testa. A
  versão anterior (metaball cortado + decimate) deixava a borda serrilhada.
- Olhos maiores, no tamanho dos do Rodinha; a pálpebra foi removida.
- Barba menos cheia: bigode fino, laterais estreitas e um cavanhaque pequeno
  só no queixo. A grade da barba passou de 64 para 140 para a borda não ficar
  em degraus.
- Sobrancelhas um pouco mais grossas e mais altas.
- Saíram o cordão, o crachá e o broche da camisa (pedido do usuário).
- `cry-andre.mp3` sem o primeiro segundo (2,85 s).
- `andre.glb` reexportado com as 7 animações (≈1 MB).

### Validação e pendências
- `npm test` e `npm run test:e2e` passaram.
- Ver o cabelo novo no Quest e a altura do André, porque os espetos aumentam
  a caixa do modelo e podem encolher o corpo para manter `height` 1.3.

## 2026-12-09 — André: chave inglesa e tatuagem nova

### Mudanças e decisões
- A chave de fenda virou uma chave inglesa gigante, refeita a partir de uma
  foto de referência do usuário (a primeira versão, montada com caixas, não
  ficou parecida). Agora o corpo é um único perfil 2D (cabeça curva com a
  mandíbula fixa e cabo afinando até a ponta redonda com furo), extrudado e
  chanfrado com uma curva do Blender (`slab()` em `andre.py`). Por cima vêm a
  mandíbula móvel polida, a rosca serrilhada numa janela escura e um sulco
  escuro dos dois lados do cabo. O aço é escuro, como na foto. O nó `Chave`
  continua com origem na ponta (a boca da chave), então os efeitos (`tool`
  em `teacher-models.js`), as animações e a queda no Desmaio funcionam sem
  mudanças no jogo.
- Cuidado: o `bevel_depth` da curva engorda a peça para fora. Detalhes que
  precisam aparecer na face (rosca, janela, sulco) devem passar da espessura
  mais o chanfro.
- Tatuagem: as duas manchas foram trocadas por um raio desenhado direto na
  pele do antebraço esquerdo (grade projetada no cilindro do braço e
  recortada pelo contorno). O raio combina com o tipo elétrico.
- `andre.glb` reexportado (≈1,4 MB).

### Validação e pendências
- `npm test` (90) e `npm run test:e2e` passaram.
- Ver no Quest a chave na mão e caindo no Desmaio.

## 2026-12-09 — André: só bigode

### Mudanças e decisões
- Segundo o próprio André, ele não tem cavanhaque cheio, só bigode, e o
  bigode não se liga ao queixo. A barba em grade (bigode + laterais +
  cavanhaque) foi trocada por um bigode desenhado como um traço liso e
  afunilado (`tube`, objeto `Barba`), com as pontas caindo nos cantos da boca.
  Embaixo do lábio fica só um tufinho pequeno e separado (`Barba.Tufo`).
- Bônus: o traço por curva não tem a borda serrilhada da grade, e o
  `andre.glb` caiu para ≈1 MB.

### Validação e pendências
- `npm test` (90) e `npm run test:e2e` passaram.

## 2026-12-09 — Nicola (metal), o 5º professor

### Mudanças
- **Modelo** (`blender/scripts/nicola.py`): chibi de 1,70 m (`height` 1,3),
  um pouco cheinho (barriga sob o moletom), barba cheia (grade projetada no
  rosto com a borda alisada e espessura variável: mais volume no queixo),
  sorriso aberto com dentes, cabelo curto e liso, moletom azul-marinho com "K"
  no peito, capuz, forro e cordões amarelos (como na foto), bolso canguru com a
  mão direita dentro, calça escura. Notebook fechado pendurado na mão esquerda
  (base, teclado, tampa com tela azul e adesivos). `nicola.glb` 666 KB,
  ~31 mil triângulos.
- **Rig e animações** (`nicola_rig.py`): ossos `HandR` (paçoca), `Notebook` e
  `Lid` (a tampa abre). 7 animações: Parado (respira devagar, 2,7 s),
  Imitacao, Pacoca, Notebookada, TelaAzul, Dano, Desmaio.
- **Golpes** (`config/teachers.js`): Imitacao 30/100/15 (o "Senhores e
  Senhoritas" do Murilo: mesmo efeito `SHOUT_FX` e mesmo áudio), Pacoca
  40/90/10, Notebookada 50/80/8, Tela Azul 60/65/5. Atributos 110/50/70/35
  (tanque calmo: defesa alta, o mais lento).
- **Tipo Metal:** vence Grama e Elétrico; perde para Fogo e Água.
- **Efeitos** (`attack-vfx`): Pacoca usa o tipo `model` com
  `nicola_pacoca.glb`; Notebookada é um `projectile` metálico saindo do
  notebook; novo tipo `screen` (Tela Azul: painel azul com ":(" e "TELA AZUL"
  na frente do alvo, virado para a câmera).
- **Desmaio com moai:** novo tipo de `FAINT_FX`, `drop`: o `nicola_moai.glb`
  despenca de 3,5 m em 400 ms e cai em cima dele no quadro 25 do "Desmaio"
  (quando a animação o achata a 22% da altura); fica lá até ele voltar para a
  bola e some com poeira. Os moldes dos efeitos agora também carregam os
  modelos de `FAINT_FX`.
- **Sons:** `cry-nicola`, `pacoca`, `notebookada`, `tela-azul` gerados (CC0);
  `imitacao` aponta para `senhores-e-senhoritas.mp3`.
- Testes: tipos com Metal, Imitação = mesmo efeito/áudio do Murilo, tempo do
  moai; e2e com animações, ossos dos efeitos, tela azul, paçoca voando e moai
  pousando e saindo no reset.

### Decisões e motivos
- **Os dois golpes que faltavam** (o pedido deixou em aberto): Notebookada e
  Tela Azul, porque o notebook é a arma principal dele.
- **Notebook fechado na mão, não aberto na frente:** aberto, a tampa cobria o
  "K" e o peito; ele só abre o notebook (virado para o adversário) na Tela Azul.
- **Moai como efeito do jogo, não peça do modelo:** uma estátua de 1,5 m
  escondida no `.glb` aumentaria a caixa usada para medir a altura do
  professor; como efeito, ela cai na posição real dele e some quando ele volta
  para a bola.
- **Fogo × Elétrico continua neutro:** fechar o pentágono perfeito (cada tipo
  vence 2 e perde 2) exigiria Elétrico > Fogo, mudando André × Rodinha, que
  ninguém pediu. Hoje Elétrico vence 1 e perde 2.
- **Anchor de mão por osso (`HandR`), não pela malha `Mao.R`:** o nó da malha
  tem a origem na origem do armature, não na mão. Possível problema no
  `flick: "MaoL"` do André (não verificado).

### Pendências
- Validar no Quest: barba e notebook de longe, leitura da tela azul (no Chrome
  headless os textos aparecem com placa), queda do moai, sons novos.
- Possível som de pedra ao o moai cair (hoje só o desmaio genérico).

## 2026-12-10 — Arena com a cara do Inteli (quadra de areia, cerca, arquibancada, fachada)

### Mudanças
- `blender/scripts/arena.py`: modela o cenário em coordenadas do jogo (G()
  converte para o Blender) e exporta 3 `.glb` em `site/assets/models/arena/`,
  na origem da cena, com as peças de cada material juntas num objeto só:
  - `cerca.glb` (50 KB): base de blocos de 45 cm + tela amarela de metal
    expandido (textura com alpha recortado, glTF MASK) com postes e
    travessas, na linha das antigas muretas (lado de dentro em x = ±7, z = ±10).
  - `arquibancada.glb` (lado esquerdo): 7 degraus de madeira de 45 cm, escada
    no meio (meio-degraus) com corrimãos amarelos, "FUTURO" roxo subindo pelos
    espelhos e grade amarela no alto.
  - `predio.glb` (lado direito, frente em x = 15): terraço elevado com base de
    blocos, grade amarela e escada de entrada; térreo com café branco e toldo
    preto, vitrines em grade, tijolos e colunas brancas; faixa roxa "inteli";
    janelas em grade no andar de cima, pilares e mãos-francesas verdes, beiral
    e telhado verde; placa "inteli" e duas árvores na frente.
  - Texturas geradas com numpy no Blender (`blender/texturas/`, fora do git);
    a areia vai para o jogo como `areia.jpg` (48 KB, `ffmpeg -q:v 4`).
- `arena-field`: grama + areia texturizada em todo o lado de dentro da cerca,
  linhas e boxes dos treinadores só com o contorno; saiu o símbolo da
  pokébola do chão (e a faixa verde clara e o campo de terra).
- `arena-walls`: o modelo da cerca + caixas invisíveis (física e
  `player-obstacle`) com 1,55 m de altura (era 0,8 m).
- `arena-bleachers`: só o lado esquerdo, modelo + caixas físicas invisíveis
  com a forma dos degraus e da grade. A arquibancada azul da direita saiu.
- Novo `arena-building` (modelo + caixa física) e `alpha-coverage` (liga
  `alphaToCoverage` nos materiais recortados, para a tela não serrilhar no VR).
- `FLOOR_LAYER` 0,002 → 0,005 m: com a areia por cima da grama, de longe as
  camadas "brigavam" (z-fighting).

### Decisões e motivos
- **Cerca no estilo das grades do Inteli** (tela amarela sobre blocos, como na
  foto da fachada), na mesma linha das muretas: `ARENA_BOUNDS` e a física não
  mudam de lugar.
- **Modelos visuais + caixas invisíveis:** a física continua simples (caixas
  do cannon.js) e a colisão do jogador segue lendo `.player-obstacle`.
- **Prédio na lateral direita, não no fundo:** os dois jogadores (J1 e J2) o
  veem de lado, e o placar "ARENA POKEMON" do fundo continua livre.
- **Uma peça por material:** ~24 chamadas de desenho para o cenário todo,
  ~6 mil triângulos.

### Pendências
- Validar no Quest: tela da cerca de longe (serrilhado), leitura do "FUTURO"
  e do "inteli", desempenho, conforto com a cerca mais alta.
- Placar "ARENA POKEMON" e torres de luz continuam os antigos.

## 2026-12-10 — Ajustes do Nicola e da fachada, logo do Inteli, cerca mais baixa

### Mudanças
- **Nicola:** moletom mais claro (`#30508E`; punho e bolso acompanham) e
  estampa "KMN" amarela no peito no lugar do "K" branco (traços em segmentos,
  projetados no tronco como antes). `nicola.glb` reexportado (~790 KB).
- **Fachada (`predio.glb`):** o que era janela em grade no alto da escada
  virou **porta dupla de vidro** (batente branco, perfis escuros, puxadores).
  Do café até a ponta: **tijolo embaixo** (até 3,2 m), viga branca e
  **janelões em grade em cima**, como na foto. A faixa roxa agora termina na
  faixa verde (antes passava na frente das janelas de cima).
- **Logo do Inteli** ("inteli" com os pingos e o leque de bolinhas coral) na
  faixa roxa (branco, acima da grade do terraço) e na placa ao pé da escada
  (azul-marinho). As 24 bolinhas do leque (posição, tamanho e inclinação)
  foram medidas no PNG do logo; o texto usa "ıntelı" (i sem pingo) e os
  pingos viram bolinhas sobre as hastes.
- **Cerca mais baixa:** base de blocos 0,45 → 0,25 m e altura total
  1,55 → 1,0 m (`WALL.height` e `cerca.glb`).
- Materiais com textura (tijolo, tela) ganharam cor no modo sólido do
  Blender: lá a parede de tijolo aparecia branca, e no jogo já era tijolo.
- **e2e estável:** o headless às vezes dispara o rAF mesmo assim; o tempo
  real somava ao dos quadros simulados e efeitos pulavam etapas (falhas
  aleatórias em `vfxDogRunning`, `vfxPacocaFlying`, `rodinhaPoofQueued`,
  `vfxReprovarMark`). O `check.js` desliga o loop real
  (`renderer.setAnimationLoop(null)`) logo depois do `loaded`, e o teste do
  raio do mouse no HUD chama `refreshObjects()` (o raycaster só atualiza a
  lista no `tock`, que o quadro simulado não chama). 5 rodadas seguidas iguais.

### Decisões e motivos
- **Cerca de 1 m:** pedido do usuário; continua acima da cintura e a regra de
  bola fora (`ARENA_BOUNDS`) não muda.
- **Porta centrada na escada:** na foto ela fica um pouco à esquerda, mas
  centrada combina com a escada e os corrimãos já modelados.
- **Logo medido, não desenhado à mão:** as bolinhas do leque são o que mais
  identifica o logo; medir no PNG deixou o desenho fiel sem esforço.

### Pendências
- Validar no Quest 3 o logo de longe e a cerca de 1 m (conforto e se a bola
  passa por cima com frequência).

## 2026-12-10 — Pentágono de vantagens no suporte, Tela Azul e um .blend por peça

### Mudanças
- **Pentágono de vantagens** (`type-chart`, novo): canvas 1024 px numa face
  do suporte das pokébolas (a virada para o treinador, -z local), montado
  pelo `ball-rack`. Um círculo por tipo (cor, nome, professores) na ordem de
  `TYPE_CHART_ORDER` (config/teachers.js) e uma seta por vantagem lida de
  `TYPE_BEATS`, com a legenda do multiplicador. Testes: a ordem tem todos os
  tipos e cada um vence o seguinte; e2e confere 9 setas e a textura.
- **Tela Azul do Nicola:** o notebook era preso pela borda da frente (a pega
  do repouso), então ao mostrá-lo ele ficava atrás da mão. `hold_notebook`
  agora desloca o osso `Notebook` para apoiar o meio do fundo na palma
  (`PALM_UP`). `nicola.glb` reexportado.
- **Um .blend por peça:** o `arena.py` salva `arena.blend` (cerca),
  `arquibancada.blend` e `predio.blend` (`bpy.data.libraries.write`, uma cena
  só com a coleção, texturas com caminho relativo) e depois tira a arena da
  sessão aberta. O `nicola.blend` tinha levado a arena junto, por ter sido
  salvo na mesma sessão; foi salvo de novo só com o Nicola.

### Decisões e motivos
- **Canvas em vez de entidades:** um plano e uma textura por suporte (1
  chamada de desenho) e texto com acento/tamanho livre; as setas vêm de
  `TYPE_BEATS`, então o desenho acompanha mudanças na regra.
- **Ordem fixa em config:** `Fogo > Metal > Grama > Eletrico > Agua > Fogo`
  fecha o ciclo por fora; as outras vantagens viram a estrela de dentro
  (Fogo × Elétrico, neutro, fica sem seta).

### Pendências
- Ver no Quest se o pentágono é legível de onde o treinador fica.

## 2026-12-10 — Elétrico vence Fogo (pentágono completo)

### Mudanças
- `TYPE_BEATS.eletrico`: `["agua"]` → `["agua", "fogo"]`. Cada tipo vence
  dois e perde de dois; o pentágono do suporte ganhou a 10ª seta (a estrela
  fecha). Testes de tipo atualizados (Elétrico × Fogo = 1,5; Fogo × Elétrico
  = 0,67); o balanceamento passa sem mexer em atributos (André vence Rodinha).

### Decisões e motivos
- **Desfaz a decisão de 09/12** (Fogo × Elétrico neutro, para não mudar
  André × Rodinha): pedido do usuário ao ver o pentágono incompleto.

## 2026-12-10 — HUD mais à frente, tutorial antes da partida, golpe de cobertura

Feedback de um jogador: o HUD ficava atrás demais (virar muito a cabeça), faltou
um tutorial antes da partida, e "bastava usar sempre o golpe mais forte".

### Mudanças
- **HUD** (`config/hud.js`): ângulo 44° → 20°, distância 0,75 → 0,65 m, escala
  0,8 → 0,7, abaixo dos olhos 0,36 → 0,33 m. O painel começa ~7° à esquerda do
  centro e o HUD inteiro (cartões, registro) cabe em ~55°; antes o registro ia
  até ~85°. No PC o registro agora aparece na tela (pendência de 04/12).
- **HUD: "Sua vez: escolha uma acao"** no status quando o turno espera a escolha
  do jogador e não há outra mensagem (`renderStatus`, atualiza no
  `TURN_CHANGED`).
- **Golpe de cobertura** (`config/teachers.js`): campo `type` opcional no golpe.
  O golpe de 30 de poder de cada professor virou do tipo que vence os dois
  tipos que vencem ele: Bigodada Grama, Sayonaralho Agua, Senhores e
  Senhoritas Metal, Peteleco Fogo, Imitacao Eletrico. `domain/turn.js →
  attackerWith`: a vantagem de tipo usa o tipo do golpe (dano, `multiplier`,
  registro "(super)/(fraco)", sons). O convidado aplica o que o anfitrião manda,
  sem mudança no protocolo.
- **Botão de ataque:** faixa na borda esquerda com a cor do tipo do golpe e a
  linha de detalhe verde (super efetivo) ou vermelha (pouco efetivo) contra o
  adversário em campo (`HUD_TYPE_STRIPE`, `HUD_EFFECT_COLORS`).
- **Tutorial** (`TUTORIAL_PAGES` em `config/menu.js`, tela `tutorial` do
  `main-menu`, navegação em `domain/menu.js → tutorialStep`): 4 páginas
  (objetivo, pegar a pokébola, tipos com o pentágono `type-chart`, menu de
  batalha), botões Voltar / Pular / Proximo ("Comecar" na última). J1 x COMP →
  tutorial → time; J1 x J2 → tutorial → salas. `chooseMenuOption` devolve
  `after` (o que vem depois do tutorial) no lugar de `start`.
- Testes: `tutorialStep`, menu passando pelo tutorial, "cada professor tem 1
  golpe que vence os dois tipos que vencem ele", "cobertura (30) bate mais que
  o mais forte (60) contra quem vence o professor". e2e: `tutorialFirst`,
  `tutorialBackToHome`, `tutorialPages`, `tutorialBeforeCpu`,
  `attackTypeStripes`, `attackDetailColors`, `yourTurnStatus`.

### Decisões e motivos
- **Desfaz o 44° de 04/12** (que tirava o HUD da frente da luta): o modo compacto
  durante a resolução já cuida disso; 20° deixa o meio do campo livre. Mantive
  o layout pedido pelo usuário (cartões lado a lado, registro à esquerda): só o
  conjunto chegou mais para a frente. Mais perto e menor = mesmo tamanho
  aparente (texto validado no Quest) e pinça mais fácil de alcançar.
- **Tipo por golpe (escolha do usuário** entre efeitos secundários, energia e
  cobertura): no pentágono, para cada tipo existe exatamente um tipo que vence
  os dois que o vencem, então UM golpe cobre as duas fraquezas. Ficou no golpe
  mais fraco (30), o que ninguém usava: contra um counter ele dá 30 × 1,5 = 45,
  contra 60 × 0,67 × 65% ≈ 26 do mais forte. O dano estimado no botão já mostra
  a diferença.
- **Tutorial em toda partida, com Pular** (decisão do usuário): na apresentação
  várias pessoas usam o mesmo headset. Antes das salas no J1 x J2, para não
  misturar com a rede.

### Pendências
- Validar no Quest 3: conforto do HUD a 20°/0,65 m (se tampa o PokeProf perto),
  alcance da pinça, leitura do tutorial (texto e pentágono) e das cores dos
  botões de ataque.
- Entre os 3 golpes do próprio tipo (40/50/60), ainda vale quase sempre o mais
  forte. A CPU sorteia golpes sem olhar o tipo.
- Os tipos dos golpes de cobertura foram escolhidos pela regra, não pelo tema
  (ex.: Imitacao Eletrico); trocar de golpe é só mudar o `type` no config.

### Ajuste no mesmo dia — símbolo do tipo e legenda maior nos ataques
- Feedback do usuário: a cor da faixa e do texto não deixava claro o esquema.
  A faixa saiu; cada botão de ataque mostra o **símbolo do tipo** do golpe
  (Fogo chama, Grama folha, Agua gota, Eletrico raio, Metal engrenagem),
  desenhado em canvas (`utils/type-icon.js`: `drawTypeSymbol`, `typeIconSrc`)
  porque a fonte do A-Frame não tem esses glifos. O pentágono (`type-chart`)
  ganhou os mesmos símbolos, para o jogador aprendê-los no tutorial e no
  suporte.
- Efetividade **por extenso**: "~37 dano SUPER" / "FRACO" (`domain/hud.js →
  effectLabel`), além da cor. Detalhe em duas linhas com letra ~40% maior
  ("~37 dano SUPER" / "100% | PP 15/15", `HUD_ATTACK_BUTTON`); linhas da página
  de ataque mais altas (0,105 m), o painel dessa página cresce ~9 cm.
- Texto do tutorial (tipos e menu de batalha) fala do símbolo e de SUPER/FRACO.
- e2e: `attackTypeStripes` → `attackTypeIcons`; teste de domínio confere as duas
  linhas e que cada uma cabe no botão para todos os golpes.
- HUD um pouco mais para o lado: 20° → 26° (pedido do usuário; o painel
  começa ~13° à esquerda do centro e o registro vai até ~60°).

## 2026-12-10 — Escala única de texto nos painéis; pentágono ao lado do menu

### Mudanças
- **Escala de texto** (`config/text.js → TEXT_SIZES`): display 2,4°, title
  1,1°, body 0,85°, small 0,65° — largura aparente de um caractere.
  `domain/text.js → wrapCount(width, sizeDeg, distance)` converte em
  `wrap-count`; cada painel usa a sua distância de visão (`HUD_VIEW_DISTANCE` =
  distância do olho ao HUD ÷ `HUD_SCALE`, ≈ 1,04; menu 1,4 m). Todos os textos
  do HUD, do cartão em campo e do menu passaram a usá-la (antes iam de 0,41° a
  2,5°, cada um com seu `wrap-count`).
- **HUD maior para caber as letras:** botões 0,2 → 0,26 m (painel, cartões e
  registro 0,439 → 0,563 m), botão 0,075 → 0,085 m, golpes 0,12 m (o "Voltar"
  da página de ataque ficou com a altura normal: linhas de alturas diferentes,
  `rowSlot`). Cartão em campo: foto 0,15 m, linhas em `LAYOUTS.horizontal.rows`.
  Compacto 0,7 → 0,8 (letra pequena demais a 70%). Ângulo 26° → 28° para a
  borda de dentro continuar ~11° à esquerda do centro.
- **Pentágono num painel ao lado do menu** (`MENU_LAYOUT.chartPanel`, 0,8 m,
  virado para a cabeça): na página de tipos do tutorial (antes 0,4 m dentro do
  painel) e na seleção do time.
- Status "Aguarde o adversario lancar um PokeProf" → "Aguarde o adversario
  lancar" (cabe numa linha). Botões "+"/"-" do som em "display" (o ajuste de
  escala ×3 saiu).
- Testes: `wrapCount`; detalhe dos ataques e linhas do registro cabem numa linha
  para todos os golpes de todos os professores. e2e: `teamChartShown`; a página
  de tipos do tutorial é detectada pelo painel lateral.

### Decisões e motivos
- **Tamanho em graus, não em metros** (pedido do usuário: padronizar e aumentar):
  o HUD (0,73 m, escala 0,7) e o menu (1,4 m) ficam com a mesma letra para o
  mesmo papel, e mudar distância/escala de um painel não exige recalcular cada
  texto.
- **Mínimo 0,65°:** os textos de 0,41°–0,54° (detalhe do power-up, registro,
  detalhe do ataque) eram os mais apertados; subir o resto junto mantém a
  hierarquia.
- **Prévia sobre a pokébola (cartão vertical) e textos dos efeitos** ficaram de
  fora: são vistos a distâncias variáveis.

### Pendências
- Validar no Quest 3: leitura e conforto do HUD maior (vai até ~70° para a
  esquerda com o registro), pentágono ao lado do menu, seleção do time.
- Nomes longos de golpe ("Senhores e Senhoritas") ainda encolhem abaixo de
  "body" para caber numa linha.

## 2026-12-10 — Nicola com mais testa

- `blender/scripts/nicola.py → cut_z`: a linha do cabelo sobe até 8,5 cm na
  frente (`0.085 * exp(-(th / 0.95)²)`), diminuindo para os lados; costeletas
  (que encontram a barba) e nuca iguais. Pedido do usuário: o Nicola tem mais
  testa (1ª tentativa com 5 cm ficou pouco). `nicola.glb` reexportado (~788 KB).

## 2026-12-15 — Falas gravadas do Murilo (Senhores e Senhoritas, Risada)

### Mudanças
- Substituídos os áudios procedurais `site/assets/sounds/senhores-e-senhoritas.mp3`
  (2,51 s) e `site/assets/sounds/risada-ensurdecedora.mp3` (2,61 s) pelas
  gravações do Murilo (`Senhores.m4a.mp4` e `Risada.m4a.mp4`, removidas da
  raiz após conversão em MP3 mono, 44,1 kHz, 64 kbps, `loudnorm` -16 LUFS).
- Como o golpe `imitacao` do Nicola já aponta para `senhores-e-senhoritas.mp3`,
  ele também passa a usar a gravação real.
- Volume dos três registros (`senhores-e-senhoritas`, `risada-ensurdecedora`,
  `imitacao`) ajustado de `0.9` para `0.95` em `site/src/config/sounds.js`, no
  mesmo patamar das gravações do André. Créditos atualizados em
  `site/assets/sounds/CREDITOS.md`.

### Decisões e motivos
- Mantido o mesmo pipeline FFmpeg (`-ac 1 -ar 44100 -b:a 64k` + `loudnorm`)
  usado nas gravações do André para manter volume e peso consistentes no áudio
  posicional 3D.
- Os dois arquivos originais já começam imediatamente com fala, sem silêncio
  inicial, então não houve corte no início.

### Pendências
- Validar no Quest 3 o volume e a sincronia das falas do Murilo (e da Imitação
  do Nicola) com as animações dos golpes.

## 2026-12-15 — Plateia diversificada e reativa na arquibancada

### Mudanças
- **Modelagem no Blender (`blender/scripts/crowd.py` → `blender/plateia.blend` e
  `site/assets/models/arena/plateia.glb`, ~1 MB):** 8 arquétipos estilizados no
  padrão dos professores — 3 homens (`HomemA` cabelo curto, `HomemB` boné e
  barba, `HomemC` crespo e óculos), 3 mulheres (`MulherA` cabelo longo,
  `MulherB` rabo de cavalo e saia, `MulherC` cacheado bob e vestido) e 2
  crianças (`CriancaA` boné para trás e shorts, `CriancaB` maria-chiquinha e
  saia). Cada um tem 4 partes articuladas com pivô nas juntas (`Corpo`,
  `Cabeca`, `BracoL`, `BracoR`), cores fixas em vertex color (`CR_Base`) e
  camiseta/vestido no material `CR_Roupa` (trocado por 10 cores em tempo de
  execução).
- **Configuração e domínio (`site/src/config/crowd.js`, `site/src/domain/crowd.js`):**
  `buildCrowdSeats` distribui 34 espectadores nos 7 degraus e nas duas alas da
  arquibancada (fora da escada central, crianças nos degraus mais baixos,
  virados para o centro da quadra). Máquina de estado com prioridade
  `VICTORY > GASP > CHEER > IDLE` e `spectatorPose` para cada modo.
- **Componente A-Frame (`site/src/components/scene/arena-crowd.js`,
  registrado em `main.js` e `index.html`):** movimentação própria contínua em
  `idle` (balanço, cabeça acompanhando o jogo, braços soltos) e reações a
  ataques super efetivos (`cheer`: pulos e braços no alto), derrota/desmaio de
  PokeProf (`gasp`: susto, mãos perto da cabeça e balançar de cabeça) e vitória
  da partida (`victory`: festa contínua até o reset/menu).
- **Testes:** 3 novos testes em `tests/domain.test.js` (104/104) e verificações
  e2e em `tests/e2e/check.js` (`crowdCount: 34`, `crowdCategories`,
  `crowdCheerMode`, `crowdGaspMode`, `crowdVictoryMode`, `crowdResetMode`).

### Decisões e motivos
- **4 partes rígidas articuladas por pessoa em vez de armature com skinning:**
  permite animar 34 espectadores independentes no Quest 3 com custo mínimo de
  CPU, mantendo as poses expressivas (pulos, cabeça e braços).
- **Cabelos esculpidos por casco sobre o crânio (`hair_shell`):** primeira
  versão com elipsoides simples ficou com cabelos fora do padrão; refeito com
  a mesma técnica de contorno de crânio de `nicola.py` após feedback do usuário.
- **Vertex color + pool compartilhado de 10 materiais `CR_Roupa`:** garante
  diversidade visual (tons de pele, cabelo, calças, roupas) sem multiplicar
  materiais por clone.

### Pendências
- Validar no Quest 3 o desempenho (FPS) com os 34 espectadores na arquibancada,
  o enquadramento visual de longe e as reações durante uma partida real.

## 2026-12-16 — Avatar do treinador adversário (CPU e J1 x J2) e HUD pré-partida maior

### Mudanças
- **Avatar do treinador (`blender/scripts/trainer.py` → `blender/treinador.blend`
  e `site/assets/models/arena/treinador.glb`, 135 KB, 5.214 tris):** modelo
  estilizado no padrão da plateia e dos professores, com boné com emblema,
  jaqueta aberta com camiseta branca, luvas, mochila e 4 partes articuladas
  (`Treinador_Corpo`, `Treinador_Cabeca`, `Treinador_BracoL`,
  `Treinador_BracoR`). O material `TR_Cor` recebe automaticamente a cor do
  adversário (`#e3350d` para J2, `#2f80ed` para J1).
- **Configuração, domínio e protocolo (`config/opponent.js`, `domain/opponent.js`,
  `config/network.js`, `domain/protocol.js`):**
  - `J1 x COMP`: ações padrão (`idle`, `throw` ao arremessar/soltar pokébola,
    `command` ao escolher golpe/power-up, `cheer` em super efetivo, `defeat` no
    desmaio do PokeProf, `victory`/`defeat-final` no fim de jogo).
  - `J1 x J2`: nova mensagem `MESSAGE_TYPES.POSE` (`buildPoseMessage`) enviada
    a cada 100 ms (~10 Hz) com posição da cabeça, `yaw`/`pitch` e, quando em VR,
    posição das mãos (`leftHand`/`rightHand`). O receptor interpola suavemente
    posição, rotação do corpo/cabeça e converte as mãos VR para ângulos dos
    braços (`handTargetToArmAngles`); se o outro jogador estiver no PC (sem
    mãos VR), os braços usam as animações padrão de ação.
- **Componente (`site/src/components/scene/opponent-avatar.js`, registrado em
  `main.js` e `index.html`):** aparece na posição do adversário durante a
  partida e se oculta no menu.
- **HUDs pré-partida maiores (`config/menu.js → MENU_LAYOUT.scale: 1.38`,
  `components/game/main-menu.js`):** todas as telas pré-partida (início,
  tutorial, seleção de time, salas J1 x J2, créditos, som e o pentágono lateral)
  foram ampliadas em +38% (~1,9× mais área na tela), com o ângulo do painel
  lateral recalculado para a nova largura.
- **Testes:** 3 novos testes em `tests/domain.test.js` (107/107) e verificações
  e2e em `tests/e2e/check.js` (`menuScale: 1.38`, `opponentLoaded`,
  `opponentVisibleInMatch`, `opponentThrowMode`, `opponentCommandMode`,
  `opponentVictoryMode`).

### Decisões e motivos
- **Sincronização de pose a 10 Hz por PeerJS + interpolação no cliente:**
  evita sobrecarregar a rede P2P mantendo o movimento do adversário fluido no
  J1 x J2, tanto para jogadores em VR (cabeça + mãos) quanto no PC (cabeça +
  gestos padrão dos braços).
- **Escala uniforme `MENU_LAYOUT.scale = 1.38` no `main-menu`:** amplia todas
  as telas pré-partida e o texto de forma proporcional sem quebrar espaçamentos
  internos nem a detecção de pinça (`worldToLocal` já considera a escala).

### Pendências
- Validar no Quest 3: tamanho/conforto dos HUDs pré-partida ampliados (incluindo
  alcance da pinça), animações do treinador CPU e rastreamento de cabeça/mãos em
  uma partida J1 x J2 real.

### Ajuste no mesmo dia — sincronia do arremesso da CPU
- `cpu-player.js → throwProf` agora emite `EVENTS.BALL_THROWN` no instante em
  que lança a pokébola (antes só disparava `POKEMON_RELEASED` quando a bola já
  tinha caído no chão, gerando ~1 s de atraso na animação do treinador).
- `opponent-avatar.js` passou a reagir ao `BALL_THROWN` (e `MESSAGE_TYPES.THROW`
  no J1 x J2), e a pose `THROW` em `domain/opponent.js` foi ajustada para
  lançar o braço imediatamente (0,75 s), sem preparo lento depois da bola sair.

### Ajuste no mesmo dia — animação de caminhada nas pernas do treinador
- `blender/scripts/trainer.py`: pernas separadas do corpo como peças
  articuladas com pivô nos quadris (`Treinador_PernaL` e `Treinador_PernaR`),
  reexportado em `treinador.glb` (137 KB).
- `domain/opponent.js → walkCyclePose` e `opponent-avatar.js`: calcula o
  deslocamento horizontal do adversário em J1 x J2 e anima o balanço alternado
  das pernas, leve subida do corpo a cada passo e balanço natural dos braços
  (quando não está usando mãos VR nem ação ativa). Corrigido também o listener
  `POKEPROF_FAINTED` para ler `event.target?.dataset?.player`.

### Validação prática no Quest 3 e na rede (16/12)
- Usuário testou e validou localmente e na rede: HUD com escala nova de texto
  (28°), menus pré-partida ampliados (`scale: 1.38`), seleção do time e
  pentágono lateral, botões de ataque com símbolos/SUPER/FRACO, avatar do
  adversário (J1 x COMP e J1 x J2), André (golpes, `Peteleco` e sons), Nicola
  (barba, Tela Azul, moai no desmaio e sons), arena nova + desempenho com a
  plateia de 34 pessoas e suas reações, áudio espacial e falas gravadas do
  Murilo (e Imitação do Nicola). Itens movidos para **Concluídas** em
  `docs/A_FAZER.md`.

### Ajuste no mesmo dia — botão "Desistir" no HUD
- `systems/game-flow.js`: `HUD_ACTIONS.GIVE_UP` agora chama `openMenu()`,
  voltando para a tela inicial em qualquer partida (no J1 x J2 o sistema
  `network` já encerra a sala ao voltar ao menu). e2e: `giveUpReturnsToMenu`.

### Ajuste no mesmo dia — altura dos olhos do avatar do adversário
- `config/opponent.js` e `opponent-avatar.js`: o modelo `treinador.glb` tinha
  os olhos em ~1,42 m enquanto a câmera do jogador fica em 1,60 m, deixando a
  visão olhando de cima para o boné. Agora o avatar é escalado automaticamente
  para alinhar os olhos à altura da câmera (`defaultEyeHeight = 1.6` no J1 x
  COMP e `remotePose.head.y` em tempo real no J1 x J2).

## 2026-12-16 — Michele (Fada), 6ª e última professora, e hexágono de vantagens

### Mudanças
- **Foto e modelo 3D (`site/assets/img/Michele.jpg`, `blender/scripts/michele.py`,
  `blender/scripts/michele_rig.py`, `blender/michele.blend`):**
  - Chibi não muito alta (`height: 1.25`, mesma estatura da Fabi), cabelo loiro
    assimétrico jogado sobre o ombro esquerdo (deixando a orelha direita à
    mostra, como nas fotos de referência), conjunto esportivo vinho com 3 listras
    brancas, saia de renda assimétrica, crachá do Inteli e tênis marrom.
  - **Gatinho pet** (`Gato.*`) ao lado direito (como o cachorrinho da Fabi), com
    coleira rosa fada e sininho dourado, animado em `Parado`, `Gataiada`, `Dano`
    e `Desmaio`.
  - 7 animações em `site/assets/models/professores/michele.glb` (811 KB):
    `Parado`, `Gataiada`, `CorrecaoDeFaltas`, `Demissao`, `AmorDeMae`, `Dano`,
    `Desmaio`.
  - 3 modelos de efeito exportados em `site/assets/models/professores/`:
    `michele_gato.glb` (143 KB), `michele_demissao.glb` (12 KB) e
    `michele_coracao.glb` (27 KB).
- **Tipo Fada e hexágono de vantagens (`config/teachers.js`, `utils/type-icon.js`,
  `components/scene/type-chart.js`):**
  - Novo tipo `fada` (`#ff8fd8`, símbolo estrela mágica de 4 pontas).
  - Rebalanceamento para hexágono simétrico em `TYPE_CHART_ORDER`:
    `Fogo > Fada > Grama > Eletrico > Agua > Metal > Fogo`, onde cada tipo vence
    os 2 seguintes, perde dos 2 anteriores e é neutro contra o oposto (12 setas
    no quadro `type-chart`, círculos ajustados para `R=328, r=104`).
  - Golpes de cobertura (30 de poder) atualizados para o tipo oposto de cada
    professor no hexágono (cobrindo ambas as fraquezas): Rodinha `Bigodada`
    (Elétrico), Michele `Correcao de Faltas` (Água), Fabi `Sayonaralho` (Metal),
    André `Peteleco` (Fogo), Murilo `Senhores e Senhoritas` (Fada), Nicola
    `Imitacao` (Grama).
- **Michele no jogo (`config/teachers.js`, `config/teacher-models.js`,
  `config/vfx.js`, `config/sounds.js`, `domain/sound.js`):**
  - Atributos: HP 105, ATQ 55, DEF 50, VEL 55.
  - Golpes e efeitos: `Gataiada` (40/90/10, gatinho correndo aos pulinhos),
    `Correcao de Faltas` (30/100/15, tipo Água, tela `"P -> F / FALTA CORRIGIDA"`),
    `Demissao` (50/80/8, papel de demissão voando girando) e `Amor de Mae`
    (60/65/5, coração gigante brilhante voando).
  - 5 sons gerados em `site/assets/sounds/`: `cry-michele.mp3`, `gataiada.mp3`,
    `correcao-de-faltas.mp3`, `demissao.mp3`, `amor-de-mae.mp3`.
- **Testes:** `npm test` (110/110, incluindo todos os 12 duelos do hexágono nos
  dois sentidos, cobertura e Michele) e `npm run test:e2e` (0 erros; 6 cartões
  na seleção de time, 12 setas no hexágono, 9 templates VFX, clipes/âncoras e os
  4 efeitos da Michele validados).

### Decisões e motivos
- **Ordem `Fogo > Fada > Grama > Eletrico > Agua > Metal > Fogo`:** é a ordem
  cíclica de 6 tipos onde `i` vence `i+1` e `i+2` que preserva integralmente
  `Fogo > Grama > Agua > Fogo`, `Eletrico > Agua`, `Grama > Eletrico`,
  `Metal > Fada` e `Fogo > Fada`, mantendo simetria perfeita (2 vitórias, 2
  derrotas, 1 neutro) e garantindo um único golpe de cobertura (o vértice
  oposto) capaz de vencer as duas fraquezas de cada professor.
- **Correção de Faltas como golpe de cobertura (Água, tela `"P -> F"`):**
  deixa o golpe imediatamente legível em VR com humor temático sem depender de
  novos shaders no `attack-vfx.js`.

### Pendências
- Validar no Quest 3: modelo e cabelo lateral da Michele, gatinho correndo na
  Gataiada, papel de demissão e coração gigante voando, legibilidade do hexágono
  de 6 tipos no suporte e no menu, e sons novos.

### Ajuste no mesmo dia — olhos da Michele, gato branco/cinza com olho azul e retratos 3D
- `blender/scripts/michele.py` e `michele_rig.py`: olhos da Michele ajustados
  para esverdeado (`#5C8E63`) com pupila escura (`Pupila.*`); gatinho trocado
  para pelagem branco/cinza (`#DCE0E6` / `#FAFBFD` / `#8E97A3`) com ambos os
  olhos azuis (`#38A4F5`). `michele.glb` e `michele_gato.glb` reexportados.
- **Retratos 3D dos 6 professores (`site/assets/img/`):** substituídas as fotos
  reais (`Fabi.png`, `Murilo.jpg`, `Rodinha.png`, `Andre.jpg`, `Nicola.jpg`,
  `Michele.jpg`) por renders 512×512 do rosto dos bonecos 3D direto dos
  `.blend` (Workbench Studio, ângulo 3/4 de 10°, fundo suave na paleta do tipo).
- **Foto real do Murilo preservada nos créditos:** copiada para
  `site/assets/img/Murilo_creditos.jpg` e ligada via `CREDITS_IMAGE` em
  `config/menu.js` e `main-menu.js`. `npm test` (110/110) e `npm run test:e2e`
  (0 erros) passaram.

### Ajuste no mesmo dia — retrato da Michele mais próximo, coração 3D limpo e voo reto do papel
- `site/assets/img/Michele.jpg`: retrato 3D reenquadrado com base só na cabeça
  (`Cabeca`, sem incluir o cabelo comprido na caixa), ficando no mesmo nível de
  aproximação dos demais professores.
- `blender/scripts/michele.py` (`Coracao.Corpo` → `michele_coracao.glb`, 24 KB):
  coração remodelado em `bmesh` por contorno paramétrico clássico extrudado +
  chanfro com `use_clamp_overlap`, eliminando as deformações dos metaballs.
- `site/src/config/vfx.js`: `demissao` e `amor-de-mae` agora usam `aim: true,
  spin: 0` (voam de frente acompanhando a trajetória, sem girar de forma
  estranha). `npm test` (110/110) e `npm run test:e2e` (0 erros) passaram.
- `correcao-de-faltas` trocado de tela para raio azul tremeluzente (`kind:
  "bolt"`, `#4db8ff`, como o `Raio Verde` da Fabi, casando com o tipo Água de
  cobertura) e animação `CorrecaoDeFaltas` em `michele_rig.py` atualizada para
  canalizar o raio com as duas mãos à frente (`michele.glb` reexportado).
- `site/model-test.html`: adicionada aba **"Todos"** (também via `?prof=todos`)
  que exibe os 6 professores lado a lado na proporção real de altura (`teacherHeight`),
  com nome acima de cada um, queda do Moai no `Desmaio` do Nicola e botões
  sincronizados (`Parado`, `Dano`, `Desmaio`).
- **André lapidado e corrigido na altura (`blender/scripts/andre.py`,
  `config/teacher-models.js`, `site/assets/img/Andre.jpg`):** cones retos do
  cabelo substituídos por tufos esculpidos por curvas NURBS mais curtas e
  orgânicas (`andre.glb` reexportado), `height` ajustado de `1.3` para `1.51`
  (compensando a caixa dos tufos para corpo e cabeça igualarem Rodinha e Nicola
  lado a lado) e retrato 3D `Andre.jpg` atualizado mais próximo.

## 2026-12-17 — volume geral reduzido e "Jogar de novo" com reescolha de professores

### Mudanças
- **Volume geral (`config/sounds.js`, `components/scene/game-audio.js`):**
  adicionado `MASTER_VOLUME = 0.65` multiplicando `channelVolume()` (música e
  efeitos), reduzindo o volume geral em ~35% mesmo para quem já tinha `100%`
  salvo no `localStorage`, mantendo a escala `0–100%` na tela de Som.
- **"Jogar de novo" abre a seleção de professores (`systems/game-flow.js`,
  `systems/battle.js`, `systems/network.js`, `components/game/remote-player.js`):**
  - Novo método `game-flow.rematch()` chamado ao clicar em "Jogar de novo" no
    fim de jogo (e quando J1 recebe `playAgain` ou J2 recebe `reset` no J1 x J2).
  - Reseta a partida (`GAME_RESET`), volta ao menu já na tela de seleção de time
    (`team.start(opponent, role)`) e no J1 x J2 passa `keepRoom: true` em
    `GAME_MODE_CHANGED` para o sistema `network` manter a sala aberta enquanto
    os dois jogadores escolhem novos professores.
- **Testes:** `npm test` (110/110) e `npm run test:e2e` atualizados
  (`guestResetFromHost` e `afterPlayAgain` conferem tela `team` e sala aberta).

### Decisões e motivos
- **`MASTER_VOLUME` no canal em vez de baixar `DEFAULT_AUDIO_SETTINGS`:** quem
  já abriu o jogo no Quest 3 tinha `1.0` persistido no `localStorage` e não
  sentiria a mudança; o ganho geral age imediatamente para todos sem quebrar a
  leitura de `0–100%` nos botões de volume.
- **Reuso da mensagem `reset` no J1 x J2:** mantém compatibilidade do protocolo
  e leva J1 e J2 sincronizados direto para a escolha de time na mesma sala.

### Pendências
- Validar no Quest 3 o novo nível geral de volume e o fluxo de revanche
  ("Jogar de novo" → escolher 3 professores → nova partida) em J1 x COMP e
  J1 x J2.

## 2026-12-18 — imagens para slides, fachada do Inteli no model-test e modo Espectador no J1 x J2

### Mudanças
- **Imagens na raiz para apresentação:** `logo-poke-teachers.png` (PNG 1600×900
  transparente com hexágono dos 6 tipos, Pokébola + visor VR),
  `pokeprofs-fachada-inteli.png` e `pokeprofs-arquibancada.png` (Full HD
  1920×1080 renderizadas no Blender EEVEE com todos os 6 PokeProfs reais no meio
  da quadra de areia).
- **`site/model-test.html`:** abre por padrão na aba **Todos** com o cenário
  real do Inteli ao fundo (areia, linhas, cerca e `predio.glb`) e plaquinhas
  escuras de alto contraste nos nomes.
- **Modo Espectador no J1 x J2 (`peer-transport.js`, `config/network.js`,
  `config/menu.js`, `config/players.js`, `domain/menu.js`, `systems/network.js`,
  `systems/game-flow.js`, `systems/battle.js`, `main-menu.js`, `player-rig.js`,
  `battle-hud.js`, `remote-player.js`, `opponent-avatar.js`, `keyboard-reset.js`):**
  - Novo botão **Espectador** na tela J1 x J2: entra com o mesmo código de 4
    dígitos com `metadata.role = "spectator"`.
  - O anfitrião aceita múltiplos espectadores em paralelo ao J2 (sem retornar
    "Sala cheia"), envia automaticamente os times e PokeProfs já em campo se
    entrarem no meio da luta, e replica todos os eventos (`teams`, `throw`,
    `released`, `recalled`, `turnStarted`, `turnAction`, `turnResolved`,
    `gameOver`, `reset`).
  - O espectador nasce na arquibancada (`SPECTATOR_SPAWN`: `x = -8.6, y = 1.8,
    z = 0`, olhando para `+x`), sem HUD de batalha e com todas as bolas
    travadas; sair (`Esc`) desconecta só o espectador sem encerrar J1 x J2.
- **Testes:** `npm test` (110/110) e `npm run test:e2e` (0 erros; novo teste
  `spectatorMode` cobrindo entrada, spawn na arquibancada, HUD oculto, bolas
  travadas e soltura sincronizada).

### Decisões e motivos
- **Reaproveitar o mesmo código de sala de 4 dígitos:** basta clicar em
  "Espectador" e digitar o código da partida em andamento — prático para projetar
  a batalha num notebook durante a apresentação.
- **Desconexão isolada do espectador:** `PeerTransport` mantém `spectators`
  separado de `conn` (J2), para que um espectador entrando ou saindo nunca
  derrube a partida entre J1 e J2.

### Pendências
- Validar no Quest 3 + notebook (espectador) uma partida real J1 x J2 com
  entrada antes e durante a batalha.

### Ajuste no mesmo dia — dois avatares (J1 e J2) para o espectador e pose com `player`
- `domain/protocol.js`, `components/game/remote-player.js` e
  `components/scene/opponent-avatar.js`: `buildPoseMessage` agora identifica o
  jogador (`player: "p1" | "p2"`), o anfitrião repassa a pose do J2 para os
  espectadores (`broadcastSpectators`), e `opponent-avatar` gerencia os dois
  avatares (`p1` azul e `p2` vermelho) — mostrando o adversário para J1/J2 e
  **ambos** para o espectador. Também ignora poses não rastreadas na origem
  `(0, 0, 0)` para impedir que um avatar desapareça. e2e: `seesBothTrainers`.
