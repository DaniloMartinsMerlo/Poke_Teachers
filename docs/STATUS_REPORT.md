# Status Report — Poke Teachers VR

Danilo · atualizado em 18/12/2026

## Sobre o projeto

Estou desenvolvendo o **Poke Teachers**: uma batalha no estilo Pokémon em
realidade virtual, em que os "pokémons" são os nossos professores. O jogador fica dentro de uma arena, pega uma pokébola com a mão,
arremessa no campo e comanda a batalha por um menu que acompanha o corpo.

O alvo principal é o **Meta Quest 3**, jogando tanto com as mãos (pinça)
quanto com os controles. Escolhi tecnologias web para que o jogo abra direto
no navegador do headset, sem instalar nada:

- **A-Frame 1.8 + WebXR** para a cena 3D e o VR.
- **cannon.js** para a física das pokébolas.
- **Docker + Caddy** para servir com HTTPS no desenvolvimento (o WebXR exige
  HTTPS).
- **GitHub Pages + GitHub Actions** para publicar automaticamente, rodando os
  testes antes de cada deploy.

## Como uso este documento

Aqui registro, com data, as decisões que tomei e o que aprendi em cada etapa.
A entrada mais recente fica no fim da linha do tempo. O registro técnico
detalhado (arquivos, números, testes) fica em `docs/HISTORICO.md`; aqui conto
o porquê das escolhas.

## Linha do tempo

### 16/11 — Ponto de partida

Comecei com uma cena em A-Frame servida pelo Caddy em Docker, tudo num único
`index.html` de cerca de 1.100 linhas. Já havia a arena, três pokébolas num
suporte, física, pegar com pinça, controle ou mouse, e uma cesta de basquete
provisória para testar arremessos.

**O que aprendi:** o WebXR só funciona com HTTPS, então desde o início
precisei de um certificado local para testar no Quest.

### 17/11 — Organização do código e professores nas pokébolas

**Decisões:**

- Quebrei o arquivo único em camadas (configuração, regras puras, sistemas e
  componentes). As regras do jogo ficam sem dependência do A-Frame para eu
  conseguir testá-las no Node.
- Não usei bundler: módulos nativos do navegador mantêm o fluxo "editei,
  recarreguei".
- Os componentes conversam por eventos da cena, e não chamando uns aos outros.
- Tirei a cesta de basquete e defini o tema: batalha Pokémon com os
  professores. Cada pokébola guarda um professor, e apontar para ela mostra a
  foto e o nome.
- A bola agora para onde cai, e o pokémon sai quando ela toca o chão.

**O que aprendi:**

- No A-Frame, o `laser-controls` também se conecta à mão rastreada. Por isso a
  pinça disparava também o evento do gatilho, e duas "mãos" disputavam a mesma
  bola. Resolvi detectando, por mão, se ela está em modo mão ou controle.
- O cannon.js só detecta colisão entre corpos registrados: tudo que é só
  visual a bola atravessa.
- Getters no objeto de um componente quebram, porque o A-Frame os avalia no
  registro, antes de existir `this.data`.

### 18/11 — HUD de batalha, atributos e vida

**Decisões:**

- Criei o menu de batalha (HUD) à esquerda do jogador. Ele segue o **corpo**,
  e não a cabeça: na primeira versão ele girava com a cabeça e fugia quando eu
  virava para apertar um botão.
- Dei atributos aos professores (vida, ataque, defesa, velocidade) num arquivo
  só de balanceamento, e um teste que falha se o ciclo de vantagem entre eles
  quebrar.
- Para a defesa, escolhi uma fórmula com retorno decrescente: o dano nunca
  zera e "defesa 100 = metade do dano" é fácil de ajustar de cabeça.
- O cartão do professor em campo fica acima do HUD, com o do adversário em
  cima, como nas batalhas Pokémon.
- Professor desmaiado volta para a bola e não luta mais até o fim da partida.
- Publiquei no GitHub Pages: é o jeito mais simples de abrir no Quest, porque
  já tem HTTPS válido.

**O que aprendi:** painel preso ao rosto enjoa no VR. Também aprendi a contar
esperas pelos quadros da cena, e não com `setTimeout`, para que pausem junto
com o jogo e funcionem nos testes automatizados.

### 19/11 — Turnos, adversário computador e power-ups

**Decisões:**

- Troquei a vantagem entre professores por **tipos**: Rodinha é Fogo, Fabi é
  Grama e Murilo é Água, num ciclo como pedra-papel-tesoura.
- Implementei os turnos: cada jogador escolhe uma ação, nada acontece até os
  dois escolherem e o mais rápido age primeiro.
- Criei o adversário computador como uma máquina de estados simples. Ele
  arremessa a pokébola em arco, como se fosse uma pessoa.
- Power-ups (ataque, velocidade e defesa) valem só no turno seguinte, para ter
  um custo: no turno em que uso, posso levar dano sem a vantagem. A cura vale
  na hora, porque curar "depois" pareceria um botão quebrado.
- A CPU nunca repete o último power-up que usou.
- A bola segurada não atravessa mais paredes nem o chão.
- Mostrei no botão o poder e o dano estimado de cada ataque, e coloquei balões
  sobre os PokeProfs e um registro da batalha ao lado do menu.

**O que aprendi:** simulei 20 mil partidas e vi que atacar sempre com o golpe
mais forte vencia cerca de 87% das vezes. Isso mostrou que o jogo precisava de
algum custo para os ataques fortes.

### 23/11 — Testes no Quest 3, precisão e PP, tela inicial e plano para 2 jogadores

