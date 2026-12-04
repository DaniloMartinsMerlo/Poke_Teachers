# A fazer

O que falta implementar ou validar. Ao terminar um item, mova-o para
**Concluídas e validadas** (no fim) em uma linha só e registre os
detalhes em `docs/HISTORICO.md`. Ideias novas entram no fim da seção
certa.

---

## Próxima semana (07/12–11/12): sons na gameplay

Planejado com o usuário em 2026-12-04. Hoje o jogo não tem nenhum som.
Objetivo: todo momento importante da partida ter um retorno sonoro, e cada
professor ter "voz" e golpes com som próprio.

### Decisões técnicas propostas

- **Áudio espacial:** usar o componente `sound` do A-Frame
  (`THREE.PositionalAudio`): o golpe soa de onde o professor está, a bola
  soa onde quica. Sons de interface (HUD, menu) e música **não** são
  posicionais.
- **Um componente só ouve eventos:** `game-audio` (em
  `components/scene/`) escuta os `EVENTS` que já existem (`ballthrown`,
  `balllanded`, `pokemonreleased`, `turnaction`, `gameover`...) e toca o
  som. Nenhum componente do jogo chama o áudio direto.
- **Mapa evento → som em `config/sounds.js`** (arquivo, volume,
  posicional ou não, variações). Decisão de *qual* som tocar (acerto,
  errou, super efetivo, volume pelo impacto da bola) em
  `domain/sound.js`, testável no Node.
- **Arquivos em `site/assets/sounds/`**, `.mp3` curtos (toca no Quest e
  em qualquer navegador), mono para os posicionais, poucos KB cada.
  Licença de cada um em `site/assets/sounds/CREDITOS.md`.
- **Fontes:** CC0 (Kenney, Freesound CC0, Pixabay) ou gerados (jsfxr,
  Audacity). **Nada de música/efeito da franquia Pokémon** (direitos).
- **Desbloqueio do áudio:** navegadores só tocam som depois de um gesto
  do usuário; o primeiro clique no menu / entrar no VR libera o
  `AudioContext`.
- **J1 x J2:** cada headset toca os sons a partir dos eventos que já
  chegam sincronizados; não se manda som pela rede.

### Decidido com o usuário (04/12)

- **Vozes: misto.** Alguns golpes com gravações reais dos professores
  (com autorização deles), o resto com sons prontos (CC0). Escolher com
  cada professor quais frases gravar; o que não for gravado usa efeito
  pronto.
- **Música só no menu**, em estilo **cartoon**. Na batalha **não há
  música**: o clima vem da **torcida** da arena (loop baixo que reage a
  golpe forte, desmaio e vitória). Jingle curto de vitória/derrota.
- **Efeitos:** estilo livre, o que combinar melhor com cada ação.
- **Volume no menu inicial**, com **música e efeitos separados** (e mudo).
  Guardar a escolha no `localStorage` para valer na próxima vez.

### Lista de sons (por prioridade)

#### P1 — retorno da jogabilidade

- [ ] Pokébola: pegar, arremesso ("vush", mais forte quanto mais rápido),
  quicar no chão (volume pelo impacto), soltar o PokeProf ("pop" de
  abertura), recolher (bola puxando de volta), bloqueada
  (`sendoutblocked`: som de "não pode").
- [ ] HUD/menu: passar o laser/dedo no botão, clicar, botão desativado.
- [ ] Batalha genérica: acerto, errou, super efetivo, pouco efetivo,
  desmaio, power-up de status (ATQ/DEF/VEL subindo) e de cura (Intervalo).
- [ ] Fim de jogo: vitória e derrota.

#### P2 — identidade dos professores

- [ ] Grito de entrada de cada um ao sair da pokébola.
- [ ] Rodinha: Canetada (rabisco + chama), Bigodada ("swish"), Fumaça
  Neles (chiado de fumaça), Reprovar (carimbo + fogo).
