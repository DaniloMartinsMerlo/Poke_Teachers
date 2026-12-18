import { ARENA_MODELS } from "../../config/arena.js";
import { EVENTS, INPUT_MODE } from "../../config/constants.js";
import { GAME_MODES } from "../../config/menu.js";
import { MESSAGE_TYPES } from "../../config/network.js";
import {
  OPPONENT_ACCENT_MATERIAL,
  OPPONENT_MODES,
  OPPONENT_SYNC,
} from "../../config/opponent.js";
import { PLAYERS } from "../../config/players.js";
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

// Representação visual do treinador adversário do outro lado da arena.
// - No modo J1 x COMP: fica na posição do J2 com animações padrão por ação
//   (arremesso, comando de golpe, comemoração, derrota e idle).
// - No modo J1 x J2: envia a pose local (cabeça + mãos em VR a 10 Hz) pela
//   rede P2P e acompanha em tempo real o movimento do outro jogador.
AFRAME.registerComponent("opponent-avatar", {
  init() {
    this.state = createOpponentState();
    this.parts = null;
    this.accentMaterial = new THREE.MeshStandardMaterial({
      color: PLAYERS.p2.color,
      roughness: 0.65,
      metalness: 0,
    });
    this.avatarRoot = new THREE.Group();
    this.avatarRoot.name = "OpponentAvatarRoot";
    this.avatarRoot.visible = false;
    this.el.object3D.add(this.avatarRoot);

    this.currentYaw = 0;
    this.walkPhase = 0;
    this.walkBlend = 0;
    this.remotePose = null;
    this.sendElapsedMs = 0;
    this.tmpHead = new THREE.Vector3();
    this.tmpForward = new THREE.Vector3();
    this.tmpHand = new THREE.Vector3();

    this.onModelLoaded = (event) => this.setupModel(event.detail.model);
    this.onModeChanged = () => this.syncOpponentIdentity();
    this.onReset = () => {
      this.state = triggerOpponentAction(this.state, OPPONENT_MODES.IDLE);
      if (!this.flow()?.isOnline()) this.remotePose = null;
    };
    this.onBallThrown = ({ detail }) => {
      if (detail?.player === this.opponentId()) {
        this.state = triggerOpponentAction(this.state, OPPONENT_MODES.THROW);
      }
    };
    this.onTurnAction = ({ detail }) => {
      const opp = this.opponentId();
      if (!detail) return;
      if (detail.player === opp) {
        const mode = detail.kind === "attack" && !detail.missed && detail.multiplier > 1
          ? OPPONENT_MODES.CHEER
          : OPPONENT_MODES.COMMAND;
        this.state = triggerOpponentAction(this.state, mode);
      } else if (detail.target === opp && detail.fainted) {
        this.state = triggerOpponentAction(this.state, OPPONENT_MODES.DEFEAT);
      }
    };
    this.onFainted = (event) => {
      const player = event.detail?.player || event.target?.dataset?.player;
      if (player === this.opponentId()) {
        this.state = triggerOpponentAction(this.state, OPPONENT_MODES.DEFEAT);
      }
    };
    this.onGameOver = ({ detail }) => {
      if (!detail?.winner) return;
      const mode = detail.winner === this.opponentId()
        ? OPPONENT_MODES.VICTORY
        : OPPONENT_MODES.DEFEAT_FINAL;
      this.state = triggerOpponentAction(this.state, mode);
    };
    this.onNetworkMessage = ({ detail }) => {
      if (detail?.type === MESSAGE_TYPES.POSE && isValidBattleMessage(detail)) {
        this.remotePose = detail;
      } else if (detail?.type === MESSAGE_TYPES.THROW) {
        this.state = triggerOpponentAction(this.state, OPPONENT_MODES.THROW);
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

  setupModel(model) {
    const clone = model.clone(true);
    clone.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => (m?.name === OPPONENT_ACCENT_MATERIAL ? this.accentMaterial : m));
      } else if (obj.material.name === OPPONENT_ACCENT_MATERIAL) {
        obj.material = this.accentMaterial;
      }
    });
    this.avatarRoot.clear();
    this.avatarRoot.add(clone);
    this.parts = {
      body: findPart(clone, "_Corpo"),
      head: findPart(clone, "_Cabeca"),
      leftArm: findPart(clone, "_BracoL"),
      rightArm: findPart(clone, "_BracoR"),
      leftLeg: findPart(clone, "_PernaL"),
      rightLeg: findPart(clone, "_PernaR"),
    };
    this.syncOpponentIdentity();
  },

  syncOpponentIdentity() {
    const flow = this.flow();
    const visible = flow?.mode === GAME_MODES.MATCH;
    this.avatarRoot.visible = visible;
    this.remotePose = null;
    this.walkPhase = 0;
    this.walkBlend = 0;
    this.state = triggerOpponentAction(this.state, OPPONENT_MODES.IDLE);

    const opp = PLAYERS[this.opponentId()] || PLAYERS.p2;
    this.accentMaterial.color.set(opp.color);
    this.avatarRoot.position.set(opp.spawn.x, opp.spawn.y, opp.spawn.z);
    this.avatarRoot.scale.setScalar(OPPONENT_SYNC.defaultEyeHeight / OPPONENT_SYNC.eyeHeight);
    // Câmera olha para -Z em yaw=0; modelo glTF olha para +Z em rotation.y=0.
    this.currentYaw = opp.spawn.yaw + Math.PI;
    this.avatarRoot.rotation.set(0, this.currentYaw, 0);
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
    camera.getWorldDirection(this.tmpForward);
    const yaw = Math.atan2(-this.tmpForward.x, -this.tmpForward.z);
    const pitch = Math.asin(clamp(this.tmpForward.y, -1, 1));
    const leftHand = this.handWorldPos("left");
    const rightHand = this.handWorldPos("right");
    this.network()?.send(buildPoseMessage(this.tmpHead, yaw, pitch, leftHand, rightHand));
  },

  applyPoses(dt) {
    if (!this.parts) return;
    const { body, head, leftArm, rightArm, leftLeg, rightLeg } = this.parts;
    const actionPose = opponentActionPose(this.state);

    if (this.flow()?.isOnline() && this.remotePose) {
      const alpha = clamp(dt * OPPONENT_SYNC.lerpSpeed, 0, 1);
      const prevX = this.avatarRoot.position.x;
      const prevZ = this.avatarRoot.position.z;
      const targetX = this.remotePose.head.x;
      const targetZ = this.remotePose.head.z;
      this.avatarRoot.position.x += (targetX - prevX) * alpha;
      this.avatarRoot.position.z += (targetZ - prevZ) * alpha;

      const stepDist = Math.hypot(this.avatarRoot.position.x - prevX, this.avatarRoot.position.z - prevZ);
      const speed = dt > 0 ? stepDist / dt : 0;
      const targetBlend = speed > 0.05 ? clamp(speed / 0.85, 0, 1) : 0;
      this.walkBlend += (targetBlend - this.walkBlend) * clamp(dt * 10, 0, 1);
      if (stepDist > 0.0005) this.walkPhase += stepDist * 5.6;
      const walk = walkCyclePose(this.walkPhase, this.walkBlend);

      const targetBodyYaw = this.remotePose.yaw + Math.PI;
      this.currentYaw = smoothAngle(this.currentYaw, targetBodyYaw, alpha);
      this.avatarRoot.rotation.set(0, this.currentYaw, 0);

      // Ajusta a altura do avatar para os olhos ficarem na altura real da câmera do outro jogador.
      const targetScale = clamp(
        (this.remotePose.head.y || OPPONENT_SYNC.defaultEyeHeight) / OPPONENT_SYNC.eyeHeight,
        OPPONENT_SYNC.minScale,
        OPPONENT_SYNC.maxScale,
      );
      const nextScale = this.avatarRoot.scale.y + (targetScale - this.avatarRoot.scale.y) * alpha;
      this.avatarRoot.scale.setScalar(nextScale);

      if (body) {
        body.position.y = actionPose.jumpY + walk.bobY;
        body.rotation.x = 0;
        body.rotation.y = 0;
      }
      if (head) {
        head.rotation.x = clamp(-this.remotePose.pitch, -OPPONENT_SYNC.maxHeadPitch, OPPONENT_SYNC.maxHeadPitch);
        head.rotation.y = 0;
      }
      if (leftLeg) leftLeg.rotation.x = walk.leftLegPitch;
      if (rightLeg) rightLeg.rotation.x = walk.rightLegPitch;

      const cosY = Math.cos(this.currentYaw);
      const sinY = Math.sin(this.currentYaw);
      const basePos = this.avatarRoot.position;
      const hw = OPPONENT_SYNC.shoulderHalfWidth * nextScale;
      const sy = OPPONENT_SYNC.shoulderHeight * nextScale;
      const isIdle = this.state.mode === OPPONENT_MODES.IDLE;

      if (leftArm) {
        if (this.remotePose.leftHand) {
          const shoulder = { x: basePos.x + hw * cosY, y: sy, z: basePos.z - hw * sinY };
          const ang = handTargetToArmAngles(shoulder, this.remotePose.leftHand, this.currentYaw);
          leftArm.rotation.x = ang.pitch;
          leftArm.rotation.z = ang.roll;
        } else {
          leftArm.rotation.x = actionPose.leftArmPitch + (isIdle ? walk.leftArmSwing : 0);
          leftArm.rotation.z = actionPose.leftArmRoll;
        }
      }
      if (rightArm) {
        if (this.remotePose.rightHand) {
          const shoulder = { x: basePos.x - hw * cosY, y: sy, z: basePos.z + hw * sinY };
          const ang = handTargetToArmAngles(shoulder, this.remotePose.rightHand, this.currentYaw);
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
    this.walkBlend = 0;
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
    if (!this.avatarRoot.visible || !this.parts) return;
    this.state = stepOpponentState(this.state, dt);
    this.applyPoses(dt);
  },

  remove() {
    const scene = this.el.sceneEl;
    this.sceneEvents.forEach(([name, fn]) => scene.removeEventListener(name, fn));
    this.templateHolder?.removeEventListener("model-loaded", this.onModelLoaded);
    this.el.object3D.remove(this.avatarRoot);
    this.accentMaterial.dispose();
  },
});