**Validação no headset:** testei no Quest 3 e ficaram aprovados: a bola
deslizando rente às superfícies, a legibilidade da partida contra a CPU, a
pinça, as colisões na arquibancada e a carretilha do controle. Anotei como
melhorias os balões que se sobrepõem e o texto "Super efetivo!" um pouco
apagado.

**Decisões:**

- Cada ataque ganhou **precisão** (chance de acertar) e **PP** (usos por
  partida). Quanto mais forte, menos preciso e com menos usos. Foi a resposta
  aos 87% de vitórias do golpe mais forte.
- **Trocar de PokeProf gasta o turno**, e o adversário espera o novo chegar ao
  campo para atacar. Pegar a bola do campo também conta como troca, para não
  existir um jeito de trocar de graça.
- Pokébola que sai da arena volta sozinha para o suporte.
- Criei uma **tela inicial** em painel 3D: J1 x COMP, J1 x J2 e Créditos.
  Escolhi o painel 3D em vez de uma tela 2D antes do VR para não precisar sair
  do VR para voltar ao menu.
- Planejei o modo de **2 jogadores** sem servidor próprio: os dois headsets se
  conectam direto (WebRTC com PeerJS), por uma sala com código de 4 dígitos.
  Quem cria a sala calcula a batalha e o outro só desenha, para não haver
  divergência de vida ou acerto. Optei por não mostrar um avatar do outro
  jogador por enquanto.
- Passei a registrar as decisões e aprendizados neste status report.
- Decidi que o modo de 2 jogadores vai funcionar entre o **navegador do PC**
  (mouse e teclado) e o **Quest em VR**, para manter a imersão de quem está
  com o headset. Por isso corrigi os controles do PC antes de seguir.
- Fiz uma página de teste de conexão que já usa a mesma camada de rede do
  jogo, para descobrir cedo se a rede da faculdade permite a conexão direta
  entre os aparelhos, antes de construir as salas.
- O teste mostrou que **a rede da faculdade bloqueia a conexão direta**, e no
  meu roteador de casa funciona. Decidi seguir com a conexão direta e validar
  em casa, deixando um plano B (servidor de retransmissão ou outro serviço)
  para antes da apresentação.
- Fiz as **salas dentro do jogo**: quem cria recebe um código de 4 dígitos, e
  quem entra digita num teclado numérico 3D. Antes de começar, os dois
  aparelhos conferem se estão com a mesma versão do jogo, porque um pode estar
  no GitHub Pages e o outro no meu computador. Se um sair, o outro volta ao
  menu com um aviso.

**O que aprendi:**

- O GitHub Pages só serve arquivos estáticos, então um modo online precisa de
  um serviço de fora para os dois jogadores se encontrarem.
- O raycaster do A-Frame acerta objetos invisíveis, então um menu escondido
  precisa ficar sem botões, e não só invisível.
- Testar no headset de verdade mostra coisas que a simulação não mostra, como
  balões se sobrepondo.
- Ao entrar no VR, o headset leva alguns quadros para informar a posição da
  cabeça. Meu menu era posicionado nesse instante, com a câmera na altura 0, e
  aparecia embaixo do chão. Passei a esperar a posição real da cabeça antes de
  posicioná-lo.
- Os controles no navegador do PC não funcionavam por três motivos juntos: o
  cursor ficava preso no centro da tela, o segundo clique precisava acertar a
  própria bola e, o mais escondido, a bola pega continuava em cima do suporte,
  que a encaixava de volta ao soltar. Só descobri o último com um teste
  automatizado que media se a bola tinha saído do lugar.

### 24/11 — Sincronização da batalha entre os 2 jogadores

**Decisões:**

- Coloquei o convidado (J2) de verdade do outro lado da arena (`z = -7`,
  olhando para `+z`), com o HUD dele em vermelho, sem espelhar as coordenadas
  do mundo: assim a posição de cada bola e de cada PokeProf é a mesma nos dois
  aparelhos.
- Mantive o anfitrião (J1) como única autoridade da partida: ele decide quando
  o PokeProf sai da bola, sorteia os acertos, calcula o dano e avisa o J2, que
  só aplica o resultado. No suporte do J2, um componente de jogador remoto faz
  o papel que a CPU fazia no modo de 1 jogador.
- Em "Jogar de novo", o pedido do J2 passa pelo anfitrião para que os dois
  lados reiniciem juntos na mesma sala.

**O que aprendi:**

- Se cada aparelho resolvesse o turno por conta própria, um ataque com 65% de
  precisão poderia acertar num lado e errar no outro. Mandar o resultado já
  calculado pelo anfitrião elimina qualquer divergência de vida e de PP.
- Ao posicionar uma pokébola no campo por mensagem de rede, ela precisa ficar
  marcada como "pousada no chão" na física; senão, quando o jogador tenta
  pegá-la de volta do campo para trocar de PokeProf, o jogo não percebe que ela
  saiu do chão.
- O movimento por teclado padrão do A-Frame usa a rotação da entidade do
  jogador, e não a da câmera filha que gira com o mouse: por isso, ao virar
  180° no navegador ou entrar como J2, apertar `W` andava para trás. Passei a
  calcular o passo do teclado pela direção real para onde a câmera olha.

### 25/11 — Plano de testes de mecânicas e aceitação

**Decisões:**

- Estruturei o plano de testes em cinco frentes (batalha e jogabilidade,
  interação e física, ambientação e interface, aceitação da plataforma com
  usuários e partida online), cruzando o que já está coberto por testes
  automatizados e simulação com o que precisa ser validado no Quest 3 e no PC.
- Defini um protocolo de teste de aceitação com colegas (incluindo quem nunca
  usou VR), deixando os primeiros minutos sem intervenção para medir o tempo
  até o primeiro arremesso e aplicando um questionário curto de presença,
  conforto, compreensão dos turnos e diversão ao final.