- [ ] Murilo: Capturar (pokébola fechando; easter egg do último PP com o
  grito do filho), Senhores e Senhoritas (voz de anúncio com eco), Risada
  Ensurdecedora (risada distorcida/alta), Peso na Consciência (impacto
  grave).
- [ ] Fabi: Cachorrada (latidos + patinhas correndo), Sayonaralho
  ("vush" do sushi + "sayonara"), Raio Verde (zap elétrico), TDA
  ("wobble" da espiral).
- [ ] Golpes padrão (Prova Surpresa, Chamada Oral, Trabalho em Grupo,
  Reprovar): um som cada ou reaproveitar os de acerto.

#### P3 — ambiência e música

- [ ] Torcida da arena em loop baixo, que reage a golpe forte, desmaio e
  vitória (no lugar de música na batalha).
- [ ] Música cartoon do menu.
- [ ] Controle de volume (música / efeitos / mudo) no menu inicial.
- [ ] Salas J1 x J2: adversário conectou, adversário saiu.

### Etapas da semana

- [ ] **Seg 07/12:** combinar com os professores quais frases gravar; estrutura (`config/sounds.js`,
  `domain/sound.js`, componente `game-audio`, desbloqueio do áudio);
  sons da pokébola.
- [ ] **Ter 08/12:** HUD/menu e sons genéricos da batalha + fim de jogo.
- [ ] **Qua 09/12:** golpes e gritos dos professores (gravar as vozes, se
  for o caso).
- [ ] **Qui 10/12:** torcida, música do menu, controle de volume;
  equilibrar volumes; conferir J1 x J2.
- [ ] **Sex 11/12:** testar no Quest 3 (posição do som, volume, atraso,
  desempenho); testes de domínio (qual som para cada resultado) e e2e
  (evento dispara o som certo).

## Depois dos sons: 5 professores e seleção do time

Pedido do usuário em 2026-12-04. Entram **mais 2 professores** (total 5)
e cada jogador escolhe **3 dos 5** antes da partida.

### Fluxo

```text
Tela inicial
├── J1 x COMP → [Seleção do time] → partida
│               o computador sorteia os 3 dele entre os 5
└── J1 x J2   → sala conectada → [Seleção do time] (os dois escolhem
                ao mesmo tempo) → partida quando os dois confirmarem
```

### Decisões propostas

- Seleção em **painel 3D** como a tela inicial (laser e pinça): os 5
  cartões (foto, tipo, atributos, golpes), tocar marca/desmarca, botão
  **Confirmar** só libera com 3 marcados.
- As 3 bolas do suporte recebem os escolhidos, na ordem em que foram
  marcados. Hoje os professores de cada lado são fixos.
- Regra de escolha (3 distintos de 5, sorteio do computador) em
  `domain/`, testável no Node; lista dos professores continua em
  `config/teachers.js`.
- J1 x J2: cada lado manda a escolha ao anfitrião; o anfitrião só começa
  a partida quando tem as duas (nova mensagem no protocolo). Enquanto um
  espera, mostrar "Aguardando o adversário escolher...".
- Prévia da bola (card do PokeProf ao mirar) só vale para as bolas do
  próprio jogador; as do adversário ficam sem nome até saírem.

### Decidido com o usuário (04/12)

- **Escolhas independentes:** os dois lados podem ter o mesmo professor,
  até o time inteiro igual. O computador sorteia entre os 5 sem olhar o
  time do jogador.
- **Time do adversário escondido:** cada professor dele só aparece quando
  sai da pokébola (a bola/cartão não revela antes).
- **Sem tempo limite** para escolher no J1 x J2: a partida espera os dois.

### Para decidir

- [ ] Quem são os 2 novos professores e seus tipos (hoje: fogo, água,
  grama). O usuário vai definir mais para frente. Cada um precisa de foto,
  atributos, golpes, modelo 3D, animações, efeitos e sons, como os outros 3.

