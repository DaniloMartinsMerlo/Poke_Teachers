// Teste de ponta a ponta: roda dentro da página real (injetado por run.sh).
// O Chrome headless não dispara requestAnimationFrame com --dump-dom, então
// os quadros são simulados chamando scene.tick() direto. O resultado vai
// para um <pre id="e2e"> com JSON, que o run.sh extrai.

const errors = [];
window.addEventListener("error", (e) => errors.push(String(e.message)));
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); origError(...a); };
let simTime = 0;
const frame = async () => { const sc = document.querySelector("a-scene"); simTime += 16; sc.tick(simTime, 16); await new Promise((r) => setTimeout(r, 0)); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const step = (t) => { let p = document.getElementById("e2e-step"); if (!p) { p = document.createElement("pre"); p.id = "e2e-step"; document.body.appendChild(p);} p.textContent += t + ";"; };
const report = (obj) => { const pre = document.createElement("pre"); pre.id = "e2e"; pre.textContent = JSON.stringify(obj); document.body.appendChild(pre); };

async function run() {
  const scene = document.querySelector("a-scene");
  step("start"); while (!scene.hasLoaded) await wait(50); step("loaded");
  // Às vezes o headless dispara o rAF mesmo assim, e o tempo real se soma ao
  // dos quadros simulados (efeitos e animações pulam etapas): desliga o loop.
  scene.renderer.setAnimationLoop(null);
  // CPU desligada: o J2 é controlado à mão até a partida completa no fim.
  const cpuEl = scene.querySelector("[cpu-player]");
  cpuEl.setAttribute("cpu-player", "enabled", false);
  for (let i = 0; i < 10; i++) await frame(); step("frames");
  const out = {};
  const gameAudio = scene.components["game-audio"];
  const sounded = [];
  const playSound = gameAudio.playSound.bind(gameAudio);
  gameAudio.playSound = (id, options) => {
    sounded.push(id);
    playSound(id, options);
  };

  // Tela inicial: o jogo começa no menu; bolas travadas, HUD escondido.
  const flow = scene.systems["game-flow"];
  const menuEl = scene.querySelector("[main-menu]");
  const hudEl = scene.querySelector("[battle-hud]");
  const menuButtons = () => [...menuEl.querySelectorAll(".menu-button")];
  const pressMenu = async (option) => { menuButtons().find((b) => b.dataset.option === option).emit("click"); await frame(); };
  menuButtons()[0].emit("mouseenter"); await frame();
  out.menuHoverSound = sounded.includes("ui-hover");
  menuButtons()[0].emit("mouseleave"); await frame();
  out.startsInMenu = flow.isMenu();
  out.menuVisible = menuEl.object3D.visible;
  out.menuHomeOptions = menuButtons().map((b) => b.dataset.option);
  out.menuMusicOnlyInMenu = [...gameAudio.desiredLoops].join() === "menu-music";
  out.menuInFrontOfPlayer = +menuEl.object3D.position.z.toFixed(2);
  out.hudHiddenInMenu = !hudEl.object3D.visible && hudEl.querySelectorAll(".hud-button").length === 0;
  await pressMenu("audio-settings");
  out.audioSettingsScreen = menuEl.dataset.screen === "audio-settings"
    && menuEl.querySelector(".audio-setting-value[data-channel='music']") !== null
    && menuEl.querySelector(".audio-setting-value[data-channel='effects']") !== null;
  await pressMenu("music-down");
  await pressMenu("effects-down");
  await pressMenu("mute-toggle");
  const savedAudioSettings = JSON.parse(localStorage.getItem("poke-teachers.audio-settings"));
  out.audioSettingsPersisted = savedAudioSettings.musicVolume === 0.9
    && savedAudioSettings.effectsVolume === 0.9
    && savedAudioSettings.muted === true;
  await pressMenu("mute-toggle");
  await pressMenu("music-up");
  await pressMenu("effects-up");
  await pressMenu("back");
  const restoredAudioSettings = JSON.parse(localStorage.getItem("poke-teachers.audio-settings"));
  out.audioSettingsRestored = restoredAudioSettings.musicVolume === 1
    && restoredAudioSettings.effectsVolume === 1
    && restoredAudioSettings.muted === false;
  // Entrar no VR: a cabeça começa na altura 0 até o headset mandar a
  // posição; o painel não pode ir para baixo do chão.
  const cam = scene.camera.el.object3D;
  const camY = cam.position.y;
  cam.position.y = 0;
  scene.emit("enter-vr");
  out.audioBufferQueuedOnUnlock = gameAudio.buffers.has("menu-music");
  for (let i = 0; i < 20; i++) await frame();
  out.menuYWhileHeadUnknown = +menuEl.object3D.position.y.toFixed(2);
  cam.position.y = 1.7;
  for (let i = 0; i < 5; i++) await frame();
  out.menuYAfterHeadTracked = +menuEl.object3D.position.y.toFixed(2);
  // O headset corrige a cabeça de novo logo depois: o painel acompanha.
  cam.position.y = 1.2;
  for (let i = 0; i < 5; i++) await frame();
  out.menuYAfterHeadCorrected = +menuEl.object3D.position.y.toFixed(2);
  // Painel abaixo do chão por qualquer motivo: volta para a frente.
  for (let i = 0; i < 200; i++) await frame(); // passa o tempo de acompanhar
  menuEl.object3D.position.y = -0.5;
  await frame();
  out.menuYRecoveredFromBelow = +menuEl.object3D.position.y.toFixed(2);
  cam.position.y = camY;
  scene.emit("exit-vr");
  for (let i = 0; i < 20; i++) await frame();
  await pressMenu("credits");
  out.creditsScreen = [menuEl.dataset.screen, menuEl.querySelector(".menu-credits-image").getAttribute("visible"),
    menuEl.querySelector(".menu-credits-image").getAttribute("src"), menuButtons().map((b) => b.dataset.option)];
  await pressMenu("back");
  // Tutorial antes da partida: Proximo percorre as páginas (a de tipos com o
  // pentágono); Voltar na 1ª sai; na última, "Comecar" segue para as salas.
  await pressMenu("vs-player");
  const tutorialTitle = () => menuEl.querySelector(".menu-subtitle").getAttribute("value");
  out.tutorialFirst = [menuEl.dataset.screen, tutorialTitle(), menuButtons().map((b) => b.dataset.option).join(",")];
  await pressMenu("back");
  out.tutorialBackToHome = menuEl.dataset.screen;
  await pressMenu("vs-player");
  const tutorialSeen = [];
  while (menuEl.dataset.screen === "tutorial") {
    tutorialSeen.push(`${tutorialTitle()}${menuEl.querySelector(".menu-chart-panel").getAttribute("visible") ? " +chart" : ""}`);
    await pressMenu("next");
  }
  out.tutorialPages = tutorialSeen;
  out.versusScreen = [menuEl.dataset.screen, menuButtons().map((b) => `${b.dataset.option}:${b.dataset.soon}`)];

  // Salas J1 x J2 com um transporte falso (sem internet): o teste faz o
  // papel do outro aparelho.
  class FakeTransport {
    constructor() { this.listeners = new Map(); this.sent = []; FakeTransport.last = this; }
    on(e, fn) { if (!this.listeners.has(e)) this.listeners.set(e, []); this.listeners.get(e).push(fn); }
    emit(e, d) { (this.listeners.get(e) || []).forEach((fn) => fn(d)); }
    host(code) { this.hostCode = code; return Promise.resolve(); }
    join(code) {
      this.joinCode = code;
      const fail = (c) => Promise.reject(Object.assign(new Error(c), { code: c }));
      if (code === "0000") return fail("not-found");
      if (code === "1111") return fail("full");
      return Promise.resolve().then(() => this.emit("connected"));
    }
    send(m) { this.sent.push({ v: 1, ...m }); return true; }
    close() { this.closed = true; }
  }
  const net = scene.systems.network;
  net.TransportClass = FakeTransport;
  const menuStatus = () => menuEl.querySelector(".menu-status").getAttribute("value");
  const roomCodeText = () => menuEl.querySelector(".menu-room-code").getAttribute("value");
  const settle = async () => { for (let i = 0; i < 3; i++) await frame(); };
  // Anfitrião: cria a sala, mostra o código, o J2 chega, trocam hello.
  await pressMenu("create-room"); await settle();
  const hostT = FakeTransport.last;
  out.hosting = [menuEl.dataset.screen, roomCodeText(), menuStatus(), net.state];
  out.hostingCodeShown = roomCodeText().replace(/ /g, "") === hostT.hostCode;
  hostT.emit("connected"); await settle();
  out.hostSentHello = hostT.sent.some((m) => m.type === "hello" && m.role === "host");
  hostT.emit("message", { v: 1, type: "hello", role: "guest" }); await settle();
  // Conectados: os dois escolhem o time (tela "team"); a partida só abre com os dois.
  out.hostTeamScreen = [menuEl.dataset.screen, flow.mode];
  const pickTeam = async (names) => { for (const n of names) await pressMenu(`pick-${n}`); };
  await pickTeam(["Fabi", "Murilo"]);
  out.teamConfirmLockedWith2 = menuButtons().find((b) => b.dataset.option === "confirm-team")?.dataset.soon;
  await pickTeam(["Rodinha"]);
  await pressMenu("confirm-team"); await settle();
  out.hostWaitsGuestTeam = [menuEl.dataset.screen, flow.mode, menuStatus()];
  hostT.emit("message", { v: 1, type: "team", team: ["Rodinha", "Murilo", "Fabi"] }); await settle();
  const teamsMsg = hostT.sent.find((m) => m.type === "teams");
  out.hostSentTeams = teamsMsg ? [teamsMsg.p1.join(","), teamsMsg.p2.join(",")] : null;
  out.hostMatch = [flow.mode, flow.opponent, flow.role, net.state, menuEl.object3D.visible];
  out.hudHiddenUntilOwnPokeprof = !hudEl.object3D.visible
    && hudEl.querySelectorAll(".hud-button").length === 0;
  out.cpuIdleInOnlineMatch = cpuEl.dataset.cpuState;
  // Anfitrião (J1) escolhe primeiro e o convidado (J2) escolhe por último:
  // o `choose` do J2 precisa disparar e enviar `turnStarted` ao J2 (sem
  // engolir o evento por `applyingRemote`), senão o HUD do J2 fica travado.
  const hostP1Ball = scene.querySelector('[pokeprof][data-player="p1"]');
  const hostP2Ball = scene.querySelector('[pokeprof][data-player="p2"]');
  hostP1Ball.components["pokemon-release"].releaseAt({ x: 0, y: 0.088, z: 4 });
  await settle();
  out.hudVisibleWithOwnPokeprof = hudEl.object3D.visible
    && hudEl.querySelectorAll(".hud-button").length > 0;
  hudEl.querySelector('.hud-button[data-option="attack"]').emit("click");
  await frame();
  const displayedAttacks = [...hudEl.querySelectorAll(".hud-button")].map((button) => button.dataset.option);
  out.hudShowsOwnAttacksOnly = displayedAttacks.includes("sayonaralho")
    && !displayedAttacks.some((id) => ["prova-surpresa", "chamada-oral", "trabalho-em-grupo", "reprovacao"].includes(id));
  hostP1Ball.components["pokemon-release"].recall(false);
  await settle();
  out.hudHiddenAfterOwnRecall = !hudEl.object3D.visible
    && hudEl.querySelectorAll(".hud-button").length === 0;
  hostP1Ball.components["pokemon-release"].releaseAt({ x: 0, y: 0.088, z: 4 });
  hostP2Ball.components["pokemon-release"].releaseAt({ x: 0, y: 0.088, z: -4 });
  await settle();
  scene.systems.battle.choose("p1", { kind: "attack", id: "sayonaralho" }); // J1 = Fabi
  hostT.emit("message", { v: 1, type: "choose", kind: "attack", id: "bigodada" });
  await frame();
  out.hostSentTurnStartedWhenGuestChoseSecond = hostT.sent.some((m) => m.type === "turnStarted");
  // O J2 sai: volta ao menu com o aviso.
  hostT.emit("closed"); await settle();
  out.lostBackToMenu = [flow.isMenu(), menuEl.dataset.screen, menuStatus(), net.state];
  // Cancelar a sala antes de alguém entrar.
  await pressMenu("vs-player"); await pressMenu("skip"); await pressMenu("create-room"); await settle();
  await pressMenu("back"); await settle();
  out.cancelHosting = [menuEl.dataset.screen, net.state, FakeTransport.last.closed === true];
  // Convidado: teclado numérico, erros e entrada.
  await pressMenu("join-room");
  out.joinScreen = [menuEl.dataset.screen, menuButtons().map((b) => b.dataset.option).join(","), roomCodeText()];
  const typeCode = async (digits) => { for (const d of digits) await pressMenu(d); };
  await pressMenu("enter");
  out.joinEmptyCode = menuStatus();
  await typeCode("00000");
  out.joinTyped = roomCodeText();
  await pressMenu("enter"); await settle();
  out.joinNotFound = [menuStatus(), net.state];
  for (let i = 0; i < 4; i++) await pressMenu("delete");
  out.joinAfterDelete = roomCodeText();
  await typeCode("1111"); await pressMenu("enter"); await settle();
  out.joinFull = menuStatus();
  for (let i = 0; i < 4; i++) await pressMenu("delete");
  await typeCode("4827"); await pressMenu("enter"); await settle();
  // Outro aparelho com versão diferente do jogo.
  FakeTransport.last.emit("message", { v: 2, type: "hello", role: "host" }); await settle();
  out.joinVersionMismatch = [menuStatus(), net.state, flow.isMenu()];
  await pressMenu("enter"); await settle();
  const guestT = FakeTransport.last;
  out.guestJoinedCode = guestT.joinCode;
  guestT.emit("message", { v: 1, type: "hello", role: "host" }); await settle();
  out.guestTeamScreen = [menuEl.dataset.screen, flow.mode];
  await pickTeam(["Rodinha", "Murilo", "Fabi"]);
  await pressMenu("confirm-team"); await settle();
  const guestTeamMsg = guestT.sent.find((m) => m.type === "team");
  out.guestSentTeam = guestTeamMsg?.team.join(",") ?? null;
  out.guestWaitsHost = [flow.mode, menuStatus()];
  guestT.emit("message", { v: 1, type: "teams", p1: ["Fabi", "Murilo", "Rodinha"], p2: ["Rodinha", "Murilo", "Fabi"] }); await settle();
  out.guestMatch = [flow.mode, flow.opponent, flow.role, net.state];
  const rigEl = document.querySelector("#camera-rig");
  out.guestSpawn = [
    +rigEl.object3D.position.z.toFixed(2),
    +rigEl.object3D.rotation.y.toFixed(2),
    hudEl.getAttribute("battle-hud").player,
    hudEl.querySelector("a-text").getAttribute("value"),
  ];
  // Sincronização J1 x J2 (etapa 4): no convidado (J2), o anfitrião solta
  // os PokeProfs, resolve o turno e anuncia o fim de jogo; no anfitrião
  // (J1), o `remote-player` recebe as escolhas do J2.
  const p1Balls = [...scene.querySelectorAll('[pokeprof][data-player="p1"]')];
  const p2Balls = [...scene.querySelectorAll('[pokeprof][data-player="p2"]')];
  out.guestBallsLocked = [
    p1Balls.every((b) => b.hasAttribute("data-no-grab")),
    p2Balls.every((b) => !b.hasAttribute("data-no-grab")),
  ];
  guestT.emit("message", { v: 1, type: "released", player: "p1", ball: 0, pos: { x: 0, y: 0.088, z: 4 } });
  guestT.emit("message", { v: 1, type: "released", player: "p2", ball: 0, pos: { x: 0, y: 0.088, z: -4 } });
  await settle();
  out.guestBothReleased = [
    Boolean(scene.systems.battle.activeBall("p1")),
    Boolean(scene.systems.battle.activeBall("p2")),
  ];
  // J2 escolhe ataque no próprio HUD: envia `choose` ao J1, mas NÃO
  // começa a resolver o turno sozinho.
  const guestHudBtns = () => [...hudEl.querySelectorAll(".hud-button")];
  guestHudBtns().find((b) => b.dataset.option === "attack").emit("click"); await frame();
  guestHudBtns().find((b) => b.dataset.option === "bigodada").emit("click"); await frame();
  out.guestSentChoose = guestT.sent.some((m) => m.type === "choose" && m.kind === "attack" && m.id === "bigodada");
  out.guestWaitsHostTurn = !scene.systems.battle.isResolving();
  // O anfitrião manda o turno: J2 aplica o dano sem sortear de novo.
  guestT.emit("message", { v: 1, type: "turnStarted", order: ["p2", "p1"] }); await frame();
  out.guestResolvingFromHost = scene.systems.battle.isResolving();
  guestT.emit("message", {
    v: 1, type: "turnAction", kind: "attack", player: "p2", target: "p1",
    id: "bigodada", label: "Bigodada", actorName: "Rodinha", targetName: "Fabi",
    damage: 25, missed: false, fainted: false, multiplier: 1.5, ppLeft: 14,
  });
  await frame();
  out.guestAppliedHostAction = [
    p1Balls[0].components.pokeprof.prof.hp,
    p2Balls[0].components.pokeprof.prof.ppLeft({ id: "bigodada", pp: 15 }),
  ];
  guestT.emit("message", { v: 1, type: "turnResolved" }); await frame();
  out.guestTurnResolved = !scene.systems.battle.isResolving();
  guestT.emit("message", { v: 1, type: "gameOver", winner: "p2", loser: "p1" }); await frame();
  out.guestGameOver = [hudEl.dataset.page, hudEl.querySelector(".hud-result")?.getAttribute("value")];
  guestHudBtns().find((b) => b.dataset.option === "playagain").emit("click"); await frame();
  out.guestSentPlayAgain = guestT.sent.some((m) => m.type === "playAgain");
  guestT.emit("message", { v: 1, type: "reset" }); await settle();
  out.guestResetFromHost = !scene.systems.battle.isGameOver()
    && p1Balls[0].components.pokeprof.prof.hp === p1Balls[0].components.pokeprof.prof.maxHp()
    && menuEl.dataset.screen === "team"
    && net.state === "ready";
  // Mensagens da partida (etapa 4) chegam como NETWORK_MESSAGE.
  let netMessage = null;
  scene.addEventListener("networkmessage", (e) => { netMessage = e.detail; }, { once: true });
  guestT.emit("message", { v: 1, type: "turnAction", n: 1 }); await frame();
  out.gameMessageForwarded = netMessage?.type;
  // Voltar ao menu (botão "Menu") encerra a conexão e avisa o outro.
  flow.openMenu(); await settle();
  out.menuLeavesRoom = [net.state, guestT.sent.some((m) => m.type === "bye"), guestT.closed === true];
  // Modo Espectador no J1 x J2: entra com o código, posiciona na arquibancada,
  // sem HUD e com todas as bolas travadas, recebendo times e solturas do anfitrião.
  menuEl.components["main-menu"].showScreen("versus"); await frame();
  await pressMenu("spectate-room");
  await typeCode("4827");
  await pressMenu("enter"); await settle();
  const specT = FakeTransport.last;
  specT.emit("message", { v: 1, type: "hello", role: "host" }); await settle();
  specT.emit("message", { v: 1, type: "teams", p1: ["Fabi", "Murilo", "Rodinha"], p2: ["Michele", "Andre", "Nicola"] }); await frame();
  specT.emit("message", { v: 1, type: "released", player: "p1", ball: 0, pos: { x: 0, y: 0.088, z: 3 } }); await settle();
  const oppSpec = document.querySelector("[opponent-avatar]")?.components["opponent-avatar"];
  out.spectatorMode = {
    isSpectator: flow.isSpectator(),
    spawnX: +rigEl.object3D.position.x.toFixed(1),
    spawnY: +rigEl.object3D.position.y.toFixed(1),
    hudHidden: !hudEl.object3D.visible,
    allBallsLocked: [...p1Balls, ...p2Balls].every((b) => b.getAttribute("data-no-grab") === "true"),
    seesReleased: document.querySelectorAll(".released-pokemon").length === 1,
    seesBothTrainers: Boolean(oppSpec?.avatars?.p1?.root.visible && oppSpec?.avatars?.p2?.root.visible),
  };
  flow.openMenu(); await settle();
  menuEl.components["main-menu"].showScreen("home"); await frame();
  await pressMenu("vs-cpu");
  out.tutorialBeforeCpu = menuEl.dataset.screen;
  await pressMenu("skip");
  out.cpuTeamScreen = [menuEl.dataset.screen, flow.mode, menuButtons().filter((b) => b.dataset.option.startsWith("pick-")).length];
  out.teamChartShown = menuEl.querySelector(".menu-chart-panel").getAttribute("visible");
  scene.systems.team.cpuTeamOverride = ["Rodinha", "Murilo", "Fabi"];
  await pickTeam(["Fabi", "Murilo", "Rodinha"]);
  await pressMenu("confirm-team"); await settle();
  scene.systems.team.cpuTeamOverride = null;
  const rackNames = (p) => [...scene.querySelectorAll(`[pokeprof][data-player="${p}"]`)].map((b) => b.getAttribute("pokeprof").name);
  out.cpuTeamsApplied = [rackNames("p1").join(","), rackNames("p2").join(",")];
  out.opponentBallsHidden = [...scene.querySelectorAll('[pokeprof][data-player="p2"]')].every((b) => !b.components["pokemon-preview"]);
  out.ownBallsPreview = [...scene.querySelectorAll('[pokeprof][data-player="p1"]')].every((b) => b.components["pokemon-preview"]);
  out.matchStarted = [flow.mode, flow.opponent];
  out.matchHasNoCrowdLoop = gameAudio.desiredLoops.size === 0
    && !gameAudio.loops.has("menu-music");
  out.menuHiddenInMatch = !menuEl.object3D.visible && menuButtons().length === 0;
  out.hudHiddenBeforePokeprof = !hudEl.object3D.visible && hudEl.querySelectorAll(".hud-button").length === 0;
  const balls = [...document.querySelectorAll(".grabbable")];
  out.balls = balls.map((b) => b.object3D.position.toArray().map((n) => +n.toFixed(2)));
  out.obstacles = document.querySelectorAll(".player-obstacle").length;
  const rig = document.querySelector("#camera-rig");
  out.rects = rig.components["player-collision"].rects.length;

  const head = () => scene.camera.getWorldPosition(new THREE.Vector3());
  // teclado (wasd): anda 5 cm por quadro em direção à mureta direita
  for (let i = 0; i < 200; i++) { rig.object3D.position.x += 0.05; await frame(); }
  out.walkRightHeadX = +head().x.toFixed(3);
  for (let i = 0; i < 200; i++) { rig.object3D.position.z += 0.05; await frame(); }
  out.walkCornerHead = [+head().x.toFixed(3), +head().z.toFixed(3)];
  rig.object3D.position.set(0, 0, 0); await frame(); await frame();
  // analógico via player-rig, com um passo enorme de 1 m
  rig.object3D.position.set(-6.5, 0, 0); await frame();
  rig.components["player-rig"].translate(new THREE.Vector3(-1, 0, 0));
  out.bigStepLeftX = +rig.object3D.position.x.toFixed(3);
  // voando por cima da mureta não há colisão
  rig.object3D.position.set(0, 1.5, -9.5); await frame();
  for (let i = 0; i < 40; i++) { rig.object3D.position.z -= 0.05; await frame(); }
  out.flyOverZ = +rig.object3D.position.z.toFixed(2);
  rig.object3D.position.set(0, 0, 7); await frame();

  const tc = scene.systems["tracked-controls"];
  const mode = scene.systems["input-mode"];
  tc.controllers = [
    { handedness: "left", hand: {}, profiles: ["generic-hand"] },
    { handedness: "right", hand: null, profiles: ["oculus-touch-v3"] },
  ];
  mode.refresh();
  out.modes = { ...mode.modes };
  const [leftCtrl, rightCtrl] = document.querySelectorAll("[player-controller]");
  const [leftHand] = document.querySelectorAll("[player-hand]");
  out.leftLaserVisible = leftCtrl.object3D.visible;
  out.rightLaserVisible = rightCtrl.object3D.visible;

  rig.object3D.updateMatrixWorld(true);
  const rigInv = rig.object3D.matrixWorld.clone().invert();
  const ball0 = balls[0];
  const ballWorld = ball0.object3D.getWorldPosition(new THREE.Vector3());
  leftCtrl.object3D.position.copy(ballWorld.clone().applyMatrix4(rigInv)); await frame();
  leftCtrl.emit("triggerdown");
  out.leakedTriggerGrabbed = ball0.hasAttribute("data-held");

  leftHand.emit("pinchstarted", { position: ballWorld.clone().applyMatrix4(rigInv) });
  out.pinchGrabbed = ball0.hasAttribute("data-held");
  leftHand.emit("pinchmoved", { position: ballWorld.clone().add(new THREE.Vector3(0, 0.3, 0)).applyMatrix4(rigInv) });
  await frame();
  out.pinchMovedY = +ball0.object3D.position.y.toFixed(2);
  leftHand.emit("pinchended", {});
  out.pinchReleased = !ball0.hasAttribute("data-held");

  const ball2 = balls[2];
  const b2 = ball2.object3D.getWorldPosition(new THREE.Vector3());
  rightCtrl.object3D.position.copy(b2.clone().applyMatrix4(rigInv)); await frame();
  rightCtrl.emit("triggerdown");
  out.controllerGrabbed = ball2.hasAttribute("data-held");
  tc.controllers = [{ handedness: "right", hand: {}, profiles: ["generic-hand"] }];
  mode.refresh();
  out.releasedOnModeSwitch = !ball2.hasAttribute("data-held");
  out.rightLaserVisibleAfter = rightCtrl.object3D.visible;

  tc.controllers = [{ handedness: "right", hand: null, profiles: ["oculus-touch-v3"] }];
  mode.refresh();
  for (let i = 0; i < 40; i++) await frame();
  out.beforeReset = balls.map((b) => b.object3D.position.toArray().map((n) => +n.toFixed(2)));
  rightCtrl.emit("bbuttondown"); await frame();
  out.afterReset = balls.map((b) => b.object3D.position.toArray().map((n) => +n.toFixed(2)));
  out.resetButtonGone = !document.querySelector("[reset-button], .reset-button");
  out.texts = [...document.querySelectorAll("a-text")].map((t) => t.getAttribute("value"));

  // Prévia do professor: aparece ao apontar, some ao parar de apontar.
  out.ballCount = balls.length;
  out.previews = balls.map((b) => b.getAttribute("pokemon-preview")?.name || null);
  const cursor = document.getElementById("mouse-cursor");
  const card = () => balls[0].components["pokemon-preview"].card.object3D;
  balls[0].emit("raycaster-intersected", { el: cursor }); await frame();
  out.previewShownOnHover = card().visible;
  out.previewAboveBall = +(card().position.y - balls[0].object3D.position.y).toFixed(2);
  balls[0].emit("raycaster-intersected-cleared", { el: cursor }); await frame();
  out.previewHiddenAfter = !card().visible;

  // Pouso: arremesso para frente; depois de cair a bola para logo.
  const body = balls[1].components["physics-body"];
  body.body.position.set(0, 1.5, 6); body.stop(); body.takeOff();
  body.body.velocity.set(0, 2, -6); body.body.wakeUp();
  const zAt = [];
  for (let i = 0; i < 200; i++) { await frame(); if (i === 60 || i === 199) zAt.push(+body.body.position.z.toFixed(2)); }
  out.landed = body.landed;
  out.rollAfterLandingM = +Math.abs(zAt[1] - zAt[0]).toFixed(2);
  // Pokémon: sai ao cair no chão, volta ao resetar.
  out.pokemonReleased = document.querySelectorAll(".released-pokemon").length;
  out.pokemonOnFloorY = +(document.querySelector(".released-pokemon")?.object3D.position.y ?? -1).toFixed(2);
  // Bola do jogador (z > 0): pokémon de costas para ele, olhando para -z.
  const released = document.querySelector(".released-pokemon")?.object3D;
  out.pokemonFacesOpponent = released ? new THREE.Vector3(0, 0, 1).applyQuaternion(released.quaternion).z < -0.9 : false;
  out.ballsOnRackReleasedNothing = document.querySelectorAll(".released-pokemon").length === 1;
  body.reset(); await frame();
  out.pokemonRecalled = document.querySelectorAll(".released-pokemon").length === 0;

  // Carretilha: controle segura a bola e o analógico para frente afasta.
  const reelBall = balls[3];
  const rb = reelBall.components["physics-body"];
  rb.reset(); await frame();
  tc.controllers = [{ handedness: "right", hand: null, profiles: ["oculus-touch-v3"] }];
  mode.refresh();
  rig.object3D.updateMatrixWorld(true);
  const rbWorld = reelBall.object3D.getWorldPosition(new THREE.Vector3());
  rightCtrl.object3D.position.copy(rbWorld.clone().applyMatrix4(rig.object3D.matrixWorld.clone().invert())); await frame();
  rightCtrl.emit("triggerdown");
  out.reelGrabbed = reelBall.hasAttribute("data-held");
  const d0 = reelBall.object3D.position.length();
  const rigBefore = rig.object3D.position.clone();
  rightCtrl.emit("thumbstickmoved", { x: 0, y: -1 });
  for (let i = 0; i < 30; i++) await frame();
  out.reelPushedM = +(reelBall.object3D.position.length() - d0).toFixed(2);
  out.rigStillWhileReeling = rig.object3D.position.distanceTo(rigBefore) < 1e-6;
  rightCtrl.emit("thumbstickmoved", { x: 0, y: 1 });
  for (let i = 0; i < 60; i++) await frame();
  out.reelPulledToMin = +reelBall.object3D.position.length().toFixed(2);
  rightCtrl.emit("thumbstickmoved", { x: 0, y: 0 });
  // Laser inclinado (como no Quest): a bola anda reta, paralela ao laser.
  rightCtrl.setAttribute("raycaster", { origin: { x: 0, y: 0.005, z: -0.02 }, direction: { x: 0, y: -0.6, z: -0.8 } });
  const lp0 = reelBall.object3D.position.clone();
  rightCtrl.emit("thumbstickmoved", { x: 0, y: -1 });
  for (let i = 0; i < 20; i++) await frame();
  rightCtrl.emit("thumbstickmoved", { x: 0, y: 0 });
  const moved = reelBall.object3D.position.clone().sub(lp0).normalize();
  out.reelParallelToLaser = +moved.dot(new THREE.Vector3(0, -0.6, -0.8)).toFixed(3);
  rightCtrl.setAttribute("raycaster", { origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: -1 } });

  // Bola segurada não atravessa o chão nem a mureta (testado no meio do
  // campo, longe dos suportes; controle no espaço do rig, em z = 7).
  const ctrlHome = rightCtrl.object3D.position.clone();
  const ballWorld3 = () => reelBall.object3D.getWorldPosition(new THREE.Vector3());
  const moveCtrl = async (x, y, z, frames = 3) => {
    rightCtrl.object3D.position.set(x, y, z);
    for (let i = 0; i < frames; i++) await frame();
  };
  await moveCtrl(ctrlHome.x, 2.5, ctrlHome.z);
  await moveCtrl(3, 2.5, -10);
  reelBall.object3D.position.set(0, 0, -0.3);
  await moveCtrl(3, 1, -10);
  out.heldBallFollowsHand = +ballWorld3().distanceTo(new THREE.Vector3(3, 1, -3.3)).toFixed(3);
  await moveCtrl(3, -1, -10);
  out.heldBallAboveGroundY = +ballWorld3().y.toFixed(3);
  await moveCtrl(3, 0.4, -10);
  await moveCtrl(9, 0.4, -10);
  out.heldBallInsideWallX = +ballWorld3().x.toFixed(3);
  await moveCtrl(3, 0.4, -10);
  // Voltou para a "pegada" original (30 cm à frente do controle).
  out.heldBallBackInHandM = +reelBall.object3D.position.distanceTo(new THREE.Vector3(0, 0, -0.3)).toFixed(3);
  await moveCtrl(ctrlHome.x, 2.5, -10);
  await moveCtrl(ctrlHome.x, 2.5, ctrlHome.z);
  await moveCtrl(ctrlHome.x, ctrlHome.y, ctrlHome.z, 1);

  // Encaixe: soltar perto do encaixe (livre) trava a bola nele.
  const slot = scene.querySelector("[ball-rack]").components["ball-rack"].slots[0];
  const snapBall = balls[1];
  rightCtrl.emit("triggerup");
  tc.controllers = [{ handedness: "left", hand: {}, profiles: ["generic-hand"] }];
  mode.refresh();
  // balls[0] ocupa o encaixe 0: tira ela de lá antes.
  balls[0].components["physics-body"].body.position.set(3, 0.1, 0); await frame();
  leftHand.emit("pinchstarted", { position: snapBall.object3D.getWorldPosition(new THREE.Vector3()).applyMatrix4(rigInv) });
  out.snapGrabbed = snapBall.hasAttribute("data-held");
  leftHand.emit("pinchmoved", { position: slot.clone().add(new THREE.Vector3(0.12, 0.1, 0.05)).applyMatrix4(rigInv) });
  await frame();
  out.slotHighlighted = scene.querySelector("[ball-rack]").components["ball-rack"].markers[0].dataset.active === "true";
  // Pentágono de vantagens na lateral do suporte: uma seta por vantagem de tipo.
  const chart = scene.querySelector("[ball-rack] [type-chart]")?.components["type-chart"];
  out.typeChartArrows = chart?.arrows.length ?? null;
  out.typeChartTextured = !!chart?.el.getObject3D("mesh")?.material.map;
  leftHand.emit("pinchended", {});
  for (let i = 0; i < 60; i++) await frame();
  out.snappedOffsetM = +snapBall.object3D.position.distanceTo(slot).toFixed(3);

  // HUD de batalha: acompanha o jogador e navega entre páginas.
  scene.emit("gamereset"); await frame(); await frame();
  const hud = scene.querySelector("[battle-hud]");
  const hudTestBall = scene.querySelector('[pokeprof][data-player="p1"]');
  hudTestBall.components["pokemon-release"].releaseAt({ x: 0, y: 0.088, z: 4 });
  await settle();
  const hudButtons = () => [...hud.querySelectorAll(".hud-button")];
  const press = async (option) => { hudButtons().find((b) => b.dataset.option === option).emit("click"); await frame(); };
  out.hudMainOptions = hudButtons().map((b) => b.dataset.option);
  // Grade 2x2: duas colunas (x) e duas linhas (y) distintas.
  const coords = (axis) => new Set(hudButtons().map((b) => +b.object3D.position[axis].toFixed(3))).size;
  out.hudGrid2x2 = [coords("x"), coords("y")];
  const hudPlane = () => hud.querySelector("a-plane").getAttribute("height");
  out.hudMainPanelHeight = +(+hudPlane()).toFixed(3);
  const hudBefore = hud.object3D.getWorldPosition(new THREE.Vector3());
  rig.object3D.position.x += 2; for (let i = 0; i < 3; i++) await frame();
  out.hudFollowedM = +(hud.object3D.getWorldPosition(new THREE.Vector3()).x - hudBefore.x).toFixed(2);
  rig.object3D.position.x -= 2; await frame();
  const headNow = head();
  const toHud = hud.object3D.getWorldPosition(new THREE.Vector3()).sub(headNow);
  const fwd = scene.camera.getWorldDirection(new THREE.Vector3());
  // Esquerda = produto vetorial (frente × cima) negativo.
  out.hudOnLeft = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).dot(toHud) < 0;
  // Segue o corpo, não a cabeça: virar a cabeça 50° não mexe o HUD.
  const look = scene.camera.el.components["look-controls"];
  const hudWorld = () => hud.object3D.getWorldPosition(new THREE.Vector3());
  const restPos = hudWorld();
  look.yawObject.rotation.y = 0.87;
  for (let i = 0; i < 30; i++) await frame();
  out.hudStillWhenHeadTurns = +hudWorld().distanceTo(restPos).toFixed(3);
  // Inclinar a cabeça 20 cm (alcançar um botão) também não.
  scene.camera.el.object3D.position.x -= 0.2;
  for (let i = 0; i < 5; i++) await frame();
  out.hudStillWhenLeaning = +hudWorld().distanceTo(restPos).toFixed(3);
  scene.camera.el.object3D.position.x += 0.2;
  // Girar o corpo (cabeça virada para trás por mais de 1,2 s) traz o HUD.
  look.yawObject.rotation.y = Math.PI;
  for (let i = 0; i < 160; i++) await frame();
  const hudDir = hudWorld().sub(head()).setY(0).normalize();
  const backDir = new THREE.Vector3(0, 0, 1);
  out.hudRecenteredAfterBodyTurn = hudDir.dot(backDir) > 0.5;
  look.yawObject.rotation.y = 0;
  for (let i = 0; i < 160; i++) await frame();
  // Teclado (W): segue para onde a câmera olha (girando 180° com o mouse,
  // apertar W anda para +z, e não para trás em -z).
  const zBeforeW = rig.object3D.position.z;
  look.yawObject.rotation.y = Math.PI;
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
  for (let i = 0; i < 10; i++) await frame();
  window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW" }));
  out.wasdFollowsCameraLook = rig.object3D.position.z > zBeforeW + 0.2;
  rig.object3D.position.z = zBeforeW;
  look.yawObject.rotation.y = 0;
  await frame();
  await press("attack");
  out.hudAttackPage = [hud.dataset.page, hudButtons().length];
  out.hudBackBelowGrid = [coords("x"), coords("y")];
  out.hudAttackPanelHeight = +(+hudPlane()).toFixed(3);
  await press("back");
  await press("powerup");
  out.hudPowerupPage = [hud.dataset.page, hudButtons().length];
  await press("feriado");
  out.hudBackToMainAfterChoice = hud.dataset.page;
  await press("giveup");
  out.hudGiveUpReturnsToMenu = flow.isMenu();
  flow.startMatch("cpu");
  await frame();

  // Um pokémon por jogador; distinção por dono; trocar traz a bola de volta.
  const rackOf = (p) => scene.querySelector(`[ball-rack*="${p}"]`).components["ball-rack"];
  const p1Rack = rackOf("p1");
  const p2Rack = rackOf("p2");
  const drop = async (ball, x, z) => {
    const b = ball.components["physics-body"];
    b.body.position.set(x, 0.4, z); b.stop(); b.takeOff(); b.body.wakeUp();
    for (let i = 0; i < 40; i++) await frame();
  };
  const pokemonsOf = (p) => document.querySelectorAll(`.released-pokemon[data-player="${p}"]`).length;
  await drop(p1Rack.balls[0], 0, 4);
  out.p1FirstReleased = pokemonsOf("p1");
  // Em campo: cartão acima do HUD; a prévia na bola não aparece mais.
  const fieldCard = () => hud.querySelector(".hud-field-card-mine");
  const opponentCard = () => hud.querySelector(".hud-field-card-opponent");
  out.hudFieldCardShown = !!fieldCard();
  // Com o PokeProf em campo o HUD tem botões, e o raio do mouse os enxerga.
  // O raycaster só atualiza a lista no tock (quadro desenhado), que o quadro
  // simulado não chama: atualiza aqui.
  for (let i = 0; i < 3; i++) await frame();
  cursor.components.raycaster.refreshObjects();
  out.hudPointableByMouse = cursor.components.raycaster.objects.some((o) => o.el?.classList.contains("hud-button"));
  out.hudFieldCardAbovePanel = fieldCard()
    ? fieldCard().object3D.position.y > hud.querySelector("a-plane").getAttribute("height") / 2
    : false;
  const p1Ball = p1Rack.balls[0];
  p1Ball.emit("raycaster-intersected", { el: cursor }); await frame();
  out.previewHiddenWhileOnField = !p1Ball.components["pokemon-preview"].card.object3D.visible;
  p1Ball.components.pokeprof.damage(25); await frame();
  out.hudFieldCardHp = fieldCard()?.querySelector(".hp-text").getAttribute("value");
  out.hudFieldCardY = fieldCard()?.object3D.position.y;
  out.ownerMarked = !!document.querySelector('.released-pokemon[data-player="p1"] .owner-ring');
  await drop(p1Rack.balls[1], 1, 4);
  out.p1SecondBlocked = pokemonsOf("p1");
  out.hudBlockedMsg = hud.querySelector(".hud-status").getAttribute("value");
  out.secondBallReturning = p1Rack.balls[1].hasAttribute("data-returning");
  for (let i = 0; i < 90; i++) await frame();
  out.secondBallBackInSlotM = +p1Rack.balls[1].object3D.position.distanceTo(p1Rack.slots[1]).toFixed(3);
  await drop(p2Rack.balls[0], 0, -4);
  out.p2Released = pokemonsOf("p2");
  // Rodinha (J2) com o modelo 3D animado (config/teacher-models.js).
  const rodinhaModel = () => [...document.querySelectorAll(".released-pokemon")]
    .map((c) => c.firstChild?.components["teacher-model"]).find((m) => m?.data.name === "Rodinha");
  for (let i = 0; i < 100 && !rodinhaModel()?.mixer; i++) await new Promise((r) => setTimeout(r, 50));
  await frame();
  const rodinhaPlayer = rodinhaModel()?.data.player ?? null;
  out.fieldNames = [p1Rack.balls[0], p2Rack.balls[0]].map((b) => b.components["pokemon-release"].data.name);
  out.rodinhaUsesModel = rodinhaPlayer;
  out.genericStillForOthers = [...document.querySelectorAll(".released-pokemon")]
    .filter((c) => c.firstChild?.components["generic-pokemon"]).length;
  out.rodinhaModelLoaded = !!rodinhaModel()?.mixer;
  out.rodinhaClips = Object.keys(rodinhaModel()?.actions || {}).sort();
  out.rodinhaIdleClip = rodinhaModel()?.current ?? null;
  const rodinhaClipLog = [];
  if (rodinhaModel()) {
    const original = rodinhaModel().playClip.bind(rodinhaModel());
    rodinhaModel().playClip = (name) => { original(name); rodinhaClipLog.push(rodinhaModel().current); };
  }
  // Altura no espaço do PokeProf (descontando a escala do "pop" da soltura,
  // que pode estar em curso): deve dar a altura do config (1,3 m) com os pés no chão.
  const rodinhaBox = rodinhaModel() ? new THREE.Box3().setFromObject(rodinhaModel().model.object3D)
    .applyMatrix4(new THREE.Matrix4().copy(rodinhaModel().el.object3D.matrixWorld).invert()) : null;
  out.rodinhaHeightM = rodinhaBox ? +(rodinhaBox.max.y - rodinhaBox.min.y).toFixed(2) : null;
  out.rodinhaFeetY = rodinhaBox ? +rodinhaBox.min.y.toFixed(2) : null;
  const ringColor = (p) => document.querySelector(`.released-pokemon[data-player="${p}"] .owner-ring`)?.getAttribute("material").color;
  out.ownerColorsDiffer = ringColor("p1") !== ringColor("p2");
  // Cartão do adversário também acima do HUD, ao lado do meu.
  await frame();
  out.opponentCardShown = !!opponentCard();
  // Cartões lado a lado: mesma altura, o do adversário à esquerda (em cima do registro).
  out.opponentCardBesideMine = opponentCard() && fieldCard()
    ? Math.abs(opponentCard().object3D.position.y - fieldCard().object3D.position.y) < 1e-6
      && opponentCard().object3D.position.x < fieldCard().object3D.position.x : false;
  out.opponentCardLabel = opponentCard()?.querySelector("a-text").getAttribute("value");
  // Atributos, tipo e vida no card.
  const battle = scene.systems.battle;
  const status = () => hud.querySelector(".hud-status").getAttribute("value");
  const buttonLocked = (option) => hudButtons().find((b) => b.dataset.option === option)?.dataset.locked;
  const until = async (cond, max) => { for (let i = 0; i < max && !cond(); i++) await frame(); return cond(); };
  const p2Ball = p2Rack.balls[0];
  // Time do adversário escondido: o cartão dele é o do HUD (a bola não tem prévia).
  const p2Card = hud.components["battle-hud"].fieldCards.get("p2").card;
  p2Card.refresh(p2Ball.components.pokeprof.prof);
  const hpText = () => p2Card.hpText.getAttribute("value");
  out.cardHpFull = hpText();
  out.cardStats = p2Card.statsText.getAttribute("value");
  out.cardType = [...p2Card.el.querySelectorAll("a-text")].map((t) => t.getAttribute("value")).find((v) => v?.startsWith("Tipo"));
  // Turno: escolher sozinho não aplica nada; HUD espera e trava.
  const actions = [];
  scene.addEventListener("turnaction", (e) => actions.push(e.detail));
  hud.components["battle-hud"].setStatus(""); // sem aviso antigo: mostra o lembrete
  out.yourTurnStatus = status();
  await press("attack");
  out.attackDetails = [...hud.querySelectorAll(".hud-option-detail")].map((t) => t.getAttribute("value"));
  out.attackTypeIcons = [...hud.querySelectorAll(".hud-type-icon")].map((t) => t.dataset.type);
  out.attackDetailColors = [...hud.querySelectorAll(".hud-option-detail")].map((t) => t.getAttribute("color"));
  await press("cachorrada"); // J1 = Fabi (golpes próprios)
  out.turnWaitingStatus = status();
  out.turnAttackLocked = buttonLocked("attack");
  out.turnSwitchFreeWhileWaiting = buttonLocked("switch");
  out.cardHpAfterChoiceOnly = hpText();
  await press("attack");
  out.lockedAttackStaysMain = hud.dataset.page;
  // J2 escolhe: o turno resolve; o mais rápido primeiro (Rodinha 70 > Fabi 60).
  out.p2RejectsOtherTeacherAttack = battle.choose("p2", { kind: "attack", id: "chamada-oral" });
  out.p2ChoiceAccepted = battle.choose("p2", { kind: "attack", id: "bigodada" });
  for (let i = 0; i < 45; i++) await frame(); // 0,5 s + um pouco: 1ª ação
  out.rodinhaClipAfterAttack = rodinhaModel()?.current ?? null; // Rodinha age primeiro: Bigodada
  const vfx = scene.querySelector("[attack-vfx]").components["attack-vfx"];
  out.resolvingStatus = status();
  // Turno resolvendo: HUD compacto (só título + status, sem botões nem registro).
  out.hudCompactWhileResolving = hud.dataset.compact === "true";
  out.hudNoButtonsWhileResolving = hudButtons().length === 0;
  out.hudLogHiddenWhileResolving = !hud.querySelector(".hud-log").object3D.visible;
  let vfxPeak = 0;
  await until(() => { vfxPeak = Math.max(vfxPeak, vfx.fire.count + vfx.smoke.count); return !battle.isResolving(); }, 300);
  out.vfxParticlesDuringAttack = vfxPeak; // onda do bigode voando até o alvo
  out.turnOrder = actions.map((a) => a.player);
  out.rodinhaClipAfterTurn = rodinhaModel()?.current ?? null;
  out.rodinhaClipLog = rodinhaClipLog.slice(); // golpe, depois Dano se ele foi atingido
  // Reprovar acerta: X vermelho + "REPROVADO" no alvo, que somem depois.
  const otherPlayer = rodinhaPlayer === "p1" ? "p2" : "p1";
  scene.emit("turnaction", { kind: "attack", player: rodinhaPlayer, target: otherPlayer, id: "reprovar", label: "Reprovar", damage: 1, missed: false, fainted: false });
  for (let i = 0; i < 35; i++) await frame(); // > launchAt (430 ms)
  const markText = () => [...scene.querySelectorAll("a-text")].some((t) => t.getAttribute("value") === "REPROVADO");
  out.vfxReprovarMark = markText();
  out.vfxReprovarParticles = vfx.fire.count;
  for (let i = 0; i < 120; i++) await frame();
  out.vfxReprovarGone = !markText() && vfx.fire.count + vfx.smoke.count === 0;
  // Fabi (J1): modelo, cachorro correndo na Cachorrada, raio verde e espiral do TDA.
  const fabi = document.querySelector('.released-pokemon[data-player="p1"]')?.firstChild?.components["teacher-model"];
  for (let i = 0; i < 100 && !fabi?.mixer; i++) await new Promise((r) => setTimeout(r, 50));
  const fxTemplates = vfx.el.querySelectorAll(".vfx-template").length;
  for (let i = 0; i < 100 && Object.keys(vfx.templates).length < fxTemplates; i++) await new Promise((r) => setTimeout(r, 50));
  const fabiBox = fabi ? new THREE.Box3().setFromObject(fabi.model.object3D)
    .applyMatrix4(new THREE.Matrix4().copy(fabi.el.object3D.matrixWorld).invert()) : null;
  out.fabiHeightM = fabiBox ? +(fabiBox.max.y - fabiBox.min.y).toFixed(2) : null;
  out.fabiClips = Object.keys(fabi?.actions || {}).length;
  out.fabiHandAnchor = fabi?.anchors?.hand?.name ?? null; // hashis (Sayonaralho)
  const fabiAttack = (id) => scene.emit("turnaction", { kind: "attack", player: "p1", target: "p2", id, label: id, damage: 1, missed: false, fainted: false, ppLeft: 3 });
  fabiAttack("cachorrada");
  for (let i = 0; i < 40; i++) await frame(); // > lançamento (430 ms)
  out.fabiCachorradaClip = fabi?.current ?? null;
  out.vfxDogRunning = vfx.jobs.some((j) => j.object && j.fx.model.includes("fabi_cao"));
  for (let i = 0; i < 120; i++) await frame();
  fabiAttack("raio-verde");
  for (let i = 0; i < 30; i++) await frame(); // raio aceso
  out.vfxBoltParticles = vfx.fire.count;
  for (let i = 0; i < 80; i++) await frame();
  fabiAttack("tda");
  for (let i = 0; i < 60; i++) await frame(); // espiral saindo
  out.vfxSpiralHeads = vfx.jobs.find((j) => j.fx.kind === "spiral")?.heads?.length ?? 0;
  for (let i = 0; i < 140; i++) await frame();
  out.vfxFabiCleaned = vfx.jobs.length === 0;
  // Cada desmaio (com o objeto caindo, o filho, o cachorro) termina antes de
  // o PokeProf voltar para a bola, mesmo depois do impacto mais demorado.
  const { FAINT_RECALL_DELAY } = await import("./src/config/battle.js");
  const { ATTACK_FX } = await import("./src/config/vfx.js");
  const slowestImpact = Math.max(...Object.values(ATTACK_FX).map((fx) => fx.launchAt + (fx.travel || 0)));
  const faintMs = [...document.querySelectorAll("[teacher-model]")].map((el) => el.components["teacher-model"])
    .filter((m) => m?.actions?.Desmaio).map((m) => [m.data.name, Math.round(m.actions.Desmaio.getClip().duration * 1000)]);
  out.faintClipsMs = Object.fromEntries(faintMs);
  out.faintFitsRecallDelay = faintMs.length > 0 && faintMs.every(([, ms]) => ms + slowestImpact <= FAINT_RECALL_DELAY);
  out.rodinhaWasHit = actions.some((a) => a.target === rodinhaPlayer && !a.missed);
  out.logLines = [...hud.querySelectorAll(".hud-log-line")].map((t) => t.getAttribute("value")).filter(Boolean);
  out.logOutsideLeftOfPanel = hud.querySelector(".hud-log").object3D.position.x < -0.2; // longe do campo
  out.cardHpAfterAttack = hpText();
  out.ppAfterFirstTurn = battle.ppLeft("p1", "cachorrada");
  out.firstTurnMissed = actions.filter((a) => a.missed).map((a) => a.player);
  out.opponentCardHpAfterAttack = opponentCard()?.querySelector(".hp-text").getAttribute("value");
  out.hpBarScale = +p2Card.hpBar.object3D.scale.x.toFixed(2);
  out.hudFullAfterTurn = hud.dataset.compact === "false" && hudButtons().length > 0;
  out.attackUnlockedAfterTurn = buttonLocked("attack");
  // Power-up: Feriado do J1 vale no turno seguinte; J2 cura na hora.
  const p2HpBeforeHeal = p2Ball.components.pokeprof.prof.hp;
  await press("powerup");
  out.powerupBadges = [...hud.querySelectorAll(".hud-option-detail")].map((t) => t.getAttribute("value"));
  out.powerupBadgeCount = hud.querySelectorAll(".hud-badge").length;
  await press("feriado");
  battle.choose("p2", { kind: "powerup", id: "intervalo" });
  await until(() => !battle.isResolving(), 300);
  out.p2Healed = p2Ball.components.pokeprof.prof.hp - p2HpBeforeHeal;
  out.p1BoostActive = p1Ball.components.pokeprof.prof.activeBoost?.id;
  out.boostCardText = fieldCard()?.querySelector(".boost-text")?.getAttribute("value");
  out.boostedDefenseShown = fieldCard()?.querySelector(".stats-text").getAttribute("value");
  await press("switch");
  out.switchStatus = status();
  out.switchBallReturning = p1Rack.balls[0].hasAttribute("data-returning");
  // Trocar gasta o turno: vira a escolha do J1; o J2 escolhe, mas o turno
  // só resolve quando o novo PokeProf chegar.
  out.switchIsTurnChoice = battle.isSwitching("p1");
  out.attackLockedAfterSwitch = buttonLocked("attack");
  out.p2ChoosesWhileP1Switches = battle.choose("p2", { kind: "attack", id: "bigodada" });
  out.turnWaitsForNewProf = !battle.isResolving();
  let peakY = 0;
  for (let i = 0; i < 100; i++) { await frame(); peakY = Math.max(peakY, p1Rack.balls[0].object3D.position.y); }
  out.switchArcPeakY = +peakY.toFixed(2);
  out.switchBallBackInSlotM = +p1Rack.balls[0].object3D.position.distanceTo(p1Rack.slots[0]).toFixed(3);
  out.p1AfterSwitch = pokemonsOf("p1");
  out.boostClearedOnRecall = p1Ball.components.pokeprof.prof.activeBoost === null;
  out.hudFieldCardGoneAfterSwitch = !fieldCard();
  out.opponentCardStaysAfterSwitch = !!opponentCard();
  out.opponentCardKeepsPlace = opponentCard() // lugar fixo: não pula quando o meu sai
    ? Math.abs(opponentCard().object3D.position.y - out.hudFieldCardY) < 1e-6 : false;
  await frame();
  out.previewBackAfterSwitch = p1Ball.components["pokemon-preview"].card.object3D.visible;
  p1Ball.emit("raycaster-intersected-cleared", { el: cursor });
  out.p2StillOut = pokemonsOf("p2");
  out.turnStillWaitingAfterFlight = !battle.isResolving();
  actions.length = 0;
  await drop(p1Rack.balls[2], 0, 4);
  out.p1CanSendAnotherAfterSwitch = pokemonsOf("p1");
  out.turnStartsWhenNewProfLands = battle.isResolving();
  await until(() => !battle.isResolving(), 300);
  out.switchTurnActions = actions.map((a) => `${a.player}:${a.kind}`);
  const newProf = p1Rack.balls[2].components.pokeprof.prof;
  out.newProfHitBySwitchTurn = newProf.hp < newProf.maxHp();
  out.attackUnlockedAfterSwitchTurn = buttonLocked("attack");
  // Desmaio no turno: o adversário zera, volta para a bola (voa ao
  // suporte) e não pode ser jogado de novo até o reset.
  const foeProf = p2Ball.components.pokeprof;
  foeProf.damage(foeProf.prof.hp - 1);
  actions.length = 0;
  await press("attack");
  out.attackDetailsNewProf = [...hud.querySelectorAll(".hud-option-detail")].map((t) => t.getAttribute("value"));
  await press("bigodada"); // o novo PokeProf do J1 é o Rodinha (golpes próprios)
  battle.choose("p2", { kind: "attack", id: "canetada" });
  await until(() => foeProf.prof.isFainted(), 300);
  out.faintLog = [...hud.querySelectorAll(".hud-log-line")].map((t) => t.getAttribute("value")).filter(Boolean).slice(-2);
  out.foeFainted = foeProf.prof.isFainted();
  out.foeCardShowsFainted = opponentCard()?.querySelector(".hp-text").getAttribute("value");
  out.foeStillOutDuringDelay = pokemonsOf("p2");
  for (let i = 0; i < 70; i++) await frame(); // passa o impacto da Bigodada (~0,95 s)
  const p2Model = document.querySelector('.released-pokemon[data-player="p2"]')?.firstChild?.components["teacher-model"];
  out.rodinhaFaintClip = p2Model?.current ?? null; // Desmaio, ainda em campo
  out.rodinhaPoofQueued = vfx.jobs.some((j) => j.fx.kind === "poof"); // explosão de fumaça a caminho
  out.foeStillOutDuringFaintAnim = pokemonsOf("p2");
  out.noChoiceWhileFoeFainted = !battle.canChoose("p1");
  for (let i = 0; i < 90; i++) await frame(); // impacto (~0,95 s) + 1,35 s: Rodinha bate no chão
  out.rodinhaFaintSmoke = vfx.smoke.count; // explodiu em fumaça (config/vfx.js → FAINT_FX)
  for (let i = 0; i < 190; i++) await frame(); // 70 + 90 + 190 quadros > FAINT_RECALL_DELAY (5400 ms)
  out.foeReturning = p2Ball.hasAttribute("data-returning");
  out.foeRecalled = p2Ball.components["pokemon-release"].creature === null;
  for (let i = 0; i < 100; i++) await frame();
  out.foeBallBackInSlotM = +p2Ball.object3D.position.distanceTo(p2Rack.slots[0]).toFixed(3);
  out.foeCardGone = !opponentCard();
  out.p2ActiveCleared = battle.activeBall("p2") === null;
  await drop(p2Ball, 0, -4);
  out.faintedCantSendOut = pokemonsOf("p2");
  out.faintedBallReturning = p2Ball.hasAttribute("data-returning");
  for (let i = 0; i < 100; i++) await frame();
  // Outra bola do J2 (viva) pode entrar.
  await drop(p2Rack.balls[1], 0, -4);
  out.otherFoeCanSendOut = pokemonsOf("p2");
  // Murilo (2ª bola do J2) em campo: modelo, Capturar e o easter egg do último PP.
  const modelOf = (p) => document.querySelector(`.released-pokemon[data-player="${p}"]`)?.firstChild?.components["teacher-model"];
  for (let i = 0; i < 100 && !modelOf("p2")?.mixer; i++) await new Promise((r) => setTimeout(r, 50));
  const templateCount = vfx.el.querySelectorAll(".vfx-template").length; // todos os moldes de projétil
  for (let i = 0; i < 100 && Object.keys(vfx.templates).length < templateCount; i++) await new Promise((r) => setTimeout(r, 50));
  await frame();
  const murilo = modelOf("p2");
  const muriloBox = murilo ? new THREE.Box3().setFromObject(murilo.model.object3D)
    .applyMatrix4(new THREE.Matrix4().copy(murilo.el.object3D.matrixWorld).invert()) : null;
  out.muriloName = murilo?.data.name ?? null;
  out.muriloHeightM = muriloBox ? +(muriloBox.max.y - muriloBox.min.y).toFixed(2) : null;
  out.muriloClips = Object.keys(murilo?.actions || {}).length;
  out.vfxTemplatesLoaded = Object.keys(vfx.templates).length;
  const muriloThrow = (ppLeft) => scene.emit("turnaction", { kind: "attack", player: "p2", target: "p1", id: "capturar", label: "Capturar", damage: 5, missed: false, fainted: false, ppLeft });
  muriloThrow(3);
  for (let i = 0; i < 40; i++) await frame(); // > lançamento (520 ms)
  out.muriloCapturarClip = murilo?.current ?? null;
  out.vfxPokeballFlying = vfx.jobs.some((j) => j.object && j.fx.model.includes("pokeball"));
  for (let i = 0; i < 120; i++) await frame();
  muriloThrow(0);
  for (let i = 0; i < 64; i++) await frame(); // > lançamento do filho (940 ms)
  out.muriloLastPpClip = murilo?.current ?? null;
  out.vfxKidFlying = vfx.jobs.some((j) => j.object && j.fx.model.includes("murilo_filho"));
  for (let i = 0; i < 140; i++) await frame();
  out.vfxModelsCleaned = vfx.jobs.length === 0;
  // Risada (letras pulando, sem anéis) e Senhores e Senhoritas (anéis) são
  // efeitos diferentes; os hashis da Fabi voam de ponta para o alvo.
  const muriloSays = (id) => scene.emit("turnaction", { kind: "attack", player: "p2", target: "p1", id, label: id, damage: 1, missed: false, fainted: false, ppLeft: 3 });
  muriloSays("risada-ensurdecedora");
  for (let i = 0; i < 45; i++) await frame(); // > lançamento (330 ms) + algumas letras
  const laugh = vfx.jobs.find((j) => j.fx.kind === "laugh");
  out.laughLetters = laugh?.letters.length ?? 0;
  out.laughLettersText = [...new Set((laugh?.letters || []).map((l) => l.el.getAttribute("value")))].sort().join("");
  out.laughNoRings = !(laugh?.rings?.length);
  for (let i = 0; i < 130; i++) await frame();
  muriloSays("senhores-e-senhoritas");
  for (let i = 0; i < 40; i++) await frame();
  out.shoutRings = vfx.jobs.find((j) => j.fx.kind === "shout")?.rings.length ?? 0;
  for (let i = 0; i < 130; i++) await frame();
  scene.emit("turnaction", { kind: "attack", player: "p1", target: "p2", id: "sayonaralho", label: "Sayonaralho", damage: 1, missed: false, fainted: false, ppLeft: 3 });
  for (let i = 0; i < 50; i++) await frame(); // > lançamento (600 ms)
  const hashi = vfx.jobs.find((j) => j.object && j.fx.model.includes("fabi_hashi"));
  const hashiDir = hashi ? hashi.object.getWorldDirection(new THREE.Vector3()) : null;
  const hashiToTarget = hashi ? hashi.to.clone().sub(hashi.object.position).normalize() : null;
  out.hashiFliesTipFirst = hashi ? +hashiDir.dot(hashiToTarget).toFixed(2) : null; // ~1 = ponta para o alvo
  for (let i = 0; i < 120; i++) await frame();
  out.vfxLaughHashiCleaned = vfx.jobs.length === 0 && !document.querySelector("a-text[value='H'], a-text[value='A']");
  scene.emit("gamereset"); await frame();
  p2Card.refresh(p2Ball.components.pokeprof.prof); // cartão do HUD sai no reset: lê a vida atual
  out.cardHpAfterReset = hpText();
  out.noCardsAfterReset = hud.querySelectorAll(".hud-field-card").length === 0;
  out.ppRestoredAfterReset = p1Ball.components.pokeprof.prof.ppLeft({ id: "cachorrada", pp: 10 }) === 10;

  // Fora da arena: bola na arquibancada ou além do fundo não abre e volta
  // para o suporte.
  const outBall = p1Rack.balls[0];
  await drop(outBall, 8.3, 0); // degrau da arquibancada direita
  out.outOfArenaNoPokemon = pokemonsOf("p1");
  await until(() => outBall.hasAttribute("data-returning"), 120);
  out.outOfArenaReturning = outBall.hasAttribute("data-returning");
  await until(() => !outBall.hasAttribute("data-returning"), 120);
  out.outOfArenaBackInSlotM = +outBall.object3D.position.distanceTo(p1Rack.slots[0]).toFixed(3);
  await drop(outBall, 0, 10.6); // chão atrás da mureta do fundo
  out.behindWallNoPokemon = pokemonsOf("p1");
  await until(() => !outBall.hasAttribute("data-returning") && outBall.object3D.position.distanceTo(p1Rack.slots[0]) < 0.05, 200);
  out.behindWallBackInSlotM = +outBall.object3D.position.distanceTo(p1Rack.slots[0]).toFixed(3);
  // Dentro do campo continua abrindo.
  await drop(outBall, 0, 4);
  out.insideStillReleases = pokemonsOf("p1");
  scene.emit("gamereset"); await frame();

  // Partida completa contra a CPU, até alguém perder todos os PokeProfs.
  for (let i = 0; i < 5; i++) await frame();
  cpuEl.setAttribute("cpu-player", { enabled: true, thinkMs: 150, sendDelayMs: 150 });
  await frame();
  out.cpuStartsWaiting = cpuEl.dataset.cpuState;
  out.cpuBallsLocked = p2Rack.balls.every((b) => b.hasAttribute("data-no-grab"));
  // Time da CPU fraco para a partida ser curta no teste.
  p2Rack.balls.forEach((b) => b.components.pokeprof.damage(b.components.pokeprof.prof.hp - 12));
  let gameOver = null;
  scene.addEventListener("gameover", (e) => { gameOver = e.detail; });
  await drop(p1Rack.balls[0], 0, 4);
  let cpuPeak = 0;
  await until(() => {
    p2Rack.balls.forEach((b) => { cpuPeak = Math.max(cpuPeak, b.object3D.position.y); });
    return !!battle.activeBall("p2");
  }, 400);
  out.cpuThrowPeakY = +cpuPeak.toFixed(2);
  out.cpuReleased = pokemonsOf("p2");
  out.cpuBallLandedOnField = +(battle.activeBall("p2")?.object3D.position.z ?? 0).toFixed(1);
  const cpuStates = new Set();
  let turns = 0;
  for (let i = 0; i < 6000 && !gameOver; i++) {
    cpuStates.add(cpuEl.dataset.cpuState);
    if (battle.canChoose("p1") && hud.dataset.page === "main") {
      await press("attack");
      // Primeiro ataque ainda com PP.
      const move = hudButtons().find((b) => b.dataset.locked === "false" && b.dataset.option !== "back");
      if (move) { move.emit("click"); await frame(); }
      turns++;
    } else if (!battle.activeBall("p1") && !battle.isGameOver()) {
      const next = p1Rack.balls.find((b) => !b.components.pokeprof.prof.isFainted() && !b.hasAttribute("data-returning"));
      if (next) await drop(next, 0, 4);
    }
    await frame();
  }
  out.matchTurns = turns;
  out.cpuStatesSeen = [...cpuStates];
  out.matchWinner = gameOver?.winner ?? null;
  out.cpuDone = cpuEl.dataset.cpuState;
  out.hudGameOverPage = hud.dataset.page;
  out.hudResult = hud.querySelector(".hud-result")?.getAttribute("value");
  out.gameOverButtons = hudButtons().map((b) => b.dataset.option);
  out.gameOverButtonsSideBySide = new Set(hudButtons().map((b) => +b.object3D.position.y.toFixed(3))).size === 1;
  await press("playagain");
  for (let i = 0; i < 3; i++) await frame();
  out.afterPlayAgain = {
    menu: flow.isMenu(),
    screen: menuEl.dataset.screen,
    cpu: cpuEl.dataset.cpuState,
    gameOver: battle.isGameOver(),
    allHealed: [...p1Rack.balls, ...p2Rack.balls].every((b) => b.components.pokeprof.prof.hp === b.components.pokeprof.prof.maxHp()),
    onField: document.querySelectorAll(".released-pokemon").length,
  };
  // Fim de jogo → Menu: volta para a tela inicial, sem partida.
  flow.startMatch("cpu"); await frame();
  battle.result = { winner: "p1", loser: "p2", wait: 0 };
  scene.emit("gameover", { winner: "p1", loser: "p2" }, false);
  await press("menu");
  for (let i = 0; i < 3; i++) await frame();
  out.backToMenu = {
    menu: flow.isMenu(),
    menuVisible: menuEl.object3D.visible,
    screen: menuEl.dataset.screen,
    hudHidden: !hud.object3D.visible,
    cpuIdle: cpuEl.dataset.cpuState,
    gameOverCleared: !battle.isGameOver(),
  };
  // No menu a bola não pode ser pega.
  const lockedBall = p1Rack.balls[0];
  const rigInv2 = rig.object3D.matrixWorld.clone().invert();
  tc.controllers = [{ handedness: "left", hand: {}, profiles: ["generic-hand"] }];
  mode.refresh();
  leftHand.emit("pinchstarted", { position: lockedBall.object3D.getWorldPosition(new THREE.Vector3()).applyMatrix4(rigInv2) });
  out.cantGrabInMenu = !lockedBall.hasAttribute("data-held");
  leftHand.emit("pinchended", {});

  // Mouse (computador): clique na bola pega; arrastar (girar a câmera) não
  // arremessa; clique em qualquer lugar arremessa na direção do ponteiro.
  out.cursorFollowsMouse = cursor.getAttribute("cursor").rayOrigin;
  flow.startMatch("cpu"); await frame();
  const mouseBall = p1Rack.balls[1];
  const mouseStart = mouseBall.object3D.getWorldPosition(new THREE.Vector3());
  mouseBall.emit("click", { cursorEl: cursor }); await frame();
  out.mousePicked = mouseBall.hasAttribute("data-held");
  await wait(5);
  const canvas = scene.canvas;
  const mouse = (type, x, target = canvas) => target.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: 300, bubbles: true }));
  mouse("mousedown", 300); mouse("mouseup", 380, window); mouse("click", 380);
  out.mouseDragKeepsBall = mouseBall.hasAttribute("data-held");
  mouse("mousedown", 300); mouse("mouseup", 301, window); mouse("click", 301);
  out.mouseClickThrows = !mouseBall.hasAttribute("data-held");
  out.mouseBallBackInScene = mouseBall.object3D.parent === scene.object3D;
  for (let i = 0; i < 30; i++) await frame();
  out.mouseThrownMovedM = +mouseBall.object3D.getWorldPosition(new THREE.Vector3()).distanceTo(mouseStart).toFixed(2);
  scene.systems["game-flow"].openMenu(); await frame();
  // No VR o cursor do mouse desliga.
  scene.emit("enter-vr"); await frame();
  out.mouseCursorOffInVr = cursor.getAttribute("raycaster").enabled === false;
  scene.emit("exit-vr"); await frame();
  out.mouseCursorBackAfterVr = cursor.getAttribute("raycaster").enabled === true;
  // Nicola (metal): modelo, Tela Azul, Paçoca voando e o moai caindo no desmaio.
  flow.startMatch("cpu"); await frame();
  scene.emit("teamschosen", { p1: ["Nicola", "Fabi", "Murilo"], p2: ["Fabi", "Murilo", "Rodinha"], local: "p1" }); await frame();
  await drop(p1Rack.balls[0], 0, 4);
  await drop(p2Rack.balls[0], 0, -4);
  const nicola = document.querySelector('.released-pokemon[data-player="p1"]')?.firstChild?.components["teacher-model"];
  for (let i = 0; i < 100 && !nicola?.mixer; i++) await wait(50);
  for (let i = 0; i < 100 && Object.keys(vfx.templates).length < vfx.el.querySelectorAll(".vfx-template").length; i++) await wait(50);
  out.nicolaClips = Object.keys(nicola?.actions || {}).sort().join(",");
  out.nicolaAnchors = Object.entries(nicola?.anchors || {}).map(([k, o]) => `${k}:${o.name}`).sort().join(",");
  const nicolaAttack = (id) => scene.emit("turnaction", { kind: "attack", player: "p1", target: "p2", actorName: "Nicola", targetName: "Fabi", id, label: id, damage: 1, missed: false, fainted: false, ppLeft: 3 });
  nicolaAttack("tela-azul");
  for (let i = 0; i < 45; i++) await frame(); // > 567 ms: a tela aparece no alvo
  out.nicolaTelaAzulClip = nicola?.current ?? null;
  out.vfxBlueScreen = vfx.jobs.some((j) => j.fx.kind === "screen" && !!j.text?.querySelector("a-plane"));
  for (let i = 0; i < 100; i++) await frame();
  out.vfxBlueScreenGone = !vfx.jobs.some((j) => j.fx.kind === "screen");
  nicolaAttack("pacoca");
  for (let i = 0; i < 40; i++) await frame(); // > 500 ms: a paçoca sai da mão
  out.vfxPacocaFlying = vfx.jobs.some((j) => j.object && j.fx.model?.includes("nicola_pacoca"));
  const hand = new THREE.Vector3();
  const nicolaPos = nicola?.el.object3D.getWorldPosition(new THREE.Vector3());
  out.nicolaHandAnchorNearBody = nicola?.anchorWorld("hand", hand) ? +hand.distanceTo(nicolaPos).toFixed(2) : null;
  for (let i = 0; i < 80; i++) await frame();
  scene.emit("turnaction", { kind: "attack", player: "p2", target: "p1", actorName: "Fabi", targetName: "Nicola", id: "raio-verde", label: "Raio Verde", damage: 999, missed: false, fainted: true, ppLeft: 3 });
  for (let i = 0; i < 60; i++) await frame(); // impacto (420 ms) + 400 ms: o moai começa a cair
  const moaiJob = () => vfx.jobs.find((j) => j.fx.kind === "drop");
  out.moaiSpawned = !!moaiJob()?.object; // a janela de queda (400 ms) é curta demais para checar
  for (let i = 0; i < 40; i++) await frame();
  out.moaiLanded = !!moaiJob()?.impacted;
  out.nicolaFaintClip = nicola?.current ?? null;
  flow.openMenu(); await frame();
  out.moaiClearedOnReset = !moaiJob() && !scene.object3D.children.some((o) => o.isGroup && o.children[0]?.name?.startsWith("Moai"));

  // Michele (fada): modelo, Gataiada (gatinho correndo), Demissao (papel voando),
  // Amor de Mae (coração gigante voando) e Correcao de Faltas (tela).
  flow.startMatch("cpu"); await frame();
  scene.emit("teamschosen", { p1: ["Michele", "Fabi", "Murilo"], p2: ["Fabi", "Murilo", "Rodinha"], local: "p1" }); await frame();
  await drop(p1Rack.balls[0], 0, 4);
  await drop(p2Rack.balls[0], 0, -4);
  const michele = document.querySelector('.released-pokemon[data-player="p1"]')?.firstChild?.components["teacher-model"];
  for (let i = 0; i < 100 && !michele?.mixer; i++) await wait(50);
  out.micheleClips = Object.keys(michele?.actions || {}).sort().join(",");
  out.micheleAnchors = Object.entries(michele?.anchors || {}).map(([k, o]) => `${k}:${o.name}`).sort().join(",");
  const micheleAttack = (id) => scene.emit("turnaction", { kind: "attack", player: "p1", target: "p2", actorName: "Michele", targetName: "Fabi", id, label: id, damage: 1, missed: false, fainted: false, ppLeft: 3 });
  micheleAttack("gataiada");
  for (let i = 0; i < 35; i++) await frame(); // > 430 ms: gatinho correndo
  out.micheleGataiadaClip = michele?.current ?? null;
  out.vfxCatRunning = vfx.jobs.some((j) => j.object && j.fx.model?.includes("michele_gato"));
  for (let i = 0; i < 80; i++) await frame();
  micheleAttack("demissao");
  for (let i = 0; i < 40; i++) await frame(); // > 530 ms: papel voando
  out.vfxDemissaoFlying = vfx.jobs.some((j) => j.object && j.fx.model?.includes("michele_demissao"));
  for (let i = 0; i < 60; i++) await frame();
  micheleAttack("amor-de-mae");
  for (let i = 0; i < 50; i++) await frame(); // > 670 ms: coração gigante voando
  out.vfxHeartFlying = vfx.jobs.some((j) => j.object && j.fx.model?.includes("michele_coracao"));
  for (let i = 0; i < 60; i++) await frame();
  micheleAttack("correcao-de-faltas");
  for (let i = 0; i < 30; i++) await frame(); // > 300 ms: raio azul ativo
  out.vfxAttendanceBolt = vfx.jobs.some((j) => j.fx.kind === "bolt" && j.fx.color === "#4db8ff");
  flow.openMenu(); await frame();

  // Plateia diversificada na arquibancada e reações aos eventos do jogo.
  const crowd = document.querySelector("[arena-crowd]")?.components["arena-crowd"];
  for (let i = 0; i < 100 && (!crowd || crowd.spectators.length === 0); i++) await wait(50);
  out.crowdCount = crowd?.spectators.length ?? 0;
  out.crowdCategories = [...new Set((crowd?.spectators || []).map((s) => s.seat.category))].sort().join(",");
  scene.emit("turnaction", { kind: "attack", player: "p1", target: "p2", actorName: "Rodinha", targetName: "Fabi", id: "reprovar", label: "Reprovar", damage: 50, missed: false, multiplier: 1.5, fainted: false, ppLeft: 4 });
  await frame();
  out.crowdCheerMode = crowd?.state.mode ?? null;
  scene.emit("pokeproffainted", { player: "p2" });
  await frame();
  out.crowdGaspMode = crowd?.state.mode ?? null;
  scene.emit("gameover", { winner: "p1", loser: "p2" });
  await frame();
  out.crowdVictoryMode = crowd?.state.mode ?? null;
  scene.emit("gamereset");
  await frame();
  out.crowdResetMode = crowd?.state.mode ?? null;

  // HUD pré-partida ampliado (scale > 1) e avatar do adversário (J1 x COMP + pose J1 x J2).
  out.menuScale = +menuEl.object3D.scale.x.toFixed(2);
  const opp = document.querySelector("[opponent-avatar]")?.components["opponent-avatar"];
  for (let i = 0; i < 100 && !opp?.parts; i++) await wait(50);
  out.opponentLoaded = Boolean(
    opp?.parts?.body && opp?.parts?.head && opp?.parts?.leftArm && opp?.parts?.rightArm
    && opp?.parts?.leftLeg && opp?.parts?.rightLeg,
  );
  flow.startMatch("cpu"); await frame();
  out.opponentVisibleInMatch = Boolean(opp?.avatarRoot.visible);
  scene.emit("ballthrown", { player: "p2", velocity: { x: 0, y: 2, z: 4 } }); await frame();
  out.opponentThrowMode = opp?.state.mode ?? null;
  scene.emit("gamereset"); await frame();
  scene.emit("turnaction", { kind: "attack", player: "p2", target: "p1", actorName: "Rodinha", targetName: "Fabi", id: "canetada", label: "Canetada", damage: 20, missed: false, multiplier: 1, fainted: false, ppLeft: 9 });
  await frame();
  out.opponentCommandMode = opp?.state.mode ?? null;
  scene.emit("gameover", { winner: "p2", loser: "p1" }); await frame();
  out.opponentVictoryMode = opp?.state.mode ?? null;
  scene.emit("hudaction", { player: "p1", action: "giveup" }); await frame();
  out.giveUpReturnsToMenu = flow.isMenu();

  out.gameAudioEvents = [...new Set(sounded)];
  out.errors = errors;
  report(out);
}
run().catch((e) => report({ fatal: String(e.stack || e), errors }));