- Registrei uma tabela consolidada dos defeitos já encontrados e corrigidos ao
  longo do projeto para manter rastreabilidade do que motivou cada ajuste.

**O que aprendi:**

- Separar o que um teste automatizado garante (regras de dano, precisão, PP e
  colisão) do que só o teste humano responde (conforto visual, enjoo, clareza
  de quem é a vez e se o humor com os professores soa respeitoso) evita a falsa
  sensação de que "testes passando" significa experiência pronta.

### 26/11 — Moodboard e construção das personas dos professores

**Decisões:**

- Montei o moodboard do projeto apoiado em dois pilares: o sistema clássico de
  batalha Pokémon adaptado para VR (arremesso físico e HUD que acompanha o
  corpo) e as personas dos professores (Fabi como Grama equilibrada, Murilo
  como Água tanque e Rodinha como Fogo rápido e forte).
- Defini uma "receita de persona" para guiar a evolução visual e mecânica de
  cada professor: o jeito de dar aula define o papel e os atributos, um traço
  de personalidade inspira o golpe característico e os traços físicos guiam a
  futura modelagem 3D do professor no lugar das criaturas genéricas atuais.
- Documentei a paleta de cores da arena e da interface para manter contraste e
  identidade visual consistente entre o campo, os cartões e o menu de batalha.

**O que aprendi:**

- Traduzir características reais dos professores e da rotina de sala de aula
  ("Chamada Oral", "Prova Surpresa", "Feriado", "Cola Liberada") em regras do
  jogo deixa as mecânicas intuitivas logo na primeira partida, porque o próprio
  nome do golpe ou power-up já comunica o seu papel.

### 27/11 — Ajustes finais e apresentação

**Decisões:**

- Corrigi dois problemas encontrados nos testes práticos antes da
  apresentação: um travamento no modo de 2 jogadores quando o anfitrião
  escolhia o ataque antes do convidado (o aviso de início de turno não era
  enviado e prendia os menus) e a locomoção por teclado no navegador, que não
  acompanhava o giro de 180° da câmera.
- Organizei a demonstração da apresentação combinando a visão do projeto, o
  moodboard das personas, o plano de testes e a partida ao vivo na arena.

**O que aprendi:**

- Testar a partida real entre dois aparelhos antes de apresentar revelou um bug
  de ordem de escolha que só aparecia metade das vezes (quando o J1 clicava
  antes do J2) e que passaria despercebido num teste sempre na mesma sequência.

### 01/12 — Primeira modelagem 3D: Rodinha

**Decisões:**

- Escolhi um estilo **caricato (chibi)** para os professores em vez de
  realista: cabeça grande, corpo pequeno e foco nos traços que identificam
  cada um. No Rodinha são os óculos redondos de armação tartaruga, o bigode
  grosso e o cabelo penteado para trás. Um rosto realista feito à mão
  facilmente fica estranho, e o estilo caricato combina com o tema Pokémon.
- Dei a ele uma **caneta vermelha gigante** como arma, segurada cruzada no
  corpo, porque os ataques de fogo vão sair da ponta dela.
- Modelei o corpo em **peças rígidas separadas** (braço, antebraço, perna,
  caneta) para depois prender cada uma num osso e animar como um boneco,
  o que é mais simples do que deformar uma malha única.
- Mantive o modelo em torno de 15 mil triângulos para não pesar no Quest 3.
- Os arquivos de trabalho do Blender ficam fora do repositório; só o modelo
  exportado (`.glb`) entra no jogo.

**O que aprendi:**

- Trabalhar a partir de fotos de frente e de perfil foi o que permitiu acertar
  a silhueta do cabelo: na vista de frente ele parecia um capacete, e só o
  perfil mostrou que faltava volume no topo e uma linha de cabelo mais alta.

### 01/12 — Rodinha ganha esqueleto e animações

**Decisões:**

- Aumentei bastante a cabeça do Rodinha para deixá-lo mais cômico e
  reconhecível à distância, que é como o jogador vê o professor na arena.
- Criei um esqueleto em que cada peça do boneco fica presa a um osso, e
  fiz as mãos seguirem a caneta automaticamente. Assim eu animo só a caneta
  e o corpo, e as mãos nunca soltam a caneta.
- Fiz sete animações: parado (agitado, como ele é), os quatro golpes dele
  (Canetada, Reprovar, Fumaça neles e Bigodada), levar dano e desmaiar.
- Criei uma página de teste separada do jogo para ver o modelo e tocar cada
  animação, inclusive no Quest, antes de colocá-lo na batalha.

**O que aprendi:**

- Os braços curtos do estilo chibi limitam as poses: a caneta gigante só
  pode ir aonde as mãos alcançam. Medir essa distância em cada pose evitou
  mãos "flutuando" longe da caneta.
- Verificar que algo aparece na tela não basta: a página mostrava os botões
  das animações, mas elas não trocavam. Só descobri medindo a posição dos
  ossos depois de tocar cada animação.

### 01/12 — Rodinha entra na batalha

**Decisões:**

- O Rodinha agora aparece na arena com o modelo 3D no lugar da criatura
  genérica. Os outros professores continuam com a criatura até terem o modelo.
- As animações seguem a batalha: ele fica agitado esperando, faz o golpe
  quando ataca, sente o golpe quando é atingido e cai quando desmaia. Nos dois
  aparelhos da partida online, porque reaproveitei o aviso de ação do turno
  que os dois já recebiam, sem mandar nada novo pela rede.
