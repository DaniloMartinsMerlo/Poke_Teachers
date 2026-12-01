import { EVENTS } from "../../config/constants.js";
import {
  CLIP_FADE,
  HIT_REACTION_DELAY,
  MODEL_CLIPS,
  teacherModel,
  teacherModelSrc,
} from "../../config/teacher-models.js";
import { impactDelay } from "../../config/vfx.js";
import { reactionFor } from "../../domain/animation.js";
import { createEntity } from "../../utils/entity.js";
import { frameSeconds } from "../../utils/time.js";

// Modelo 3D (.glb) de um professor em campo, com as animações ligadas à
// batalha: "Parado" em loop; ao atacar, a animação do golpe
// (config/teacher-models.js → attacks); ao levar dano, "Dano"; ao
// desmaiar, "Desmaio" (fica deitado até ser recolhido). A frente do modelo
// fica em +z local, como a criatura genérica. A altura é ajustada para
// `size` quando o modelo carrega.
AFRAME.registerComponent("teacher-model", {
  schema: {
    name: { type: "string", default: "" },
    // Dono do PokeProf (ver config/players.js).
    player: { type: "string", default: "p1" },
    // Altura final, em metros.
    size: { default: 0.6 },
  },

  init() {
    this.mixer = null;
    this.actions = {};
    this.current = null;
    this.pending = null;
    this.anchors = {};
    this.model = createEntity("a-entity", { class: "teacher-model-gltf" });
    this.model.setAttribute("gltf-model", teacherModelSrc(this.data.name));
    this.el.appendChild(this.model);

    this.onModelLoaded = (event) => this.setup(event.detail.model);
    this.onTurnAction = (event) => this.react(event.detail);
    this.onFinished = (event) => {
      // Ao terminar o golpe atual, volta a ficar parado; o desmaio fica no
      // chão. Ignora a animação anterior que terminou durante a transição.
      if (event.action === this.actions[this.current] && this.current !== MODEL_CLIPS.faint) {
        this.playClip(MODEL_CLIPS.idle);
      }
    };
    this.model.addEventListener("model-loaded", this.onModelLoaded);
    this.el.sceneEl.addEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
  },

  setup(model) {
    // Ajusta a altura do modelo para `size`, com os pés no chão. A caixa é
    // medida no espaço do próprio modelo: em coordenadas de mundo ela pegaria
    // a escala do "pop" da soltura (começa em 0,01) e o modelo ficaria gigante.
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model)
      .applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert());
    const height = box.max.y - box.min.y;
    if (height > 0) {
      const scale = this.data.size / height;
      this.model.object3D.scale.setScalar(scale);
      this.model.object3D.position.y = -box.min.y * scale;
    }
    // Pontos de onde saem os efeitos (config/teacher-models.js → anchors).
    const anchors = teacherModel(this.data.name)?.anchors || {};
    this.anchors = Object.fromEntries(Object.entries(anchors)
      .map(([key, node]) => [key, model.getObjectByName(node)]).filter(([, obj]) => obj));
    this.mixer = new THREE.AnimationMixer(model);
    (model.animations || []).forEach((clip) => {
      const action = this.mixer.clipAction(clip);
      const loop = clip.name === MODEL_CLIPS.idle;
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce);
      action.clampWhenFinished = !loop;
      this.actions[clip.name] = action;
    });
    this.mixer.addEventListener("finished", this.onFinished);
    this.playClip(MODEL_CLIPS.idle);
  },

  react(detail) {
    const config = teacherModel(this.data.name);
    const reaction = reactionFor(detail, this.data.player, {
      attacks: config?.attacks,
      lastPp: config?.lastPp,
      hit: MODEL_CLIPS.hit,
      faint: MODEL_CLIPS.faint,
      // Com efeito visual, reage quando ele chega; senão, no tempo padrão.
      hitDelay: (id, action) => impactDelay(id, action.ppLeft) ?? HIT_REACTION_DELAY,
    });
    if (!reaction) {
      return;
    }
    if (reaction.delay > 0) {
      this.pending = { clip: reaction.clip, wait: reaction.delay };
    } else {
      this.playClip(reaction.clip);
    }
  },

  /**
   * Posição de mundo do ponto `key` (ex.: "pen") em `out`. Retorna false se
   * o modelo ainda não carregou ou não tem esse ponto.
   */
  anchorWorld(key, out) {
    const obj = this.anchors?.[key];
    if (!obj) {
      return false;
    }
    obj.getWorldPosition(out);
    return true;
  },

  /** Toca a animação `name` (não use "play": é do ciclo de vida do A-Frame). */
  playClip(name) {
    const next = this.actions[name];
    if (!next || (this.current === MODEL_CLIPS.faint && name !== MODEL_CLIPS.faint)) {
      return;
    }
    const prev = this.actions[this.current];
    next.reset().play();
    if (prev && prev !== next) {
      next.crossFadeFrom(prev, CLIP_FADE, false);
    }
    this.current = name;
  },

  tick(time, delta) {
    if (this.pending) {
      this.pending.wait -= delta;
      if (this.pending.wait <= 0) {
        const { clip } = this.pending;
        this.pending = null;
        this.playClip(clip);
      }
    }
    if (this.mixer) {
      this.mixer.update(frameSeconds(delta));
    }
  },

  remove() {
    this.model.removeEventListener("model-loaded", this.onModelLoaded);
    this.el.sceneEl.removeEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    if (this.mixer) {
      this.mixer.removeEventListener("finished", this.onFinished);
      this.mixer.stopAllAction();
    }
  },
});