### Etapas

- [ ] 1. Domínio da seleção + testes (validar 3 distintos, sorteio).
- [ ] 2. Painel de seleção e ligação com as bolas do suporte (J1 x COMP).
- [ ] 3. Seleção em J1 x J2 (protocolo + espera do outro jogador).
- [ ] 4. Os 2 novos professores (dados, modelo, golpes, efeitos, sons),
  quando o usuário definir quem são. As etapas 1–3 já funcionam com os 3
  atuais (escolher 3 de 3) e ganham os novos sem mudar o código.

## Próximo: tela inicial e partida de 2 jogadores

Planejado com o usuário em 2026-11-23. Fazer **na ordem das etapas**:
cada uma funciona sozinha e a 1 não depende de rede.

### Decisões já tomadas

- **Sem servidor próprio:** o jogo continua estático no GitHub Pages. Os
  dois headsets se conectam por **WebRTC ponto a ponto com PeerJS**
  (biblioteca via CDN; o servidor público gratuito do PeerJS só serve
  para os dois se acharem, depois os dados vão direto).
- **Camada de transporte trocável:** o jogo só conhece uma interface
  (`connect`/`send`/`onMessage`/`onClose`). Se a rede bloquear o P2P
  (redes de faculdade às vezes bloqueiam), trocar por **Supabase Realtime**
  (canal "broadcast" = código da sala; passa pela porta 443) sem mexer no
  resto.
- **Sala com código de 4 dígitos** (ex.: `4827`): quem cria a sala é o
  **anfitrião (J1)**; o ID dele no PeerJS é `poketeachers-<código>`. O
  código liga os dois a uma partida específica.
- **Anfitrião é a autoridade:** o J1 roda o sistema `battle` de verdade
  (dano, acerto, PP, turnos, fim de jogo). O J2 só envia o que faz e
  desenha o que o J1 manda — sem dessincronia de vida/acerto.
- **Sem avatar do outro jogador** por enquanto: o outro lado do campo
  fica vazio (só o suporte, as bolas e os PokeProfs dele).
- **Tela inicial em painel 3D** na arena (funciona dentro e fora do VR,
  laser e pinça), reaproveitando os botões do HUD.
- **Créditos:** por enquanto, piada interna — tela em branco só com a
  foto do Murilo (`site/assets/img/Murilo.jpg`) e um botão "Voltar".

### Fluxo das telas

```
Tela inicial
├── J1 x COMP  → partida atual contra a CPU
├── J1 x J2    → [Criar sala] → mostra o código, "Aguardando J2..." → partida
│               [Entrar]     → teclado numérico (0–9, apagar, entrar)
│                               → conecta → partida
│               [Voltar]
└── Creditos   → tela branca com a foto do Murilo → [Voltar]
```

Fim de partida: "Jogar de novo" (mesma sala, mesmos jogadores) e
**"Menu"** (volta para a tela inicial; em J1 x J2 encerra a conexão).

### Etapas

- [ ] **Plano B de rede para a apresentação.** A rede da faculdade
  **bloqueia P2P** (testado com `net-test.html`); no roteador de casa
  funciona. Por enquanto seguimos com P2P e o usuário valida em casa.
  Antes de apresentar na faculdade: servidor TURN gratuito ou trocar o
  transporte (`src/net/`) por Supabase Realtime (porta 443), ou levar um
  roteador próprio.
- [ ] **5. Sincronizar arremessos (refino no headset).** A reprodução com
  `physics-body.launch()` e a autoridade do anfitrião sobre soltura,
  bloqueio, recolher e retorno já estão ligadas no `remote-player`; falta
  validar no Quest se a trajetória visual da bola em voo fica fluida ou
  precisa de ajuste fino.
- [ ] **6. Testes de rede.** Domínio: protocolo (montar/ler mensagens,
  versão errada), código da sala. e2e: duas cenas ligadas por um
  **transporte falso em memória** (sem PeerJS nem internet), partida
  completa J1 x J2 até o fim de jogo.