- Aumentei o tempo que o professor desmaiado fica em campo (de 0,9 s para
  2,5 s), para dar tempo de ver a queda antes de ele voltar para a pokébola.
- Enquanto os golpes ainda são iguais para todos os professores, cada golpe
  do jogo foi ligado a uma animação do Rodinha.

**O que aprendi:**

- Antes de mudar um tempo do jogo, procurei quem dependia dele: o teste
  automático esperava exatamente o tempo antigo e passaria a falhar.
- Comparar o resultado completo do teste antes e depois da mudança deu
  segurança de que nada mais na partida tinha mudado.

### 01/12 — Golpes próprios do Rodinha com fogo e fumaça

**Decisões:**

- Cada professor agora pode ter os próprios golpes. O Rodinha ganhou
  Canetada, Bigodada, Fumaça Neles e Reprovar; Fabi e Murilo continuam com os
  golpes padrão até terem os deles.
- Mantive a força dos golpes novos igual à dos antigos (um fraco e certeiro,
  dois médios e um forte e arriscado) para não desequilibrar a batalha agora.
- Criei efeitos visuais para cada golpe, sincronizados com a animação: a bola
  de fogo sai da ponta da caneta no momento em que ele desce a caneta, a
  fumaça sai enquanto ele aponta, a onda escura sai do bigode na cabeçada e o
  "REPROVADO" aparece em cima do adversário. O adversário só reage quando o
  efeito chega nele, e o golpe que erra passa ao lado.
- Fiz os efeitos com um sistema de partículas próprio e leve, pensando no
  desempenho do Quest.

**O que aprendi:**

- Fotografar a cena de verdade revelou um bug que os testes não pegavam: o
  Rodinha às vezes aparecia gigante, porque o tamanho era calculado enquanto
  a animação de "surgir" da pokébola ainda estava no começo. O teste
  automático media no mesmo instante e por isso dava o valor "certo".

### 01/12 — Rodinha em tamanho de gente

**Decisões:**

- Aumentei o Rodinha para cerca de 1,3 m, mais ou menos a altura do peito
  do jogador, para ele ter presença na arena em VR. Fiz a altura valer por
  professor, então as criaturas genéricas continuam do tamanho de antes.
- A plaquinha com o nome, os balões de dano e a mira dos efeitos passaram a
  acompanhar a altura de cada PokeProf.

**O que aprendi:**

- Mudar o tamanho de um personagem mexe em tudo que é posicionado em
  relação a ele: os balões ficariam dentro da cabeça e os golpes acertariam
  as pernas se continuassem com alturas fixas.

### 01/12 — Murilo, o segundo professor em 3D

**Decisões:**

- Modelei o Murilo destacando o que mais o identifica: o sorriso largo com os
  olhos fechados de riso e o porte grande. Ele carrega uma pokébola e tem ao
  lado o filho com uma fantasia amarela, como o professor sugeriu.
- Os golpes dele refletem a personalidade em vez do tipo: Capturar (arremessa
  a pokébola), Senhores e Senhoritas (um grito), Risada Ensurdecedora e Peso
  na Consciência (uma nuvem preta com chuva em cima do adversário).
- Easter egg validado com o professor: o Capturar tem só 5 usos e, no último,
  ele arremessa o filho em vez da pokébola.
- Ele ficou com 1,4 m em campo, um pouco maior que o Rodinha, porque é mais
  alto na vida real.

**O que aprendi:**

- Planejar o personagem já pensando nas animações facilitou tudo depois:
  deixei o filho e a pokébola como peças separadas, então foi simples fazê-los
  sumir da mão no arremesso e voar até o adversário.

### 02/12 — Fabi completa o trio de professores em 3D

**Decisões:**

- Modelei a Fabi destacando o sorriso tranquilo, o cabelo longo e liso, os
  óculos dourados e o piercing no septo, com os bracinhos abertos como na foto
  e o cachorrinho dela ao lado.
- Os golpes dela também refletem a personalidade: Cachorrada (o cachorro corre
  até o adversário), Sayonaralho (arremessa um sushi), Raio Verde (um raio,
  ela é do tipo planta) e TDA (uma espiral roxa).
- Com ela, os três professores do jogo têm modelo, animações, golpes e efeitos
  próprios.

**O que aprendi:**

- O retorno do professor de perto foi essencial: detalhes que eu achava
  aceitáveis (o cabelo parecendo capuz, o piercing virado, o salto) só ficaram
  bons depois de comparar com fotos de referência que ele mandou.

### 04/12 — HUD que sai da frente da luta, desmaios, plano de sons e escolha do time

**Decisões:**

- Recebi o feedback de que o menu de batalha ocupava a maior parte da tela e
  tirava o foco da luta. Fiz o menu ficar compacto enquanto o turno acontece:
  somem os botões e o registro, sobra só o status e os cartões com a vida,
  menores. Quando o turno termina, o menu volta completo para a próxima
  escolha.
- Deixei o menu um pouco menor, mais para o lado e mais baixo, e passei o
  registro da batalha para o lado de fora, longe do campo.
- Coloquei os cartões dos dois PokeProfs lado a lado e tirei os textos que
  flutuavam sobre a cabeça deles (nome do golpe, dano): com os efeitos visuais
  dos golpes e a vida nos cartões, eles só poluíam o campo.
- Ajustei a Fabi: delineado mais limpo, com o "gatinho", e óculos menos
  redondos, com mais pontas.

**O que aprendi:**

- A interface precisa mudar conforme o momento do jogo: na hora de escolher,
  o menu é o foco; na hora da luta, ele deve sair da frente.

**Planejamento dos sons (próxima semana):**

