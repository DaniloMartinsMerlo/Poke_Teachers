# A fazer

O que falta implementar ou validar. Ao terminar um item, mova-o para
**Concluídas e validadas** (no fim) em uma linha só e registre os
detalhes em `docs/HISTORICO.md`. Ideias novas entram no fim da seção
certa.

---

## Próxima semana (07/12–11/12): sons na gameplay

Planejado com o usuário em 2026-12-04. O catálogo de sons já foi gerado e
está sendo integrado à partida. Objetivo: todo momento importante ter um
retorno sonoro; os sons procedurais dos professores são temporários e serão
substituídos pelas gravações autorizadas.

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

- [x] Pokébola: pegar, arremesso ("vush", mais forte quanto mais rápido),
  quicar no chão (volume pelo impacto), soltar o PokeProf ("pop" de
  abertura), recolher (bola puxando de volta), bloqueada
  (`sendoutblocked`: som de "não pode").
- [x] HUD/menu: passar o laser/dedo no botão, clicar, botão desativado.
- [x] Batalha genérica: acerto, errou, super efetivo, pouco efetivo,
  desmaio, power-up de status (ATQ/DEF/VEL subindo) e de cura (Intervalo).
- [x] Fim de jogo: vitória e derrota.

#### P2 — identidade dos professores

- [x] Grito de entrada de cada um ao sair da pokébola (áudio procedural
  provisório; substituir por gravações autorizadas).
- [x] Rodinha: Canetada (rabisco + chama), Bigodada ("swish"), Fumaça
  Neles (chiado de fumaça), Reprovar (carimbo + fogo).
- [x] Murilo: Capturar (pokébola fechando; easter egg do último PP com o
  grito do filho), Senhores e Senhoritas (voz de anúncio com eco), Risada
  Ensurdecedora (risada distorcida/alta), Peso na Consciência (impacto
  grave; áudios procedurais provisórios).
- [x] Fabi: Cachorrada (latidos + patinhas correndo), Sayonaralho
  ("vush" do sushi + "sayonara"), Raio Verde (zap elétrico), TDA
  ("wobble" da espiral; áudios procedurais provisórios).
- [x] Golpes padrão: sons individuais dispensados; o HUD fica oculto até o
  PokeProf do jogador entrar em campo e acertos/erros usam efeitos genéricos.

#### P3 — ambiência e música

- [ ] Escolher um novo som de plateia para a arena; os três sons anteriores
  foram removidos a pedido do usuário.
- [x] Música cartoon do menu (não toca durante a batalha).
- [x] Controle de volume (música / efeitos / mudo) no menu inicial, com
  preferências salvas e legendas maiores, inclusive nos botões + e -.
- [x] Salas J1 x J2: adversário conectou, adversário saiu.

### Etapas da semana

- [x] Estrutura de áudio por eventos (`domain/sound.js`, componente `game-audio`, desbloqueio após gesto) e sons da pokébola.
  - [x] Catálogo `config/sounds.js`, 44 arquivos `.mp3` gerados em `site/assets/sounds/` (`CREDITOS.md`) e tela de teste `site/sound-test.html`.
- [x] **Ter 08/12:** HUD/menu, batalha, fim de jogo, sons próprios dos professores, torcida, música de menu e eventos de sala.
- [ ] **Vozes dos professores:** substituir os efeitos procedurais atuais por gravações autorizadas.
- [x] **Controles de áudio:** música / efeitos / mudo no menu, com persistência no navegador.
- [ ] **Validar volumes de áudio:** equilibrar no Quest 3 e conferir J1 x J2.
- [ ] **Validar no Quest 3:** posição do som, volume, atraso e
  desempenho; testes de domínio (qual som para cada resultado) e e2e
  (evento dispara o som certo).
- [x] Removidos os segundos iniciais e finais sem fala da gravação de entrada
  do André.
- [x] Cortado o silêncio inicial e final do áudio do IAI para sincronizar o
  grito com a animação do André.
- [x] Removidos do jogo os três sons provisórios de plateia e suas reações.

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

- [x] 1. Domínio da seleção + testes (validar 3 distintos, sorteio).
- [x] 2. Painel de seleção e ligação com as bolas do suporte (J1 x COMP).
- [x] 3. Seleção em J1 x J2 (protocolo + espera do outro jogador).
- [x] 4. Os 2 novos professores: **André (elétrico)** e **Nicola (metal)**,
  feitos em 09/12. Desde 10/12 Elétrico também vence Fogo (pentágono
  completo; o balanceamento continua passando).
- [ ] Validar o Nicola no Quest 3: barba/notebook de longe, tela azul (agora
  com o notebook apoiado na palma), queda do moai no desmaio, sons novos.
  Possível som de pedra na queda do moai.
- [ ] Conferir o anchor `flick: "MaoL"` do André: o nó da malha tem origem na
  origem do armature, então o peteleco pode sair do lugar errado (o Nicola usa
  um osso, `HandR`).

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
- [ ] **6. Testes de rede.** Domínio: protocolo (montar/ler mensagens,
  versão errada), código da sala. e2e: duas cenas ligadas por um
  **transporte falso em memória** (sem PeerJS nem internet), partida
  completa J1 x J2 até o fim de jogo.