## Batalha
- [ ] **Desistir** (hoje não faz nada; dá para reusar o fim de jogo).
- [ ] Ajustar a CPU depois de jogar: tempo "pensando", chance de
  power-up (25%), mira do arremesso (`CPU` em `config/battle.js`).
- [ ] Definir os professores do adversário quando houver mais imagens
  (hoje são os mesmos 3, em outra ordem).
- [x] ~~Balões no campo se sobrepõem / "Super efetivo!" apagado~~: os balões
  sobre os PokeProfs foram removidos (04/12); o registro no HUD e os efeitos
  dos golpes mostram o que aconteceu.

## Interação e VR

- [ ] **Mãos rastreadas não mostram a prévia da pokébola** (não têm
  raio): mostrar o card do PokeProf quando a mão chega perto da bola.
  Pedido depois de validar a pinça no Quest 3.
- [ ] **Gesto de reset só com as mãos** (sem B/Y). Também não dá para
  andar só com as mãos: pensar em um gesto para isso. Pedido depois de
  validar a pinça no Quest 3.
- [ ] Trocar os pokémons de primitivas por modelos `.glb` (Blender).
  - [x] Rodinha modelado (`site/assets/models/professores/rodinha.glb`).
  - [x] Rodinha: rig e animações (Parado, Canetada, Reprovar, FumacaNeles,
    Bigodada, Dano, Desmaio) + página `model-test.html`.
  - [x] Rodinha no jogo: `.glb` no lugar da primitiva, animações ligadas ao
    turno (golpe, Dano, Desmaio).
  - [ ] Testar o Rodinha no Quest (tamanho, desempenho, J1 x J2).
  - [x] Ataques por professor (`attacks` em `config/teachers.js`); Rodinha:
    Canetada, Bigodada, Fumaca Neles, Reprovar, com efeitos de fogo e fumaça
    (`config/vfx.js`, componente `attack-vfx`).
  - [ ] Testar os efeitos no Quest (leitura a 7 m, desempenho).
  - [ ] Golpes próprios e efeitos da Fabi e do Murilo.
  - [x] Murilo: modelo (com o filho de fantasia amarela e a pokébola), rig,
    8 animações, golpes próprios (Capturar, Senhores e Senhoritas, Risada
    Ensurdecedora, Peso na Consciencia) e efeitos; easter egg do último PP do
    Capturar (arremessa o filho).
  - [ ] Testar o Murilo no Quest (tamanho 1,4 m, leitura dos anéis/nuvem,
    desempenho com dois modelos em campo).
  - [x] Fabi: modelo (com o cachorrinho e o sushi), rig, 7 animações, golpes
    próprios (Cachorrada, Sayonaralho, Raio Verde, TDA) e efeitos.
  - [ ] Testar a Fabi no Quest (1,25 m, leitura do raio e da espiral, cachorro
    correndo).
  - [x] Desmaios com cena: Rodinha solta a caneta e explode em fumaça; Murilo
    solta a pokébola e o filho vem dar tapinhas; o cachorro da Fabi pula no
    peito dela e lambe (04/12).
  - [x] Fabi: hashis no lugar do sushi; Sayonaralho arremessa hashis gigantes.
  - [x] Murilo: Risada com efeito próprio (letras "HAHA" pulando em fila até o
    alvo); Senhores e Senhoritas fica com os anéis. Hashis voam de ponta,
    como dardos.
  - [ ] Testar no Quest: letras da Risada legíveis a 7 m; hashis de ponta
    vistos de trás da Fabi.
  - [ ] Testar os desmaios no Quest: leitura a 7 m, fumaça do Rodinha
    (desempenho) e se 5,4 s até recolher o PokeProf não ficou longo demais.
  - [ ] e2e: `vfxDogRunning` oscila entre execuções (corrida com o
    carregamento do `fabi_cao.glb`?).