- O jogo ainda é totalmente mudo. Na próxima semana o foco é o som: cada
  ação importante (pegar e arremessar a pokébola, soltar o professor,
  acertar, errar, desmaiar, vencer) precisa de um retorno sonoro, e cada
  professor vai ganhar voz e som próprios nos golpes.
- Decidi usar som espacial: em VR, ouvir o golpe vindo de onde o professor
  está ajuda a imersão tanto quanto o visual.
- Organizei por prioridade: primeiro o retorno da jogabilidade, depois a
  identidade dos professores e por último ambiência e música, para que, se
  faltar tempo, o essencial já esteja pronto.
- Só vou usar sons livres (CC0) ou feitos por mim; nada da franquia Pokémon.
- As vozes vão ser mistas: alguns golpes com gravações reais dos
  professores (com a autorização deles), que dão mais personalidade, e os
  demais com sons prontos.
- Música só no menu, em estilo cartoon. Na batalha preferi o som de uma
  torcida reagindo aos golpes: dá clima de arena sem cobrir os efeitos.
- O menu inicial vai ter controle de volume, separando música e efeitos.

**Desmaios com personalidade:**

- Cada professor agora solta o que segura ao desmaiar: o Rodinha deixa a
  caneta cair e explode em fumaça; o Murilo deixa a pokébola rolar e o filho
  corre para dar tapinhas na barriga dele; o cachorro da Fabi pula no peito
  dela e lambe o rosto. O desmaio virou um momento de recompensa para quem
  venceu e de humor para quem perdeu.
- Troquei o sushi da Fabi por hashis: no Sayonaralho ela arremessa hashis
  gigantes. Também tirei uma palavra do nome do golpe Raio Verde.
- Para caber a cena, o professor desmaiado demora mais para voltar à
  pokébola; vou conferir no Quest se o ritmo continua bom.
- Dois golpes do Murilo (a risada e o "Senhores e Senhoritas") tinham o
  mesmo efeito visual. Dei à risada um efeito próprio: as letras "HAHAHA" saem
  da boca em fila, pulando até o adversário. Como os jogadores veem o golpe
  de trás ou de frente, uma palavra só parecia parada; espalhadas pelo
  caminho, as letras mostram a risada avançando.
- Os hashis da Fabi agora voam de ponta, como dardos, em vez de girar.

**Mais professores e escolha do time (depois dos sons):**

- Vou adicionar mais 2 professores, chegando a 5. Antes de cada partida o
  jogador escolhe 3 deles; contra o computador, ele sorteia os 3 dele. Em
  J1 x J2, os dois escolhem ao mesmo tempo e a luta começa quando ambos
  confirmam.
- A escolha do time dá mais estratégia (vantagem de tipo) e rejogabilidade:
  cada partida pode ter uma combinação diferente.
- As escolhas não se excluem: os dois jogadores podem ter o mesmo professor,
  ou até o mesmo time. Assim ninguém fica sem o seu favorito.
- O time do adversário fica escondido até ele soltar cada professor, para
  manter a surpresa e a estratégia de troca.
- Não haverá tempo limite para escolher: a escolha faz parte da diversão e
  não quero pressionar quem está começando no VR.
- Os dois novos professores ainda vou definir.

### 08/12 — Validação completa no Quest 3

**Validação no headset:** testei no Meta Quest 3 todos os pontos que estavam
pendentes desde a atualização de 24/11 e os modelos 3D novos — tudo foi
aprovado em campo: partida online J1 x J2 entre PC e Quest (salas, arremessos
sincronizados e saída do adversário), tela inicial e créditos, novo posicionamento
e alcance do HUD compacto, troca gastando o turno, troca automática entre mãos e
controles, além dos três professores em 3D (Rodinha, Murilo e Fabi), seus
efeitos visuais a 7 m e as cenas de desmaio sem perda de desempenho.

**Decisões (pacote de sons e tela de teste):**

- Criei os 44 áudios do jogo de forma procedural (pokébola, menu, batalha,
  golpes e gritos dos professores, torcida e música cartoon do menu) para
  poder testar tudo sem depender de áudios da franquia Pokémon ou de terceiros.
- Montei uma página de teste dedicada (`sound-test.html`) no mesmo formato da
  página de modelos 3D: ao clicar no som de um golpe, o professor aparece no
  pedestal fazendo a animação e o áudio toca na posição 3D dele, com
  controles de volume separados para efeitos e música.

**Decisões (sons na partida):**

- Liguei os áudios à partida por eventos, com sons espaciais na posição da
  bola e do professor. A música toca só no menu; durante a luta, uso a
  torcida e reações aos golpes.
- Refiz a torcida com camadas de vozes sintéticas depois de perceber que os
  primeiros sons pareciam chiado. Também adicionei uma tela **Som** ao menu
  inicial, com volumes independentes para música e efeitos, mudo e salvamento
  das preferências no navegador.
- Mantive os áudios procedurais dos professores como provisórios, para
  substituí-los depois pelas gravações autorizadas. Não uso os sons
  individuais dos golpes padrão: o HUD só aparece depois que o jogador
  coloca um PokeProf em campo.

**O que aprendi:**

- Ter uma tela isolada para testar os sons junto da animação e do áudio 3D
  ajuda a ajustar volumes e distinguir cada golpe antes de ligar tudo na
  batalha principal.
- Esconder o HUD até o jogador escolher um PokeProf também evita oferecer
  ataques que não pertencem a nenhum professor em campo.
- A torcida precisava de vozes e reações reconhecíveis para soar como público,
  em vez de um ruído contínuo. A tela de configuração também deixa o jogador
  equilibrar a música do menu sem mudar o volume dos efeitos da partida.

**Ajuste no mesmo dia — áudio sem reprodução no navegador:**

