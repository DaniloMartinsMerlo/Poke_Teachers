import { ARENA_MODELS } from "../../config/arena.js";
import { EVENTS } from "../../config/constants.js";
import { CROWD_MODES, CROWD_SHIRT_MATERIAL, CROWD_SHIRT_PALETTE } from "../../config/crowd.js";
import {
  buildCrowdSeats,
  createCrowdState,
  reactionForTurnAction,
  spectatorPose,
  stepCrowdState,
  triggerCrowdReaction,
} from "../../domain/crowd.js";
import { createEntity } from "../../utils/entity.js";
import { frameSeconds } from "../../utils/time.js";

function findPart(root, suffix) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.name && obj.name.endsWith(suffix)) found = obj;
  });
  return found;
}

function tintShirt(root, material) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => (m?.name === CROWD_SHIRT_MATERIAL ? material : m));
    } else if (obj.material.name === CROWD_SHIRT_MATERIAL) {
      obj.material = material;
    }
  });
}

// Plateia diversificada (homens, mulheres e crianças) na arquibancada:
// movimentação própria contínua e reações a golpes super efetivos, desmaios
// de PokeProfs e vitória da partida.
AFRAME.registerComponent("arena-crowd", {
  init() {
    this.seats = buildCrowdSeats();
    this.state = createCrowdState();
    this.spectators = [];
    this.crowdGroup = new THREE.Group();
    this.crowdGroup.name = "ArenaCrowdGroup";
    this.el.object3D.add(this.crowdGroup);

    this.shirtMaterials = new Map(
      CROWD_SHIRT_PALETTE.map((hex) => [
        hex,
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0 }),
      ]),
    );

    this.onModelLoaded = (event) => this.populate(event.detail.model);
    this.onTurnAction = ({ detail }) => {
      const reaction = reactionForTurnAction(detail);
      if (reaction) this.state = triggerCrowdReaction(this.state, reaction);
    };
    this.onFainted = () => {
      this.state = triggerCrowdReaction(this.state, CROWD_MODES.GASP);
    };
    this.onGameOver = () => {
      this.state = triggerCrowdReaction(this.state, CROWD_MODES.VICTORY);
    };
    this.onReset = () => {
      this.state = triggerCrowdReaction(this.state, CROWD_MODES.IDLE);
    };

    const scene = this.el.sceneEl;
    scene.addEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    scene.addEventListener(EVENTS.POKEPROF_FAINTED, this.onFainted);
    scene.addEventListener(EVENTS.GAME_OVER, this.onGameOver);
    scene.addEventListener(EVENTS.GAME_RESET, this.onReset);
    scene.addEventListener(EVENTS.GAME_MODE_CHANGED, this.onReset);

    this.templateHolder = createEntity("a-entity", { visible: false });
    this.templateHolder.addEventListener("model-loaded", this.onModelLoaded, { once: true });
    this.templateHolder.setAttribute("gltf-model", `url(${ARENA_MODELS.crowd})`);
    this.el.appendChild(this.templateHolder);
  },

  populate(model) {
    this.clearSpectators();
    const templates = new Map();
    model.traverse((node) => {
      if (node.name && /^(Homem|Mulher|Crianca)[A-Z]$/.test(node.name)) {
        templates.set(node.name, node);
      }
    });

    for (const seat of this.seats) {
      const template = templates.get(seat.archetype);
      if (!template) continue;

      const clone = template.clone(true);
      clone.position.set(seat.x, seat.y, seat.z);
      clone.rotation.set(0, seat.yaw, 0);
      clone.scale.setScalar(seat.scale);

      const shirtMat = this.shirtMaterials.get(seat.shirtColor);
      if (shirtMat) tintShirt(clone, shirtMat);

      this.crowdGroup.add(clone);
      this.spectators.push({
        seat,
        root: clone,
        body: findPart(clone, "_Corpo"),
        head: findPart(clone, "_Cabeca"),
        leftArm: findPart(clone, "_BracoL"),
        rightArm: findPart(clone, "_BracoR"),
      });
    }
    this.applyPoses();
  },

  applyPoses() {
    for (const sp of this.spectators) {
      const pose = spectatorPose(sp.seat, this.state);
      if (sp.body) {
        sp.body.position.y = pose.jumpY;
        sp.body.rotation.x = pose.bodyPitch;
        sp.body.rotation.y = pose.bodyYaw;
      }
      if (sp.head) {
        sp.head.rotation.x = pose.headPitch;
        sp.head.rotation.y = pose.headYaw;
      }
      if (sp.leftArm) {
        sp.leftArm.rotation.x = pose.leftArmPitch;
        sp.leftArm.rotation.z = pose.leftArmRoll;
      }
      if (sp.rightArm) {
        sp.rightArm.rotation.x = pose.rightArmPitch;
        sp.rightArm.rotation.z = pose.rightArmRoll;
      }
    }
  },

  tick(time, delta) {
    if (!this.spectators.length) return;
    this.state = stepCrowdState(this.state, frameSeconds(delta));
    this.applyPoses();
  },

  clearSpectators() {
    for (const sp of this.spectators) {
      this.crowdGroup.remove(sp.root);
    }
    this.spectators = [];
  },

  remove() {
    const scene = this.el.sceneEl;
    scene.removeEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    scene.removeEventListener(EVENTS.POKEPROF_FAINTED, this.onFainted);
    scene.removeEventListener(EVENTS.GAME_OVER, this.onGameOver);
    scene.removeEventListener(EVENTS.GAME_RESET, this.onReset);
    scene.removeEventListener(EVENTS.GAME_MODE_CHANGED, this.onReset);
    this.templateHolder?.removeEventListener("model-loaded", this.onModelLoaded);
    this.clearSpectators();
    this.el.object3D.remove(this.crowdGroup);
    for (const mat of this.shirtMaterials.values()) mat.dispose();
    this.shirtMaterials.clear();
  },
});