## Validar no Quest 3

- [ ] Salas J1 x J2 (PC x Quest, no roteador de casa): criar a sala
  mostra o código; teclado numérico com laser/pinça; erros legíveis;
  ao conectar os dois entram na partida; fechar a aba de um avisa o
  outro ("O adversario saiu da partida").
- [ ] Tela inicial: tamanho e distância (1,4 m) confortáveis? Pinça e
  laser nos botões; foto do Murilo nos créditos; "Menu" no fim de jogo
  volta para o painel.
- [ ] PP e precisão no botão de ataque ("~33 dano | 65% | PP 5/5"):
  legível? Balão "Errou!" em branco se destaca?
- [ ] Trocar gastando o turno: dá para entender que o adversário está
  esperando o novo PokeProf? (status "Volte, X! (gasta o turno)" e
  registro "J1 trocou: X entrou").
- [ ] Bola na arquibancada/fora do estádio: a espera (0,8 s) antes de
  voltar parece boa?
- [ ] Troca mão ↔ controle; colisão andando de verdade.
- [ ] HUD: pinça nos botões, conforto ao seguir o corpo.

---

## Concluídas e validadas

Detalhes de cada uma em `docs/HISTORICO.md`.

### Implementadas

- [x] Card do PokeProf em campo acima do HUD (o do adversário em cima).
- [x] README completo (como rodar, controles, estrutura, testes,
  balanceamento).
- [x] Sistema de turnos + adversário computador (CPU).
- [x] Power-ups (ataque, velocidade, defesa, cura).
- [x] PokeProf com HP zerado volta para a pokébola.
- [x] Fim de jogo (vencedor no HUD, "Jogar de novo").
- [x] Precisão (% de acerto) e PP dos ataques.
- [x] Trocar PokeProf gasta o turno (o adversário espera o novo chegar).
- [x] Pokébola segurada não atravessa paredes nem o chão.
- [x] Pokébola fora da arena volta para o suporte.
- [x] Etapa 1 dos 2 jogadores: tela inicial (J1 x COMP, J1 x J2 em breve,
  créditos com o Murilo) e botão "Menu" no fim de jogo.
- [x] Controles no computador corrigidos (cursor segue o mouse; bola
  arremessada não volta mais para o encaixe).
- [x] Etapa 2 dos 2 jogadores: teste de conexão (`net-test.html`) —
  funciona no roteador de casa; a rede da faculdade bloqueia P2P.
- [x] Etapa 3 dos 2 jogadores: criar sala (código de 4 dígitos), entrar
  com teclado numérico 3D, erros, aviso quando o outro sai.
- [x] Etapa 4 dos 2 jogadores: sincronização da batalha P2P (`remote-player`,
  J2 em `z = -7` com HUD `p2`, anfitrião autoritativo para soltura,
  turnos, fim de jogo e jogar de novo).

### Validadas no Quest 3

- [x] Bola segurada contra parede/chão/suporte desliza rente.
- [x] Partida contra a CPU: ritmo do turno, mensagens do HUD, cartão com
  power-up e tela de fim de jogo legíveis.
- [x] Balões no campo, registro da batalha e HUD: tamanho e legibilidade.
- [x] Pinça.
- [x] Colisões dos arremessos contra arquibancadas e torres.
- [x] Carretilha reta ao longo do laser (bola defasada ao passar o laser
  pelo chão: aceito, sem correção).
- [x] Tela inicial aparece à frente, na altura dos olhos, ao entrar no VR
  (antes ficava abaixo do chão).

### Validadas no navegador do PC

- [x] Mouse e teclado: pegar e arremessar a pokébola, botões do menu e do
  HUD.
- [x] HUD compacto durante a resolução do turno (feedback: tirava o foco da luta).
- [ ] Validar no Quest o alcance do HUD na nova posição (44°, mais baixo, escala 0,8).