- Descobri que o A-Frame reserva o nome `play` para o ciclo de vida do
  componente. Mudei o método de áudio para `playSound` e ajustei o teste para
  verificar que o buffer da música é solicitado depois do desbloqueio.

**O que aprendi:** interceptar um evento de áudio não garante que o som foi
carregado. Agora verifico também o carregamento do buffer; no navegador, os
arquivos responderam com sucesso e o contexto de áudio ficou ativo. Ainda
preciso confirmar a audição e o equilíbrio no Quest 3.

### 09/12 — Legendas dos controles de áudio

**Decisões:** aumentei as legendas dos níveis de música e efeitos para que
fiquem mais fáceis de ler na tela de configuração. Também ampliei os símbolos
`+` e `-` dos botões de volume, mantendo o funcionamento igual.

**O que aprendi:** em uma interface para VR, o tamanho do texto dos controles
também precisa ser considerado para leitura confortável no headset.

### 09/12 — André, tipo elétrico e seleção do time

**Decisões:**

- Modelei o André, técnico do laboratório: topete alto, cavanhaque e uma chave
  de fenda gigante. Ele é do novo tipo **Elétrico**, que vence Água e perde
  para Grama; quando entrar o quinto tipo, as vantagens vão formar um
  pentágono.
- Os golpes dele vêm de frases e jeitos do dia a dia, com as gravações que ele
  mesmo fez: o "IAI" (grito), o "Sai Cachorro" (uma onda de choque que corre
  pelo chão, efeito novo), o "Peteleco" (uma faísca rápida) e o "Que?" (pontos
  de interrogação girando na cabeça do adversário). Ele fala "Ain" quando leva
  dano. Cortei o primeiro segundo e um segundo final sem fala do áudio de
  entrada, removendo a introdução e a pausa.
- Criei a **seleção do time**: antes da partida cada jogador escolhe 3
  PokeProfs; o computador sorteia os dele; no modo online os dois escolhem ao
  mesmo tempo e a partida só começa com os dois prontos. O time do adversário
  fica escondido até cada professor sair da pokébola.

**O que aprendi:**

- Ao mudar o tipo de "cada tipo vence um" para "cada tipo vence uma lista", o
  teste de balanceamento passou a conferir todos os confrontos, o que me deu
  segurança para escolher os números do André.
- Colocar a seleção dentro da tela inicial que já existia aproveitou toda a
  interação já testada no Quest, em vez de criar outra do zero.
- Ao ouvir o grito do IAI junto da animação, percebi que o silêncio antes da
  voz o atrasava. Cortei o silêncio do início e do fim para aproximar o áudio
  do movimento do André.

### 09/12 — Remoção da plateia provisória

**Decisões:** removi os três sons de plateia e suas reações porque a qualidade
não ficou boa. Até escolher uma substituição, a partida fica sem som de fundo;
a música continua apenas no menu.

**O que aprendi:** prefiro deixar a partida sem plateia a manter uma ambiência
que incomoda. Vou procurar sons melhores antes de adicioná-los novamente.

### 09/12 — André redesenhado

**Decisões:** troquei o topete do André por um cabelo espetado inspirado no
Vegeta, com as duas entradas fundas na testa formando um "M". As entradas são
o traço que mais o identifica. Também aumentei os olhos para o estilo do
Rodinha, afinei a barba e tirei o crachá e o broche. Cortei o primeiro segundo
do áudio de entrada.

**O que aprendi:** para uma linha de cabelo com forma precisa, gerar a malha a
partir da própria linha dá uma borda lisa. Cortar uma malha pronta deixava a
borda serrilhada.

### 09/12 — Chave inglesa e tatuagem do André

**Decisões:** troquei a chave de fenda do André por uma chave inglesa e refiz a
tatuagem como um raio no antebraço, que combina com o tipo elétrico dele.
Mantive o ponto de origem da ferramenta na ponta para não precisar mexer nos
efeitos do jogo.

**O que aprendi:** montar uma ferramenta com caixas não ficou parecido com a
foto de referência. Funcionou melhor desenhar o contorno 2D da chave e
extrudá-lo com chanfro, porque é assim que a peça real é feita.

### 09/12 — Bigode do André

**Decisões:** a pedido do próprio André, tirei o cavanhaque e as laterais e
deixei só o bigode, sem ligação com o queixo, e um tufinho pequeno embaixo do
lábio.

**O que aprendi:** pelos finos ficam melhores como um traço de curva
afunilado do que como uma grade projetada no rosto, porque a borda sai lisa.

### 09/12 — Nicola, o quinto professor (tipo metal)

**Decisões:** o Nicola é calmo, muito calmo, então fiz um tanque lento com
defesa alta. Como o notebook é a arma dele, os dois golpes que faltavam viraram
"Notebookada" e "Tela Azul"; a "Imitação" é o "Senhores e Senhoritas" do
Murilo, com o mesmo efeito e o mesmo som. No desmaio, uma estátua moai cai em
cima dele e o deixa achatado. O tipo Metal vence Grama e Elétrico e perde para
Fogo e Água; deixei Fogo × Elétrico neutro para não mudar o duelo André ×
Rodinha.

**O que aprendi:** a estátua do desmaio ficou melhor como efeito do jogo do
que como peça do modelo, porque não atrapalha a medida da altura dele e cai
na posição real. E uma barba cheia ficou natural com espessura variável:
mais volume no queixo do que nas bochechas.

### 10/12 — A arena virou o Inteli

