import { ARENA_MODELS } from "../../config/arena.js";
import { EVENTS, INPUT_MODE } from "../../config/constants.js";
import { GAME_MODES } from "../../config/menu.js";
import { MESSAGE_TYPES } from "../../config/network.js";
import {
  OPPONENT_ACCENT_MATERIAL,
  OPPONENT_MODES,
  OPPONENT_SYNC,
} from "../../config/opponent.js";
import { PLAYER_IDS, PLAYERS } from "../../config/players.js";
import {
  createOpponentState,
  handTargetToArmAngles,
  opponentActionPose,
  smoothAngle,
  stepOpponentState,
  triggerOpponentAction,
  walkCyclePose,
} from "../../domain/opponent.js";
import { buildPoseMessage, isValidBattleMessage } from "../../domain/protocol.js";
import { createEntity } from "../../utils/entity.js";
import { frameSeconds } from "../../utils/time.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function findPart(root, suffix) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.name && obj.name.endsWith(suffix)) found = obj;
  });
  return found;
}

// Representação visual dos treinadores na arena (J1 azul e J2 vermelho).
// - J1 x COMP: mostra o J2 com animações padrão por ação.
// - J1 x J2 (J1 ou J2): mostra o adversário sincronizado em tempo real (cabeça + mãos VR a 10 Hz).
// - J1 x J2 (Espectador): mostra AMBOS os treinadores (J1 e J2) sincronizados em tempo real.
AFRAME.registerComponent("opponent-avatar", {
  init() {
    this.avatars = {};
    PLAYER_IDS.forEach((id) => {
      const accentMaterial = new THREE.MeshStandardMaterial({
        color: PLAYERS[id].color,
        roughness: 0.65,
        metalness: 0,
      });
      const root = new THREE.Group();
      root.name = `OpponentAvatarRoot_${id}`;
      root.visible = false;
      this.el.object3D.add(root);
      this.avatars[id] = {
        id,
        root,
        parts: null,
        accentMaterial,
        state: createOpponentState(),
        currentYaw: PLAYERS[id].spawn.yaw + Math.PI,
        walkPhase: 0,
        walkBlend: 0,
        remotePose: null,
      };
    });

    // Aliases mantidos para o adversário principal (compatível com os testes e2e).
    this.avatarRoot = this.avatars.p2.root;
    this.parts = null;
    this.state = this.avatars.p2.state;

    this.sendElapsedMs = 0;
    this.tmpHead = new THREE.Vector3();
    this.tmpForward = new THREE.Vector3();
    this.tmpHand = new THREE.Vector3();

    this.onModelLoaded = (event) => this.setupModel(event.detail.model);
    this.onModeChanged = () => this.syncOpponentIdentity();
    this.onReset = () => {
      PLAYER_IDS.forEach((id) => {
        const slot = this.avatars[id];
        slot.state = triggerOpponentAction(slot.state, OPPONENT_MODES.IDLE);
        if (!this.flow()?.isOnline()) slot.remotePose = null;
      });
      this.syncAliases();
    };
    this.onBallThrown = ({ detail }) => {
      const slot = this.avatars[detail?.player];
      if (slot && slot.root.visible) {
        slot.state = triggerOpponentAction(slot.state, OPPONENT_MODES.THROW);
        this.syncAliases();
      }
    };
    this.onTurnAction = ({ detail }) => {
      if (!detail) return;
      const actor = this.avatars[detail.player];
      if (actor && actor.root.visible) {
        const mode = detail.kind === "attack" && !detail.missed && detail.multiplier > 1
          ? OPPONENT_MODES.CHEER
          : OPPONENT_MODES.COMMAND;
        actor.state = triggerOpponentAction(actor.state, mode);
      }
      const target = this.avatars[detail.target];
      if (target && target.root.visible && detail.fainted) {
        target.state = triggerOpponentAction(target.state, OPPONENT_MODES.DEFEAT);
      }
      this.syncAliases();
    };
    this.onFainted = (event) => {
      const player = event.detail?.player || event.target?.dataset?.player;
      const slot = this.avatars[player];
      if (slot && slot.root.visible) {
        slot.state = triggerOpponentAction(slot.state, OPPONENT_MODES.DEFEAT);
        this.syncAliases();
      }
    };
    this.onGameOver = ({ detail }) => {
      if (!detail?.winner) return;
      PLAYER_IDS.forEach((id) => {
        const slot = this.avatars[id];
        if (!slot.root.visible) return;
        const mode = detail.winner === id ? OPPONENT_MODES.VICTORY : OPPONENT_MODES.DEFEAT_FINAL;
        slot.state = triggerOpponentAction(slot.state, mode);
      });
      this.syncAliases();
    };
    this.onNetworkMessage = ({ detail }) => {
      if (detail?.type === MESSAGE_TYPES.POSE && isValidBattleMessage(detail)) {
        const who = detail.player || this.opponentId();
        if (who === this.flow()?.localPlayer()) return;
        // Ignora poses não rastreadas na origem (0, 0, 0) para não sumir com o avatar.
        if (Math.hypot(detail.head.x, detail.head.y, detail.head.z) < 0.05) return;
        const slot = this.avatars[who];
        if (slot) slot.remotePose = detail;
      } else if (detail?.type === MESSAGE_TYPES.THROW) {
        const who = detail.player || this.opponentId();
        const slot = this.avatars[who];
        if (slot && slot.root.visible) {
          slot.state = triggerOpponentAction(slot.state, OPPONENT_MODES.THROW);
          this.syncAliases();
        }
      }
    };

    const scene = this.el.sceneEl;
    this.sceneEvents = [
      [EVENTS.GAME_MODE_CHANGED, this.onModeChanged],
      [EVENTS.GAME_RESET, this.onReset],
      [EVENTS.BALL_THROWN, this.onBallThrown],
      [EVENTS.TURN_ACTION, this.onTurnAction],
      [EVENTS.POKEPROF_FAINTED, this.onFainted],
      [EVENTS.GAME_OVER, this.onGameOver],
      [EVENTS.NETWORK_MESSAGE, this.onNetworkMessage],
    ];
    this.sceneEvents.forEach(([name, fn]) => scene.addEventListener(name, fn));

    this.templateHolder = createEntity("a-entity", { visible: false });
    this.templateHolder.addEventListener("model-loaded", this.onModelLoaded, { once: true });
    this.templateHolder.setAttribute("gltf-model", `url(${ARENA_MODELS.trainer})`);
    this.el.appendChild(this.templateHolder);
  },

  flow() {
    return this.el.sceneEl.systems?.["game-flow"] || null;
  },

  network() {
    return this.el.sceneEl.systems?.network || null;
  },

  opponentId() {
    const local = this.flow()?.localPlayer() || "p1";
    return local === "p1" ? "p2" : "p1";
  },

  syncAliases() {
    const primary = this.avatars[this.opponentId()] || this.avatars.p2;
    this.avatarRoot = primary.root;
    this.parts = primary.parts;
    this.state = primary.state;
  },

  setupModel(model) {
    PLAYER_IDS.forEach((id) => {
      const slot = this.avatars[id];
      const clone = model.clone(true);
      clone.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((m) => (m?.name === OPPONENT_ACCENT_MATERIAL ? slot.accentMaterial : m));
        } else if (obj.material.name === OPPONENT_ACCENT_MATERIAL) {
          obj.material = slot.accentMaterial;
        }
      });
      slot.root.clear();
      slot.root.add(clone);
      slot.parts = {
        body: findPart(clone, "_Corpo"),
        head: findPart(clone, "_Cabeca"),
        leftArm: findPart(clone, "_BracoL"),
        rightArm: findPart(clone, "_BracoR"),
        leftLeg: findPart(clone, "_PernaL"),
        rightLeg: findPart(clone, "_PernaR"),
      };
    });
    this.syncOpponentIdentity();
  },

  syncOpponentIdentity() {
    const flow = this.flow();
    const inMatch = flow?.mode === GAME_MODES.MATCH;
    const isSpectator = Boolean(flow?.isSpectator());
    const local = flow?.localPlayer();

    PLAYER_IDS.forEach((id) => {
      const slot = this.avatars[id];
      const info = PLAYERS[id];
      slot.root.visible = inMatch && (isSpectator || id !== local);
      slot.remotePose = null;
      slot.walkPhase = 0;
      slot.walkBlend = 0;
      slot.state = triggerOpponentAction(slot.state, OPPONENT_MODES.IDLE);
      slot.accentMaterial.color.set(info.color);
      slot.root.position.set(info.spawn.x, info.spawn.y, info.spawn.z);
      slot.root.scale.setScalar(OPPONENT_SYNC.defaultEyeHeight / OPPONENT_SYNC.eyeHeight);
      // Câmera olha para -Z em yaw=0; modelo glTF olha para +Z em rotation.y=0.
      slot.currentYaw = info.spawn.yaw + Math.PI;
      slot.root.rotation.set(0, slot.currentYaw, 0);
    });
    this.syncAliases();
  },

  handWorldPos(side) {
    const scene = this.el.sceneEl;
    if (!scene?.is("vr-mode")) return null;
    const mode = scene.systems?.["input-mode"]?.modeOf?.(side);
    const selector = mode === INPUT_MODE.HAND
      ? `[player-hand*="${side}"]`
      : mode === INPUT_MODE.CONTROLLER
        ? `[player-controller*="${side}"]`
        : null;
    if (!selector) return null;
    const el = scene.querySelector(selector);
    if (!el?.object3D) return null;
    el.object3D.getWorldPosition(this.tmpHand);
    return { x: this.tmpHand.x, y: this.tmpHand.y, z: this.tmpHand.z };
  },

  maybeSendLocalPose(dtMs) {
    const flow = this.flow();
    if (!flow?.isOnline() || flow.isSpectator()) return;
    this.sendElapsedMs += dtMs;
    if (this.sendElapsedMs < OPPONENT_SYNC.sendIntervalMs) return;
    this.sendElapsedMs = 0;

    const camera = this.el.sceneEl.camera;
    if (!camera) return;
    camera.getWorldPosition(this.tmpHead);
    if (Math.hypot(this.tmpHead.x, this.tmpHead.y, this.tmpHead.z) < 0.05) return;
    camera.getWorldDirection(this.tmpForward);
    const yaw = Math.atan2(-this.tmpForward.x, -this.tmpForward.z);
    const pitch = Math.asin(clamp(this.tmpForward.y, -1, 1));
    const leftHand = this.handWorldPos("left");
    const rightHand = this.handWorldPos("right");
    this.network()?.send(buildPoseMessage(this.tmpHead, yaw, pitch, leftHand, rightHand, flow.localPlayer()));
  },

  applySlotPoses(slot, dt) {
    if (!slot.parts) return;
    const { body, head, leftArm, rightArm, leftLeg, rightLeg } = slot.parts;
    const actionPose = opponentActionPose(slot.state);

    if (this.flow()?.isOnline() && slot.remotePose) {
      const alpha = clamp(dt * OPPONENT_SYNC.lerpSpeed, 0, 1);
      const prevX = slot.root.position.x;
      const prevZ = slot.root.position.z;
      const targetX = slot.remotePose.head.x;
      const targetZ = slot.remotePose.head.z;
      slot.root.position.x += (targetX - prevX) * alpha;
      slot.root.position.z += (targetZ - prevZ) * alpha;

      const stepDist = Math.hypot(slot.root.position.x - prevX, slot.root.position.z - prevZ);
      const speed = dt > 0 ? stepDist / dt : 0;
      const targetBlend = speed > 0.05 ? clamp(speed / 0.85, 0, 1) : 0;
      slot.walkBlend += (targetBlend - slot.walkBlend) * clamp(dt * 10, 0, 1);
      if (stepDist > 0.0005) slot.walkPhase += stepDist * 5.6;
      const walk = walkCyclePose(slot.walkPhase, slot.walkBlend);

      const targetBodyYaw = slot.remotePose.yaw + Math.PI;
      slot.currentYaw = smoothAngle(slot.currentYaw, targetBodyYaw, alpha);
      slot.root.rotation.set(0, slot.currentYaw, 0);

      // Ajusta a altura do avatar para os olhos ficarem na altura real da câmera do jogador.
      const targetScale = clamp(
        (slot.remotePose.head.y || OPPONENT_SYNC.defaultEyeHeight) / OPPONENT_SYNC.eyeHeight,
        OPPONENT_SYNC.minScale,
        OPPONENT_SYNC.maxScale,
      );
      const nextScale = slot.root.scale.y + (targetScale - slot.root.scale.y) * alpha;
      slot.root.scale.setScalar(nextScale);

      if (body) {
        body.position.y = actionPose.jumpY + walk.bobY;
        body.rotation.x = 0;
        body.rotation.y = 0;
      }
      if (head) {
        head.rotation.x = clamp(-slot.remotePose.pitch, -OPPONENT_SYNC.maxHeadPitch, OPPONENT_SYNC.maxHeadPitch);
        head.rotation.y = 0;
      }
      if (leftLeg) leftLeg.rotation.x = walk.leftLegPitch;
      if (rightLeg) rightLeg.rotation.x = walk.rightLegPitch;

      const cosY = Math.cos(slot.currentYaw);
      const sinY = Math.sin(slot.currentYaw);
      const basePos = slot.root.position;
      const hw = OPPONENT_SYNC.shoulderHalfWidth * nextScale;
      const sy = OPPONENT_SYNC.shoulderHeight * nextScale;
      const isIdle = slot.state.mode === OPPONENT_MODES.IDLE;

      if (leftArm) {
        if (slot.remotePose.leftHand) {
          const shoulder = { x: basePos.x + hw * cosY, y: sy, z: basePos.z - hw * sinY };
          const ang = handTargetToArmAngles(shoulder, slot.remotePose.leftHand, slot.currentYaw);
          leftArm.rotation.x = ang.pitch;
          leftArm.rotation.z = ang.roll;
        } else {
          leftArm.rotation.x = actionPose.leftArmPitch + (isIdle ? walk.leftArmSwing : 0);
          leftArm.rotation.z = actionPose.leftArmRoll;
        }
      }
      if (rightArm) {
        if (slot.remotePose.rightHand) {
          const shoulder = { x: basePos.x - hw * cosY, y: sy, z: basePos.z + hw * sinY };
          const ang = handTargetToArmAngles(shoulder, slot.remotePose.rightHand, slot.currentYaw);
          rightArm.rotation.x = ang.pitch;
          rightArm.rotation.z = ang.roll;
        } else {
          rightArm.rotation.x = actionPose.rightArmPitch + (isIdle ? walk.rightArmSwing : 0);
          rightArm.rotation.z = actionPose.rightArmRoll;
        }
      }
      return;
    }

    // Modo J1 x COMP (ou J1 x J2 antes da primeira pose): animações padrão por ação
    slot.walkBlend = 0;
    if (leftLeg) leftLeg.rotation.x = 0;
    if (rightLeg) rightLeg.rotation.x = 0;
    if (body) {
      body.position.y = actionPose.jumpY;
      body.rotation.x = actionPose.bodyPitch;
      body.rotation.y = actionPose.bodyYaw;
    }
    if (head) {
      head.rotation.x = actionPose.headPitch;
      head.rotation.y = actionPose.headYaw;
    }
    if (leftArm) {
      leftArm.rotation.x = actionPose.leftArmPitch;
      leftArm.rotation.z = actionPose.leftArmRoll;
    }
    if (rightArm) {
      rightArm.rotation.x = actionPose.rightArmPitch;
      rightArm.rotation.z = actionPose.rightArmRoll;
    }
  },

  tick(time, delta) {
    const dt = frameSeconds(delta);
    this.maybeSendLocalPose(dt * 1000);
    PLAYER_IDS.forEach((id) => {
      const slot = this.avatars[id];
      if (!slot.root.visible || !slot.parts) return;
      slot.state = stepOpponentState(slot.state, dt);
      this.applySlotPoses(slot, dt);
    });
    this.syncAliases();
  },

  remove() {
    const scene = this.el.sceneEl;
    this.sceneEvents.forEach(([name, fn]) => scene.removeEventListener(name, fn));
    this.templateHolder?.removeEventListener("model-loaded", this.onModelLoaded);
    PLAYER_IDS.forEach((id) => {
      this.el.object3D.remove(this.avatars[id].root);
      this.avatars[id].accentMaterial.dispose();
    });
  },
});