## Arena com a cara do Inteli (10/12)

- [x] Quadra de areia sem o símbolo da pokébola, cercada por grade amarela
  sobre base de blocos; arquibancada de madeira com "FUTURO" e fachada do
  prédio, modeladas no Blender (`blender/scripts/arena.py`).
- [x] Ajustes (10/12): porta de vidro no alto da escada, tijolo embaixo e
  janelões em cima; logo do Inteli de verdade na faixa e na placa; faixa
  roxa só até a faixa verde; cerca mais baixa (1 m, base de 25 cm).
- [ ] Validar no Quest 3: tela da cerca de longe, letras e logo, desempenho,
  altura da cerca (1 m).
- [x] Pentágono de vantagens dos tipos na lateral do suporte (10/12).
- [ ] Validar no Quest 3 se o pentágono do suporte é legível de onde o
  treinador fica.
- [ ] Ideias: placar e torres de luz no mesmo estilo; plantas da escada do
  Inteli; porta azul de celeiro.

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
  - [x] Testar o Rodinha no Quest (tamanho, desempenho, J1 x J2).
  - [x] Ataques por professor (`attacks` em `config/teachers.js`); Rodinha:
    Canetada, Bigodada, Fumaca Neles, Reprovar, com efeitos de fogo e fumaça
    (`config/vfx.js`, componente `attack-vfx`).
  - [x] Testar os efeitos no Quest (leitura a 7 m, desempenho).
  - [ ] Golpes próprios e efeitos da Fabi e do Murilo.
  - [x] Murilo: modelo (com o filho de fantasia amarela e a pokébola), rig,
    8 animações, golpes próprios (Capturar, Senhores e Senhoritas, Risada
    Ensurdecedora, Peso na Consciencia) e efeitos; easter egg do último PP do
    Capturar (arremessa o filho).
  - [x] Testar o Murilo no Quest (tamanho 1,4 m, leitura dos anéis/nuvem,
    desempenho com dois modelos em campo).
  - [x] Fabi: modelo (com o cachorrinho e o sushi), rig, 7 animações, golpes
    próprios (Cachorrada, Sayonaralho, Raio Verde, TDA) e efeitos.
  - [x] Testar a Fabi no Quest (1,25 m, leitura do raio e da espiral, cachorro
    correndo).
  - [x] Desmaios com cena: Rodinha solta a caneta e explode em fumaça; Murilo
    solta a pokébola e o filho vem dar tapinhas; o cachorro da Fabi pula no
    peito dela e lambe (04/12).
  - [x] Fabi: hashis no lugar do sushi; Sayonaralho arremessa hashis gigantes.
  - [x] Murilo: Risada com efeito próprio (letras "HAHA" pulando em fila até o
    alvo); Senhores e Senhoritas fica com os anéis. Hashis voam de ponta,
    como dardos.
  - [x] Testar no Quest: letras da Risada legíveis a 7 m; hashis de ponta
    vistos de trás da Fabi.
  - [x] Testar os desmaios no Quest: leitura a 7 m, fumaça do Rodinha
    (desempenho) e se 5,4 s até recolher o PokeProf não ficou longo demais.
  - [ ] e2e: `vfxDogRunning` oscila entre execuções (corrida com o
    carregamento do `fabi_cao.glb`?).
## Validar no Quest 3

*(Nenhuma pendência de validação no momento.)*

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
- [x] Corrigida a reprodução de áudio no navegador: o A-Frame reservava o
  método `play`; o e2e agora confirma o carregamento do buffer após desbloquear.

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
- [x] Salas J1 x J2 (PC x Quest): código, teclado numérico com laser/pinça, erros, entrada na partida e aviso de saída.
- [x] Etapa 5 dos 2 jogadores: trajetória visual dos arremessos sincronizados em J1 x J2.
- [x] Tela inicial: tamanho/distância (1,4 m), pinça e laser nos botões, créditos com foto do Murilo e "Menu" no fim de jogo.
- [x] PP e precisão no botão de ataque ("~33 dano | 65% | PP 5/5") legíveis.
- [x] Trocar gastando o turno (status e registro claros) e bola fora da arena (espera de 0,8 s antes de voltar).
- [x] Troca mão ↔ controle e colisão andando de verdade.
- [x] HUD: pinça nos botões, conforto ao seguir o corpo e alcance na nova posição (44°, mais baixo, escala 0,8).
- [x] Modelos 3D, efeitos e desmaios no Quest 3: Rodinha, Murilo (1,4 m), Fabi (1,25 m), letras da Risada, hashis de ponta, fumaça e tempo até recolher (5,4 s).

### Validadas no navegador do PC

- [x] Mouse e teclado: pegar e arremessar a pokébola, botões do menu e do
  HUD.
- [x] HUD compacto durante a resolução do turno (feedback: tirava o foco da luta).
- [ ] Validar no Quest a tela de seleção do time e os golpes/efeitos/sons do André.
- [ ] Gravação do "Que?" do André (hoje provisória).