**Decisões:** troquei o campo de terra com a pokébola pintada por uma quadra
de areia cercada pela grade amarela que aparece em todo o Inteli, coloquei a
arquibancada de madeira com "FUTURO" de um lado e a fachada do prédio do
outro. Modelei tudo no Blender, mas mantive a física com caixas simples e
invisíveis no mesmo lugar, para não mexer no que já funcionava (bola fora da
arena, colisão do jogador).

**O que aprendi:** dá para modelar o cenário direto nas coordenadas do jogo e
exportar sem mover nada na cena, o que evita desencontro entre o modelo e a
física. Juntar as peças por material deixou o cenário inteiro com poucas
chamadas de desenho, o que importa no Quest. E camadas de chão muito juntas
"piscam" de longe: precisei afastá-las alguns milímetros.

**Ajustes do mesmo dia:** comparando com as fotos, corrigi a fachada (onde eu
tinha posto uma janela em grade é a porta de entrada, e embaixo dos janelões é
tudo tijolo), recriei o logo do Inteli com as bolinhas medidas na imagem
oficial, baixei a cerca para 1 m e clareei o moletom do Nicola, agora com
"KMN" amarelo no peito. Também descobri por que alguns testes automáticos
falhavam de vez em quando: o navegador de teste às vezes rodava o relógio real
junto com o simulado; desligando o real, os testes ficaram estáveis.

Por último, desenhei o pentágono de vantagens dos tipos na lateral do suporte
das pokébolas, para o jogador consultar na hora de escolher quem lançar; ele
é gerado a partir da mesma regra que o combate usa, então não fica
desatualizado. Corrigi a Tela Azul do Nicola (o notebook ficava atrás da
mão; agora ele o apoia na palma) e separei cada peça do cenário em seu
próprio arquivo do Blender. Vendo o pentágono desenhado, ficou claro que
faltava uma seta: Elétrico passou a vencer Fogo, e agora cada tipo vence dois
e perde de dois.

### 10/12 — Feedback de jogador: HUD, tutorial e escolha de golpes

**Decisões:** um colega jogou e trouxe três pontos. O menu de batalha estava
longe demais para o lado, então o trouxe para perto da frente e um pouco mais
perto da mão, mantendo o mesmo tamanho de letra e a mesma organização; o meio
do campo continua livre, e durante a luta o menu já fica compacto. Ele também
sentiu falta de explicação antes da partida: criei um "Como jogar" de quatro
páginas (objetivo, como pegar a pokébola, tipos com o pentágono e o menu de
batalha), que aparece em toda partida com um botão para pular, porque na
apresentação várias pessoas vão usar o mesmo headset. Por fim, ele percebeu que
bastava usar sempre o golpe mais forte. Entre as opções que levantei, escolhi
dar a cada professor um golpe de outro tipo: contra quem tem vantagem sobre
ele, esse golpe fraco passa a bater mais que o forte, e o botão mostra isso com
o símbolo do tipo (chama, folha, gota, raio, engrenagem, os mesmos do
pentágono) e o dano escrito com "SUPER" ou "FRACO". Na primeira versão usei só
cores, mas o próprio teste mostrou que cor sozinha não explica nada: o jogador
precisa de um símbolo e de uma palavra.

**O que aprendi:** no pentágono de tipos, para cada tipo existe exatamente um
outro que vence os dois que o derrotam, então um único golpe cobre as duas
fraquezas. Também aprendi que conforto em VR é medido em graus: o menu ia até
85° para o lado, muito além do que dá para olhar sem girar o corpo.

**Mais tarde no mesmo dia:** padronizei o tamanho das letras de todos os
painéis. Antes cada texto tinha um tamanho escolhido na hora, de quase
ilegível a enorme. Agora existe uma escala única (título, texto e texto
pequeno), medida em graus do campo de visão, então a mesma letra aparece do
mesmo tamanho no menu, que fica longe, e no HUD, que fica perto. O HUD cresceu
um pouco para caber as letras maiores. Também tirei o quadro de vantagens de
dentro do tutorial e o coloquei num painel ao lado, bem maior, que aparece de
novo na escolha do time, justamente onde o jogador precisa decidir.

**O que aprendi:** em VR o tamanho que importa é o ângulo que a letra ocupa no
olho, não o tamanho em metros; pensar assim tornou a regra simples de seguir
em qualquer painel.

### 15/12 — Falas gravadas do Murilo

**Decisões:** substituí os áudios provisórios de "Senhores e Senhoritas" e
"Risada Ensurdecedora" pelas gravações reais do Murilo, convertidas para MP3
mono com volume normalizado no mesmo padrão das falas do André. Como a Imitação
do Nicola reutiliza o áudio de "Senhores e Senhoritas", ela ganhou a voz real
junto.

**O que aprendi:** manter um catálogo único de sons facilita trocar efeitos
provisórios por gravações reais sem mexer na lógica da batalha nem repetir
arquivos entre professores que compartilham a mesma fala.

**No mesmo dia — plateia na arquibancada:** criei uma plateia diversificada
(homens, mulheres e crianças com diferentes tons de pele, cabelos, acessórios e
roupas coloridas) distribuída nos degraus da arquibancada, deixando a escada
central livre e colocando as crianças nos degraus mais baixos para não ficarem
escondidas. Em vez de usar esqueletos completos para dezenas de pessoas, separei
cada pessoa em quatro peças articuladas (corpo, cabeça e braços), mantendo o
desempenho leve para o Quest 3. A plateia tem movimentação própria durante a
luta e reage aos momentos marcantes: vibra com pulos e braços erguidos em
ataques super efetivos, leva susto quando um PokeProf desmaia e comemora sem
parar na vitória da partida.

**O que aprendi:** a primeira versão dos personagens ficou com cabelos e
proporções destoando dos professores; refazer os cabelos acompanhando o formato
da cabeça e ajustar as proporções deixou a plateia integrada ao estilo do jogo.

### 16/12 — Avatar do adversário e menus pré-partida maiores

**Decisões:** criei uma representação visual do treinador adversário do outro
lado da arena, com boné, jaqueta na cor do jogador e mochila, no mesmo estilo
da plateia. Contra o computador, o treinador faz gestos próprios para cada
momento (arremessar a pokébola, apontar dando comando no golpe, vibrar em
acerto super efetivo, lamentar quando perde um PokeProf e comemorar na vitória).
No modo de dois jogadores, cada aparelho envia a posição da cabeça, a direção
do olhar e (quando em VR) a posição das mãos cerca de dez vezes por segundo
pela conexão direta já existente, e o outro lado suaviza o movimento em tempo
real — se alguém jogar no PC, os braços ainda fazem os gestos das ações.
Também ampliei todas as telas pré-partida (menu inicial, tutorial, seleção do
time, salas e painel de tipos) para ocuparem bem mais espaço no campo de visão.

**O que aprendi:** enviar só a pose resumida (cabeça e mãos) a uma taxa baixa e
interpolar no receptor deixa o movimento do outro jogador natural sem pesar na
rede nem exigir animação esquelética pesada.

**Validação no Quest 3 e na rede:** testei o conjunto completo no headset e em
partidas de dois jogadores na rede — ficaram aprovados os menus pré-partida
maiores, o HUD de batalha com a nova escala de texto e os símbolos de tipo, o
André, o Nicola (Tela Azul e moai no desmaio), a arena com a plateia de 34
pessoas reagindo bem sem pesar no desempenho, o áudio com as falas gravadas do
Murilo e o avatar do adversário (agora também com animação de caminhada nas
pernas).

**No mesmo dia — Michele (6ª e última professora, tipo Fada) e hexágono de
vantagens:** fechei o elenco com a professora **Michele**, modelada no mesmo
estilo chibi com estatura mais baixa, cabelo loiro jogado para o lado, conjunto
vinho com listras, saia assimétrica e seu gatinho pet ao lado. Ela entrou com o
tipo **Fada** (símbolo de estrela mágica) e quatro golpes próprios com efeitos e
sons: *Gataiada* (o gatinho corre pelo campo para atacar), *Demissão* (papel de
demissão voador), *Amor de Mãe* (coração gigante brilhante) e *Correção de
Faltas* (carimbo/tela de lista de presença). Para acomodar o 6º tipo sem perder
equilíbrio, rebalanceei o sistema de vantagens de um pentágono para um
**hexágono simétrico** (Fogo, Fada, Grama, Elétrico, Água e Metal): cada tipo
vence os dois seguintes, perde para os dois anteriores e é neutro contra o
oposto — que passa a ser justamente o tipo do golpe de cobertura de cada
professor, preservando a regra de que um único golpe cobre as duas fraquezas.

**O que aprendi:** desenhar o hexágono onde cada tipo vence os dois vizinhos
seguintes permite manter todas as vantagens clássicas (Fogo > Grama > Água >
Fogo, Metal e Fogo > Fada) e ainda garante matematicamente um golpe de cobertura
único para todos os seis professores. Também troquei as fotos dos seis
professores nos cartões e na seleção de time por retratos renderizados dos
próprios bonecos 3D (deixando a identidade visual toda coesa), mantendo a foto
real do Murilo na tela de créditos.

### 17/12 — Ajuste de volume geral e revanche com nova escolha de time

**Decisões:** reduzi o ganho geral do áudio do jogo (música e efeitos) para um
nível mais confortável mesmo com os controles em 100%, e alterei o botão
**Jogar de novo** após vitória ou derrota para levar direto à tela de seleção de
professores — tanto contra o computador quanto no modo de dois jogadores online
(mantendo a sala aberta para a revanche).

**O que aprendi:** ajustar o ganho geral no canal de áudio resolve o volume
inclusive para quem já tinha as preferências salvas no headset, e reaproveitar a
tela de escolha de time na revanche deixa as partidas seguidas bem mais variadas
sem precisar recriar a sala online.

### 18/12 — Modo Espectador no J1 x J2 e materiais de apresentação

**Decisões:** adicionei a opção **Espectador** na tela de J1 x J2 para permitir
acompanhar uma partida online ao vivo a partir da arquibancada (ideal para
projetar a batalha durante a apresentação). O espectador entra com o mesmo
código de 4 dígitos, recebe os times e todas as ações da luta em tempo real sem
HUD e sem poder mexer nas pokébolas, e pode entrar ou sair no meio da partida
sem derrubar os dois jogadores. Também gerei a logo do projeto e duas fotos
promocionais dos 6 PokeProfs na arena, além de colocar a fachada do Inteli como
fundo da tela de teste de modelos.

**O que aprendi:** separar as conexões de espectadores da conexão principal do
adversário mantém o modo J1 x J2 intacto e permite sincronizar até quem entra no
meio de uma batalha já em andamento.

## Próximos passos

1. Validar a Michele (modelo, gatinho, papel de demissão, coração gigante, sons)
   e a legibilidade do hexágono de 6 tipos no Quest 3.
2. Escolher e integrar um novo som de plateia para a arena.
3. Aplicar a rodada de testes de aceitação no Quest 3 com colegas e coletar as
   respostas do questionário (imersão, conforto e compreensão dos turnos).
4. Melhorar a escolha de golpes da CPU (olhar o tipo do adversário) e avaliar
   como diferenciar melhor os golpes fortes do próprio tipo.
5. Avaliar gestos só com as mãos para resetar e andar sem controle físico.
