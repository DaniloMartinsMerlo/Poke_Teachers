import { EVENTS } from "../../config/constants.js";
import { HIT_REACTION_DELAY } from "../../config/teacher-models.js";
import {
  ATTACK_FX,
  FAINT_FX,
  faintFxFor,
  fxFor,
  FX_AIM_RATIO,
  impactDelay,
  MARK_DURATION,
  MAX_PARTICLES,
  MISS_OFFSET,
} from "../../config/vfx.js";
import { creatureHeight } from "../../config/pokemon.js";
import { ACTION_KINDS } from "../../domain/turn.js";
import { createEntity, vec3 } from "../../utils/entity.js";
import { frameSeconds } from "../../utils/time.js";

// Efeitos visuais dos golpes (config/vfx.js): ao receber TURN_ACTION de um
// golpe com efeito, sai fogo/fumaça/som do ponto do modelo do atacante (ponta
// da caneta, bigode, mão, boca) até o PokeProf alvo; golpe que erra passa ao
// lado. Roda nos dois aparelhos da partida online, porque os dois recebem
// TURN_ACTION. Modelos que voam (pokébola, filho do Murilo) são carregados uma
// vez, escondidos, e clonados a cada arremesso.
//
// Partículas em dois THREE.Points (um aditivo para fogo/brasas, um normal
// para fumaça), com tamanho, cor e transparência por partícula num shader
// simples — duas chamadas de desenho no total, leve para o Quest.

const VERTEX = `
  attribute float size;
  attribute vec4 rgba;
  uniform float scale;
  varying vec4 vColor;
  void main() {
    vColor = rgba;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * scale / max(-mv.z, 0.05);
    gl_Position = projectionMatrix * mv;
  }`;
const FRAGMENT = `
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = vColor.a * smoothstep(0.5, 0.12, d);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor.rgb, a);
  }`;

/** "#ff8800" -> [r, g, b] em 0..1 (sRGB, sem conversão de espaço de cor). */
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

const rand = (a, b) => a + Math.random() * (b - a);

/** Conjunto de partículas com cor, tamanho e transparência por partícula. */
class ParticlePool {
  constructor(max, blending) {
    this.max = max;
    this.count = 0;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.age = new Float32Array(max);
    this.life = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.size1 = new Float32Array(max);
    this.color0 = new Float32Array(max * 3);
    this.color1 = new Float32Array(max * 3);
    this.alpha0 = new Float32Array(max);
    this.alpha1 = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.sizeAttr = new Float32Array(max);
    this.rgbaAttr = new Float32Array(max * 4);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("size", new THREE.BufferAttribute(this.sizeAttr, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("rgba", new THREE.BufferAttribute(this.rgbaAttr, 4).setUsage(THREE.DynamicDrawUsage));
    geometry.setDrawRange(0, 0);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { scale: { value: 500 } },
      transparent: true,
      depthWrite: false,
      blending,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
  }

  /**
   * p: { at:Vector3, vel:[x,y,z], life:ms, size:[ini,fim], color:[hex,hex],
   *      alpha:[ini,fim], gravity, drag }
   */
  spawn(p) {
    if (this.count >= this.max) {
      return;
    }
    const i = this.count++;
    const i3 = i * 3;
    this.pos[i3] = p.at.x; this.pos[i3 + 1] = p.at.y; this.pos[i3 + 2] = p.at.z;
    const v = p.vel || [0, 0, 0];
    this.vel[i3] = v[0]; this.vel[i3 + 1] = v[1]; this.vel[i3 + 2] = v[2];
    this.age[i] = 0;
    this.life[i] = p.life / 1000;
    this.size0[i] = p.size[0]; this.size1[i] = p.size[1];
    const c0 = rgb(p.color[0]);
    const c1 = rgb(p.color[1] || p.color[0]);
    this.color0.set(c0, i3); this.color1.set(c1, i3);
    this.alpha0[i] = p.alpha ? p.alpha[0] : 1; this.alpha1[i] = p.alpha ? p.alpha[1] : 0;
    this.gravity[i] = p.gravity || 0;
    this.drag[i] = p.drag || 0;
  }

  copy(from, to) {
    const f3 = from * 3;
    const t3 = to * 3;
    for (const arr of [this.pos, this.vel, this.color0, this.color1]) {
      arr[t3] = arr[f3]; arr[t3 + 1] = arr[f3 + 1]; arr[t3 + 2] = arr[f3 + 2];
    }
    for (const arr of [this.age, this.life, this.size0, this.size1, this.alpha0, this.alpha1, this.gravity, this.drag]) {
      arr[to] = arr[from];
    }
  }

  update(dt) {
    let i = 0;
    while (i < this.count) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        this.count -= 1;
        this.copy(this.count, i);
        continue;
      }
      const i3 = i * 3;
      const k = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= k; this.vel[i3 + 1] = this.vel[i3 + 1] * k + this.gravity[i] * dt; this.vel[i3 + 2] *= k;
      this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const t = this.age[i] / this.life[i];
      this.sizeAttr[i] = this.size0[i] + (this.size1[i] - this.size0[i]) * t;
      const i4 = i * 4;
      for (let c = 0; c < 3; c++) {
        this.rgbaAttr[i4 + c] = this.color0[i3 + c] + (this.color1[i3 + c] - this.color0[i3 + c]) * t;
      }
      this.rgbaAttr[i4 + 3] = this.alpha0[i] + (this.alpha1[i] - this.alpha0[i]) * t;
      i += 1;
    }
    const g = this.points.geometry;
    g.setDrawRange(0, this.count);
    g.attributes.position.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
    g.attributes.rgba.needsUpdate = true;
  }

  clear() {
    this.count = 0;
    this.points.geometry.setDrawRange(0, 0);
  }
}

AFRAME.registerComponent("attack-vfx", {
  init() {
    this.fire = new ParticlePool(MAX_PARTICLES, THREE.AdditiveBlending);
    this.smoke = new ParticlePool(Math.round(MAX_PARTICLES / 2), THREE.NormalBlending);
    // Fumaça desenhada antes do fogo (o fogo brilha por cima).
    this.smoke.points.renderOrder = 10;
    this.fire.points.renderOrder = 11;
    this.el.object3D.add(this.smoke.points, this.fire.points);
    this.jobs = [];
    this.tmp = new THREE.Vector3();
    this.size = new THREE.Vector2();
    this.cameraPos = new THREE.Vector3();
    this.templates = {};
    this.preloadModels();
    this.ringGeometry = new THREE.RingGeometry(0.13, 0.21, 40);
    this.onTurnAction = (event) => this.start(event.detail);
    this.onGameReset = () => this.clear();
    this.el.sceneEl.addEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    this.el.sceneEl.addEventListener(EVENTS.GAME_RESET, this.onGameReset);
  },

  // Carrega (escondidos) os .glb dos efeitos "model"; ficam como moldes.
  preloadModels() {
    const sources = new Set([...Object.values(ATTACK_FX), ...Object.values(FAINT_FX)]
      .filter((fx) => fx.model).map((fx) => fx.model));
    sources.forEach((src) => {
      const holder = createEntity("a-entity", { class: "vfx-template", visible: false });
      holder.addEventListener("model-loaded", (event) => {
        const mesh = event.detail.model;
        mesh.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(mesh)
          .applyMatrix4(new THREE.Matrix4().copy(mesh.matrixWorld).invert());
        const dims = box.getSize(new THREE.Vector3());
        this.templates[src] = {
          mesh, center: box.getCenter(new THREE.Vector3()), minY: box.min.y, maxDim: Math.max(dims.x, dims.y, dims.z),
        };
      }, { once: true });
      holder.setAttribute("gltf-model", src);
      this.el.appendChild(holder);
    });
  },

  start(detail) {
    // Variante de último PP (ex.: o filho do Murilo no lugar da pokébola).
    const fx = detail?.kind === ACTION_KINDS.ATTACK ? fxFor(detail.id, detail.ppLeft) : null;
    if (fx) {
      this.jobs.push({ fx, detail, t: 0, launched: false, impacted: false });
    }
    // Desmaio com efeito próprio (ex.: o Rodinha explode em fumaça): começa
    // quando o golpe chega e a animação "Desmaio" já andou `after` ms.
    const faintFx = detail?.fainted && !detail.missed ? faintFxFor(detail.targetName) : null;
    if (faintFx) {
      const hitAt = impactDelay(detail.id, detail.ppLeft) ?? HIT_REACTION_DELAY;
      this.jobs.push({ fx: { ...faintFx, launchAt: hitAt + faintFx.after }, detail, t: 0 });
    }
  },

  creatureOf(player) {
    return this.el.sceneEl.querySelector(`.released-pokemon[data-player="${player}"]`);
  },

  /** Ponto de mira (peito) do PokeProf do jogador `player`, em `out`. */
  aimOf(player, out) {
    const creature = this.creatureOf(player);
    if (!creature) {
      return false;
    }
    creature.object3D.getWorldPosition(out);
    out.y += creatureHeight(creature) * FX_AIM_RATIO;
    return true;
  },

  /** Topo (cabeça) do PokeProf do jogador `player`, em `out`. */
  topOf(player, out) {
    const creature = this.creatureOf(player);
    if (!creature) {
      return false;
    }
    creature.object3D.getWorldPosition(out);
    out.y += creatureHeight(creature);
    return true;
  },

  /** Origem do efeito: nó do modelo do atacante (ex.: ponta da caneta). */
  originOf(player, key, out) {
    const creature = this.creatureOf(player);
    const model = creature?.firstChild?.components?.["teacher-model"];
    return Boolean(model?.anchorWorld(key, out)) || this.aimOf(player, out);
  },

  // ---------------- tipos de efeito ----------------

  burst(at, fx, { fire = 30, smoke = 10, speed = 2.4, scale = 1 } = {}) {
    for (let i = 0; i < fire; i++) {
      const dir = new THREE.Vector3(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.5, 1) * speed);
      this.fire.spawn({
        at, vel: [dir.x, dir.y, dir.z], life: rand(350, 650), size: [0.2 * scale, 0.03],
        color: [fx.fire[1], fx.fire[0]], alpha: [1, 0], gravity: -2.5, drag: 2,
      });
    }
    for (let i = 0; i < smoke; i++) {
      this.smoke.spawn({
        at, vel: [rand(-0.4, 0.4), rand(0.2, 0.7), rand(-0.4, 0.4)], life: rand(600, 1000),
        size: [0.2 * scale, 0.7 * scale], color: [fx.smoke, fx.smoke], alpha: [0.6, 0], drag: 1.5,
      });
    }
  },

  /** Destino do golpe: no alvo, ou ao lado e além dele quando erra. */
  destination(job, from, aim) {
    if (!job.detail.missed) {
      return aim.clone();
    }
    const dir = aim.clone().sub(from).setY(0).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    return aim.clone().addScaledVector(side, MISS_OFFSET).addScaledVector(dir, MISS_OFFSET);
  },

  runProjectile(job, dt) {
    const { fx, detail } = job;
    if (!job.launched) {
      const from = new THREE.Vector3();
      const aim = new THREE.Vector3();
      if (!this.originOf(detail.player, fx.origin, from) || !this.aimOf(detail.target, aim)) {
        return true;
      }
      job.from = from;
      job.to = this.destination(job, from, aim);
      job.launched = true;
      this.burst(from, fx, { fire: 12, smoke: 4, speed: 1.2, scale: 0.6 });
    }
    const k = Math.min(1, (job.t - fx.launchAt) / fx.travel);
    const p = this.tmp.lerpVectors(job.from, job.to, k);
    p.y += Math.sin(Math.PI * k) * (fx.arc ?? 0.25);
    this.fire.spawn({ at: p, life: 70, size: [fx.size, fx.size * 0.8], color: [fx.core, fx.core], alpha: [1, 1] });
    for (let i = 0; i < 4; i++) {
      this.fire.spawn({
        at: p, vel: [rand(-0.3, 0.3), rand(-0.1, 0.4), rand(-0.3, 0.3)], life: rand(300, 450),
        size: [fx.size * 0.6, 0.02], color: [fx.fire[1], fx.fire[0]], alpha: [0.9, 0], drag: 1,
      });
    }
    // Rastro de fumaça: `smokeTrail` puffs por quadro (fração = chance).
    const trail = fx.smokeTrail ?? 0.6;
    for (let i = 0; i < Math.floor(trail) + (Math.random() < trail % 1 ? 1 : 0); i++) {
      this.smoke.spawn({
        at: p, vel: [rand(-0.15, 0.15), rand(0.1, 0.3), rand(-0.15, 0.15)], life: rand(450, 650),
        size: [0.06, fx.size * 1.4], color: [fx.smoke, fx.smoke], alpha: [0.6, 0],
      });
    }
    if (k >= 1) {
      if (detail.missed) {
        this.burst(job.to, fx, { fire: 6, smoke: 6, speed: 0.8, scale: 0.6 });
      } else {
        this.burst(job.to, fx, { fire: 35, smoke: 12 });
      }
      return true;
    }
    return false;
  },

  runStream(job, dt) {
    const { fx, detail } = job;
    const from = this.tmp;
    const aim = new THREE.Vector3();
    if (!this.aimOf(detail.target, aim)) {
      return true;
    }
    const emitting = job.t - fx.launchAt <= fx.duration;
    if (emitting && this.originOf(detail.player, fx.origin, from)) {
      const to = this.destination(job, from, aim);
      const dir = to.sub(from);
      const speed = dir.length() / (fx.travel / 1000);
      dir.normalize();
      const puffs = Math.max(1, Math.round(70 * dt));
      for (let i = 0; i < puffs; i++) {
        const v = dir.clone().multiplyScalar(speed * rand(0.85, 1.1));
        this.smoke.spawn({
          at: from, vel: [v.x + rand(-0.3, 0.3), v.y + rand(-0.15, 0.3), v.z + rand(-0.3, 0.3)],
          life: fx.travel * rand(1, 1.25), size: [0.08, rand(0.55, 0.85)], color: [fx.smoke, "#bcbcbc"], alpha: [0.65, 0], drag: 0.3,
        });
      }
      const embers = Math.max(1, Math.round(35 * dt));
      for (let i = 0; i < embers; i++) {
        const v = dir.clone().multiplyScalar(speed * rand(1, 1.3));
        this.fire.spawn({
          at: from, vel: [v.x + rand(-0.4, 0.4), v.y + rand(-0.2, 0.4), v.z + rand(-0.4, 0.4)],
          life: fx.travel * rand(0.6, 0.9), size: [0.1, 0.02], color: [fx.fire[1], fx.fire[0]], alpha: [1, 0], drag: 0.2,
        });
      }
    }
    if (!job.impacted && job.t >= fx.launchAt + fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        this.burst(aim, fx, { fire: 15, smoke: 18, speed: 1.4, scale: 1.3 });
      }
    }
    return job.t >= fx.launchAt + fx.duration + fx.travel;
  },

  runMark(job) {
    const { fx, detail } = job;
    if (!job.launched) {
      job.launched = true;
      const at = new THREE.Vector3();
      if (!this.aimOf(detail.target, at)) {
        return true;
      }
      if (detail.missed) {
        at.x += MISS_OFFSET;
        this.burst(at, fx, { fire: 8, smoke: 6, speed: 0.8, scale: 0.6 });
        return true;
      }
      // X vermelho no plano de frente para a câmera.
      const camera = this.el.sceneEl.camera;
      camera.getWorldPosition(this.cameraPos);
      const toCam = this.cameraPos.clone().sub(at).setY(0).normalize();
      const right = new THREE.Vector3(toCam.z, 0, -toCam.x);
      const up = new THREE.Vector3(0, 1, 0);
      const front = at.clone().addScaledVector(toCam, 0.25);
      for (let i = 0; i <= 14; i++) {
        const u = -1 + (2 * i) / 14;
        for (const s of [1, -1]) {
          const p = front.clone().addScaledVector(right, u * 0.32).addScaledVector(up, s * u * 0.32);
          this.fire.spawn({
            at: p, vel: [rand(-0.05, 0.05), rand(-0.05, 0.05), rand(-0.05, 0.05)], life: MARK_DURATION,
            size: [0.28, 0.14], color: [fx.mark, fx.mark], alpha: [1, 0],
          });
        }
      }
      this.burst(at, fx, { fire: 30, smoke: 10, speed: 2 });
      job.text = createEntity("a-text", {
        value: fx.text, align: "center", color: fx.mark, width: 2.4,
        position: vec3(front.x, front.y + 0.5, front.z),
        animation__pop: "property: scale; from: 0.2 0.2 0.2; to: 1 1 1; dur: 250; easing: easeOutBack",
      });
      this.el.sceneEl.appendChild(job.text);
    }
    if (job.text) {
      const camera = this.el.sceneEl.camera;
      camera.getWorldPosition(this.cameraPos);
      job.text.object3D.lookAt(this.cameraPos);
    }
    if (job.t >= job.fx.launchAt + MARK_DURATION) {
      job.text?.remove();
      return true;
    }
    return false;
  },

  // Tela azul gigante na frente do alvo, virada para a câmera, com ":(".
  runScreen(job) {
    const { fx, detail } = job;
    if (!job.launched) {
      job.launched = true;
      const at = new THREE.Vector3();
      if (!this.aimOf(detail.target, at)) {
        return true;
      }
      if (detail.missed) {
        at.x += MISS_OFFSET;
        this.burst(at, fx, { fire: 8, smoke: 6, speed: 0.8, scale: 0.6 });
        return true;
      }
      this.el.sceneEl.camera.getWorldPosition(this.cameraPos);
      const front = at.clone().addScaledVector(this.cameraPos.clone().sub(at).setY(0).normalize(), 0.3);
      job.text = createEntity("a-entity", {
        position: vec3(front.x, front.y + 0.1, front.z),
        animation__pop: "property: scale; from: 0.1 0.1 0.1; to: 1 1 1; dur: 220; easing: easeOutBack",
      });
      job.text.appendChild(createEntity("a-plane", { width: 1.1, height: 0.72, material: `shader: flat; color: ${fx.color}` }));
      job.text.appendChild(createEntity("a-text", {
        value: fx.face, color: "#ffffff", anchor: "left", width: 1.3, "wrap-count": 4, position: "-0.45 0.1 0.01",
      }));
      job.text.appendChild(createEntity("a-text", {
        value: fx.text, color: "#ffffff", anchor: "left", width: 0.9, "wrap-count": 12, position: "-0.45 -0.22 0.01",
      }));
      this.el.sceneEl.appendChild(job.text);
      this.burst(front, fx, { fire: 25, smoke: 6, speed: 1.8 });
    }
    if (job.text) {
      this.el.sceneEl.camera.getWorldPosition(this.cameraPos);
      job.text.object3D.lookAt(this.cameraPos);
    }
    if (job.t >= fx.launchAt + fx.duration) {
      job.text?.remove();
      return true;
    }
    return false;
  },

  // Desmaio do Nicola: o moai despenca em cima do PokeProf (a animação
  // "Desmaio" o achata no mesmo instante) e fica lá até ele voltar para a bola.
  runDrop(job) {
    const { fx } = job;
    const creature = this.creatureOf(job.detail.target);
    if (!job.launched) {
      const template = this.templates[fx.model];
      if (!creature || !template) {
        return true;
      }
      job.launched = true;
      const inner = template.mesh.clone(true);
      inner.position.set(-template.center.x, -template.minY, -template.center.z);
      job.object = new THREE.Group();
      job.object.add(inner);
      job.object.scale.setScalar(fx.size / template.maxDim);
      creature.object3D.getWorldPosition(job.object.position);
      creature.object3D.getWorldQuaternion(job.object.quaternion);
      job.groundY = job.object.position.y;
      job.restY = job.groundY + creatureHeight(creature) * fx.rest;
      job.object.position.y = job.restY + fx.from;
      this.el.sceneEl.object3D.add(job.object);
    }
    if (!creature) {
      this.burst(job.object.position, fx, { fire: 0, smoke: 14, speed: 1 });
      this.clearJob(job);
      return true;
    }
    const k = Math.min(1, (job.t - fx.launchAt) / fx.fall);
    job.object.position.y = job.restY + fx.from * (1 - k * k);
    if (k >= 1 && !job.impacted) {
      job.impacted = true;
      const at = job.object.position;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const speed = rand(1.2, 2.2);
        this.smoke.spawn({
          at: new THREE.Vector3(at.x + Math.cos(a) * 0.3, job.groundY + 0.08, at.z + Math.sin(a) * 0.3),
          vel: [Math.cos(a) * speed, rand(0.1, 0.5), Math.sin(a) * speed], life: rand(800, 1200),
          size: [0.3, 0.8], color: [fx.smoke, fx.smoke], alpha: [0.7, 0], drag: 2.5,
        });
      }
      this.burst(at, fx, { fire: 20, smoke: 8, speed: 2.5 });
    }
    return false;
  },

  // Um .glb (pokébola, filho) voa girando em arco até o alvo.
  runModel(job, dt) {
    const { fx, detail } = job;
    if (!job.launched) {
      const from = new THREE.Vector3();
      const aim = new THREE.Vector3();
      if (!this.originOf(detail.player, fx.origin, from) || !this.aimOf(detail.target, aim)) {
        return true;
      }
      job.from = from;
      job.to = this.destination(job, from, aim);
      job.launched = true;
      const template = this.templates[fx.model];
      if (template) {
        const inner = template.mesh.clone(true);
        inner.position.copy(template.center).multiplyScalar(-1);
        job.object = new THREE.Group();
        job.object.add(inner);
        job.object.scale.setScalar(fx.size / template.maxDim);
        job.object.position.copy(from);
        job.object.lookAt(job.to.x, from.y, job.to.z);
        this.el.sceneEl.object3D.add(job.object);
      }
    }
    const k = Math.min(1, (job.t - fx.launchAt) / fx.travel);
    const p = this.arcPoint(job, k, this.tmp);
    if (job.object) {
      job.object.position.copy(p);
      if (fx.aim) {
        // De ponta (dardo): olha para um ponto um pouco à frente na curva
        // (passado o alvo, a curva continua descendo).
        job.object.lookAt(this.arcPoint(job, k + 0.03, new THREE.Vector3()));
        job.object.rotateZ(Math.sin(job.t * 0.03) * 0.15);
      } else {
        job.object.rotateX(fx.spin * dt);
      }
    }
    if (Math.random() < 0.7) {
      this.fire.spawn({
        at: p, vel: [rand(-0.2, 0.2), rand(-0.1, 0.3), rand(-0.2, 0.2)], life: rand(250, 400),
        size: [0.08, 0.01], color: [fx.fire[0], fx.fire[1]], alpha: [0.9, 0], drag: 1,
      });
    }
    if (k >= 1) {
      if (job.object) {
        this.el.sceneEl.object3D.remove(job.object);
        job.object = null;
      }
      this.burst(job.to, fx, detail.missed ? { fire: 8, smoke: 6, speed: 0.8, scale: 0.6 } : { fire: 45, smoke: 14, speed: 2.8 });
      return true;
    }
    return false;
  },

  /** Ponto da trajetória em arco (k de 0 a 1; além de 1 a curva segue) do golpe `job`, em `out`. */
  arcPoint(job, k, out) {
    out.lerpVectors(job.from, job.to, k);
    out.y += Math.sin(Math.PI * k) * job.fx.arc;
    return out;
  },

  // Gargalhada: as letras (`letters`, em ciclo) saem da boca uma a cada
  // `every` ms e vão pulando até o alvo, de frente para a câmera, crescendo.
  // Espalhadas pelo caminho, mostram a risada avançando mesmo vista de trás.
  runLaugh(job, dt) {
    const { fx, detail } = job;
    job.letters = job.letters || [];
    const aim = new THREE.Vector3();
    if (!this.aimOf(detail.target, aim)) {
      this.clearJob(job);
      return true;
    }
    const since = job.t - fx.launchAt;
    if (since <= fx.duration && since >= (job.nextLetter || 0)) {
      job.nextLetter = (job.nextLetter || 0) + fx.every;
      const from = new THREE.Vector3();
      if (this.originOf(detail.player, fx.origin, from)) {
        const index = job.letterCount = (job.letterCount || 0) + 1;
        const el = createEntity("a-text", {
          // wrap-count baixo = letra grande (~0,35 m), legível do outro lado do campo
          value: fx.letters[(index - 1) % fx.letters.length], align: "center", color: fx.color,
          width: 1.4, "wrap-count": 4, position: vec3(from.x, from.y, from.z),
        });
        this.el.sceneEl.appendChild(el);
        job.letters.push({ el, from, to: this.destination(job, from, aim), age: 0, phase: index * 1.3 });
      }
    }
    const camera = this.el.sceneEl.camera;
    camera.getWorldPosition(this.cameraPos);
    job.letters = job.letters.filter((letter) => {
      letter.age += dt * 1000;
      const k = Math.min(1, letter.age / fx.travel);
      const o = letter.el.object3D;
      o.position.lerpVectors(letter.from, letter.to, k);
      o.position.y += Math.abs(Math.sin(k * Math.PI * 3 + letter.phase)) * 0.18;
      o.scale.setScalar(0.6 + 0.9 * k);
      o.lookAt(this.cameraPos);
      o.rotateZ(Math.sin(letter.age * 0.02 + letter.phase) * 0.35);
      if (Math.random() < 0.3) {
        this.fire.spawn({
          at: o.position, vel: [rand(-0.2, 0.2), rand(0, 0.3), rand(-0.2, 0.2)], life: rand(200, 350),
          size: [0.07, 0.01], color: [fx.fire[0], fx.fire[1]], alpha: [0.9, 0], drag: 1,
        });
      }
      if (k >= 1) {
        letter.el.remove();
        return false;
      }
      return true;
    });
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        this.burst(aim, fx, { fire: 22, smoke: 6, speed: 1.8, scale: 0.8 });
      }
    }
    return since >= fx.duration + fx.travel && job.letters.length === 0;
  },

  // Grito: anéis de som saem da boca a cada ~110 ms e vão até o alvo
  // crescendo e sumindo; com `words`, a palavra também voa.
  runShout(job, dt) {
    const { fx, detail } = job;
    job.rings = job.rings || [];
    const aim = new THREE.Vector3();
    if (!this.aimOf(detail.target, aim)) {
      this.clearJob(job);
      return true;
    }
    const since = job.t - fx.launchAt;
    if (since <= fx.duration && since >= (job.nextRing || 0)) {
      job.nextRing = (job.nextRing || 0) + 110;
      const from = new THREE.Vector3();
      if (this.originOf(detail.player, fx.origin, from)) {
        const to = this.destination(job, from, aim);
        const material = new THREE.MeshBasicMaterial({
          color: fx.color, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
          depthWrite: false, blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(this.ringGeometry, material);
        mesh.position.copy(from);
        mesh.lookAt(to);
        this.el.sceneEl.object3D.add(mesh);
        const ring = { mesh, from, to, age: 0 };
        if (fx.words && job.rings.length % 3 === 0) {
          ring.text = createEntity("a-text", {
            // wrap-count baixo = letras grandes (~0,2 m), legíveis do outro lado do campo
            value: fx.words, align: "center", color: fx.color, width: 1.2, "wrap-count": 6,
            position: vec3(from.x, from.y, from.z),
          });
          this.el.sceneEl.appendChild(ring.text);
        }
        job.rings.push(ring);
      }
    }
    const camera = this.el.sceneEl.camera;
    camera.getWorldPosition(this.cameraPos);
    job.rings = job.rings.filter((ring) => {
      ring.age += dt * 1000;
      const k = Math.min(1, ring.age / fx.travel);
      ring.mesh.position.lerpVectors(ring.from, ring.to, k);
      ring.mesh.scale.setScalar(0.5 + 1.8 * k);
      ring.mesh.material.opacity = 0.9 * (k < 0.6 ? 1 : (1 - k) / 0.4);
      if (ring.text) {
        ring.text.object3D.position.copy(ring.mesh.position).y += 0.15;
        ring.text.object3D.lookAt(this.cameraPos);
      }
      if (k >= 1) {
        this.removeRing(ring);
        return false;
      }
      return true;
    });
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        this.burst(aim, fx, { fire: 18, smoke: 6, speed: 1.6, scale: 0.8 });
      }
    }
    return since >= fx.duration + fx.travel && job.rings.length === 0;
  },

  // Nuvem preta sobre o alvo, com chuva (e um relâmpago de vez em quando).
  runCloud(job, dt) {
    const { fx, detail } = job;
    if (!job.launched) {
      job.launched = true;
      job.center = new THREE.Vector3();
      if (!this.topOf(detail.target, job.center)) {
        return true;
      }
      job.center.y += 0.35;
      if (detail.missed) {
        job.center.x += MISS_OFFSET;
      }
    }
    const since = job.t - fx.launchAt;
    if (since <= fx.duration) {
      const c = job.center;
      for (let i = 0; i < 3; i++) {
        const p = new THREE.Vector3(c.x + rand(-0.35, 0.35), c.y + rand(-0.06, 0.1), c.z + rand(-0.25, 0.25));
        this.smoke.spawn({
          at: p, vel: [rand(-0.05, 0.05), rand(-0.02, 0.04), rand(-0.05, 0.05)], life: rand(500, 800),
          size: [0.3, 0.5], color: [fx.cloud, fx.cloud], alpha: [0.9, 0],
        });
      }
      const drops = Math.max(1, Math.round(90 * dt));
      for (let i = 0; i < drops; i++) {
        const p = new THREE.Vector3(c.x + rand(-0.3, 0.3), c.y - 0.08, c.z + rand(-0.22, 0.22));
        this.smoke.spawn({
          at: p, vel: [0, -3.2, 0], life: fx.travel * rand(1, 1.3), size: [0.04, 0.03],
          color: [fx.rain, fx.rain], alpha: [0.95, 0.5],
        });
      }
      if (Math.random() < 0.03) {
        this.burst(c, fx, { fire: 10, smoke: 0, speed: 1.2, scale: 0.7 });
      }
    }
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        const head = new THREE.Vector3();
        if (this.topOf(detail.target, head)) {
          this.burst(head, fx, { fire: 12, smoke: 0, speed: 1, scale: 0.6 });
        }
      }
    }
    return since >= fx.duration;
  },

  // Um .glb (o cachorro) corre pelo chão aos pulinhos até o alvo, virado para ele.
  runRun(job, dt) {
    const { fx, detail } = job;
    if (!job.launched) {
      const from = new THREE.Vector3();
      const aim = new THREE.Vector3();
      const ground = new THREE.Vector3();
      const target = this.creatureOf(detail.target);
      if (!this.originOf(detail.player, fx.origin, from) || !this.aimOf(detail.target, aim) || !target) {
        return true;
      }
      target.object3D.getWorldPosition(ground);
      const to = this.destination(job, from, aim);
      to.y = ground.y;
      // para um pouco antes do alvo (para "morder", não atravessar)
      const back = from.clone().sub(to).setY(0);
      if (back.length() > 0.3) to.addScaledVector(back.normalize(), 0.22);
      job.from = from;
      job.to = to;
      job.launched = true;
      const template = this.templates[fx.model];
      if (template) {
        const inner = template.mesh.clone(true);
        // centralizado no chão: os pés (ponto mais baixo) ficam na origem do grupo
        inner.position.set(-template.center.x, -template.minY, -template.center.z);
        job.object = new THREE.Group();
        job.object.add(inner);
        job.object.scale.setScalar(fx.size / template.maxDim);
        this.el.sceneEl.object3D.add(job.object);
      }
    }
    const k = Math.min(1, (job.t - fx.launchAt) / fx.travel);
    const p = this.tmp.lerpVectors(job.from, job.to, k);
    p.y += Math.abs(Math.sin(Math.PI * fx.hops * k)) * fx.hop;
    if (job.object) {
      job.object.position.copy(p);
      job.object.lookAt(job.to.x, p.y, job.to.z);
    }
    if (Math.random() < 0.35) {
      this.smoke.spawn({
        at: new THREE.Vector3(p.x, job.from.y + 0.02, p.z), vel: [rand(-0.1, 0.1), rand(0.1, 0.25), rand(-0.1, 0.1)],
        life: rand(350, 550), size: [0.06, 0.18], color: [fx.smoke, fx.smoke], alpha: [0.5, 0],
      });
    }
    if (k >= 1) {
      if (job.object) {
        this.el.sceneEl.object3D.remove(job.object);
        job.object = null;
      }
      const bite = new THREE.Vector3();
      if (!detail.missed && this.aimOf(detail.target, bite)) {
        this.burst(bite, fx, { fire: 30, smoke: 12, speed: 2.2 });
      } else {
        this.burst(job.to, fx, { fire: 6, smoke: 10, speed: 0.8, scale: 0.7 });
      }
      return true;
    }
    return false;
  },

  // Raio tremeluzente: um zigue-zague redesenhado a cada ~45 ms, feito de
  // partículas curtas (miolo claro + brilho colorido).
  runBolt(job, dt) {
    const { fx, detail } = job;
    const since = job.t - fx.launchAt;
    const aim = new THREE.Vector3();
    if (!this.aimOf(detail.target, aim)) {
      return true;
    }
    const from = new THREE.Vector3();
    if (since <= fx.duration && since >= (job.nextBolt || 0) && this.originOf(detail.player, fx.origin, from)) {
      job.nextBolt = (job.nextBolt || 0) + 45;
      const to = this.destination(job, from, aim);
      const dir = to.clone().sub(from);
      const length = dir.length();
      dir.normalize();
      const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(side, dir).normalize();
      const segments = 12;
      let prev = from.clone();
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const amp = i === segments ? 0 : 0.13 * Math.sin(Math.PI * t);
        const point = from.clone().addScaledVector(dir, length * t)
          .addScaledVector(side, rand(-amp, amp)).addScaledVector(up, rand(-amp, amp));
        const seg = point.clone().sub(prev);
        const steps = Math.max(1, Math.round(seg.length() / 0.07));
        for (let k = 0; k < steps; k++) {
          const q = prev.clone().addScaledVector(seg, k / steps);
          this.fire.spawn({ at: q, life: 60, size: [0.07, 0.05], color: [fx.core, fx.core], alpha: [1, 0.6] });
          this.fire.spawn({ at: q, life: 90, size: [0.17, 0.1], color: [fx.color, fx.color], alpha: [0.45, 0] });
        }
        prev = point;
      }
    }
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        this.burst(aim, fx, { fire: 25, smoke: 6, speed: 2 });
      }
    }
    if (job.impacted && !detail.missed && since <= fx.duration && Math.random() < 0.5) {
      this.fire.spawn({
        at: aim, vel: [rand(-1.5, 1.5), rand(-0.5, 1.5), rand(-1.5, 1.5)], life: 250, size: [0.06, 0.01],
        color: [fx.core, fx.color], alpha: [1, 0], gravity: -2,
      });
    }
    return since >= fx.duration;
  },

  // Espiral: "cabeças" saem a cada ~110 ms e vão até o alvo; cada uma deixa
  // três fios de partículas girando em volta da linha.
  runSpiral(job, dt) {
    const { fx, detail } = job;
    job.heads = job.heads || [];
    const since = job.t - fx.launchAt;
    const aim = new THREE.Vector3();
    if (!this.aimOf(detail.target, aim)) {
      return true;
    }
    if (since <= fx.duration && since >= (job.nextHead || 0)) {
      job.nextHead = (job.nextHead || 0) + 110;
      const from = new THREE.Vector3();
      if (this.originOf(detail.player, fx.origin, from)) {
        const to = this.destination(job, from, aim);
        const dir = to.clone().sub(from).normalize();
        const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        const up = new THREE.Vector3().crossVectors(side, dir).normalize();
        job.heads.push({ from, to, side, up, age: 0, phase: job.heads.length * 0.7 });
      }
    }
    job.heads = job.heads.filter((head) => {
      head.age += dt * 1000;
      const k = Math.min(1, head.age / fx.travel);
      const base = this.tmp.lerpVectors(head.from, head.to, k);
      const theta = k * fx.turns * Math.PI * 2 + head.phase;
      const radius = fx.radius * (1 - 0.4 * k);
      for (let j = 0; j < 3; j++) {
        const a = theta + (j * Math.PI * 2) / 3;
        const p = base.clone().addScaledVector(head.side, Math.cos(a) * radius).addScaledVector(head.up, Math.sin(a) * radius);
        this.fire.spawn({ at: p, life: 380, size: [0.11, 0.02], color: [fx.colors[j % 2], fx.colors[(j + 1) % 2]], alpha: [1, 0] });
      }
      return k < 1;
    });
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      if (!detail.missed) {
        this.burst(aim, fx, { fire: 35, smoke: 10, speed: 2.4 });
      }
    }
    return since >= fx.duration + fx.travel && job.heads.length === 0;
  },

  // Explosão de fumaça no PokeProf que desmaiou (uma vez): anel de fumaça
  // espalhando pelo chão, coluna subindo e fagulhas.
  runPoof(job) {
    const at = this.tmp;
    const creature = this.creatureOf(job.detail.target);
    if (!creature) {
      return true;
    }
    creature.object3D.getWorldPosition(at);
    const height = creatureHeight(creature);
    const { fx } = job;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const speed = rand(1.2, 2);
      this.smoke.spawn({
        at: new THREE.Vector3(at.x + Math.cos(a) * 0.15, at.y + 0.1, at.z + Math.sin(a) * 0.15),
        vel: [Math.cos(a) * speed, rand(0.1, 0.4), Math.sin(a) * speed], life: rand(900, 1400),
        size: [0.35, 0.9], color: [fx.smoke, fx.smoke], alpha: [0.75, 0], drag: 2.5,
      });
    }
    for (let i = 0; i < 40; i++) {
      this.smoke.spawn({
        at: new THREE.Vector3(at.x + rand(-0.3, 0.3), at.y + rand(0.05, height * 0.5), at.z + rand(-0.3, 0.3)),
        vel: [rand(-0.5, 0.5), rand(0.4, 1.4), rand(-0.5, 0.5)], life: rand(1000, 1700),
        size: [0.4, 1.1], color: [fx.smoke, fx.smoke], alpha: [0.8, 0], drag: 1.5,
      });
    }
    this.burst(at.clone().setY(at.y + height * 0.25), fx, { fire: 45, smoke: 0, speed: 3, scale: 1.1 });
    return true;
  },

  // Onda de choque rasteira (Sai Cachorro): anéis no chão saem um atrás do
  // outro do ponto de batida e correm até o alvo, crescendo; poeira e faíscas
  // pelo caminho; no impacto, explosão de faíscas no alvo.
  runQuake(job, dt) {
    const { fx, detail } = job;
    job.rings = job.rings || [];
    const target = this.creatureOf(detail.target);
    if (!target) {
      this.clearJob(job);
      return true;
    }
    if (!job.launched) {
      job.launched = true;
      const from = new THREE.Vector3();
      const ground = new THREE.Vector3();
      target.object3D.getWorldPosition(ground);
      if (!this.originOf(detail.player, fx.origin, from)) {
        return true;
      }
      const aim = new THREE.Vector3();
      this.aimOf(detail.target, aim);
      job.from = new THREE.Vector3(from.x, ground.y + 0.02, from.z);
      const dest = this.destination(job, from, aim);
      job.to = new THREE.Vector3(dest.x, ground.y + 0.02, dest.z);
      this.burst(job.from, fx, { fire: 18, smoke: 14, speed: 1.6, scale: 0.9 });
    }
    const since = job.t - fx.launchAt;
    const spacing = 90;
    while (job.rings.length < fx.rings && since >= job.rings.length * spacing) {
      const material = new THREE.MeshBasicMaterial({
        color: fx.color, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.ringGeometry, material);
      mesh.rotation.x = -Math.PI / 2;           // deitado no chão
      this.el.sceneEl.object3D.add(mesh);
      job.rings.push({ mesh, age: 0 });
    }
    job.rings.forEach((ring) => {
      ring.age += dt * 1000;
      const k = Math.min(1, ring.age / fx.travel);
      ring.mesh.position.lerpVectors(job.from, job.to, k);
      ring.mesh.scale.setScalar(0.8 + 2.2 * k);
      ring.mesh.material.opacity = 0.9 * (1 - k * k);
      if (k < 1 && Math.random() < 0.5) {
        const p = ring.mesh.position;
        this.smoke.spawn({
          at: p, vel: [rand(-0.3, 0.3), rand(0.2, 0.6), rand(-0.3, 0.3)], life: rand(400, 650),
          size: [0.08, 0.3], color: [fx.smoke, fx.smoke], alpha: [0.5, 0],
        });
        this.fire.spawn({
          at: p, vel: [rand(-0.6, 0.6), rand(0.5, 1.4), rand(-0.6, 0.6)], life: rand(200, 350),
          size: [0.06, 0.01], color: [fx.fire[0], fx.fire[1]], alpha: [1, 0], gravity: -3,
        });
      }
    });
    if (!job.impacted && since >= fx.travel) {
      job.impacted = true;
      const aim = new THREE.Vector3();
      if (!detail.missed && this.aimOf(detail.target, aim)) {
        this.burst(aim, fx, { fire: 40, smoke: 10, speed: 2.6 });
      }
    }
    const lastDone = since >= (fx.rings - 1) * spacing + fx.travel;
    if (lastDone) {
      this.clearJob(job);
      return true;
    }
    return false;
  },

  // Que?: pontos de interrogação girando sobre a cabeça do alvo (de frente
  // para a câmera), com faíscas elétricas, durante `duration` ms.
  runDizzy(job, dt) {
    const { fx, detail } = job;
    const head = new THREE.Vector3();
    if (!this.topOf(detail.target, head)) {
      this.clearJob(job);
      return true;
    }
    const since = job.t - fx.launchAt;
    if (!job.launched) {
      job.launched = true;
      job.marks = Array.from({ length: fx.marks }, (_, i) => {
        const text = createEntity("a-text", {
          // wrap-count 4 como as letras da Risada (2 deixava o "?" virar uma placa)
          class: "vfx-dizzy-mark", value: "?", align: "center", color: fx.color, width: 1.6, "wrap-count": 4,
          position: vec3(head.x, head.y, head.z),
        });
        this.el.sceneEl.appendChild(text);
        return { text, phase: (i * Math.PI * 2) / fx.marks };
      });
      job.text = null;
    }
    const camera = this.el.sceneEl.camera;
    camera.getWorldPosition(this.cameraPos);
    const radius = detail.missed ? 0 : 0.28;
    const fade = Math.min(1, (fx.duration - since) / 300);
    job.marks.forEach((mark) => {
      const a = mark.phase + since / 1000 * 3.2;
      const o = mark.text.object3D;
      o.position.set(head.x + Math.cos(a) * radius, head.y + 0.12 + Math.sin(since / 200 + mark.phase) * 0.04,
        head.z + Math.sin(a) * radius);
      o.lookAt(this.cameraPos);
      o.scale.setScalar(Math.max(0.01, Math.min(1, since / 200) * fade));
      if (!detail.missed && Math.random() < 0.15) {
        this.fire.spawn({
          at: o.position, vel: [rand(-0.5, 0.5), rand(-0.2, 0.6), rand(-0.5, 0.5)], life: 220,
          size: [0.05, 0.01], color: [fx.fire[0], fx.fire[1]], alpha: [1, 0],
        });
      }
    });
    if (since >= fx.duration) {
      this.clearJob(job);
      return true;
    }
    return false;
  },

  removeRing(ring) {
    this.el.sceneEl.object3D.remove(ring.mesh);
    ring.mesh.material.dispose();
    ring.text?.remove();
  },

  clearJob(job) {
    job.text?.remove();
    (job.marks || []).forEach((mark) => mark.text.remove());
    job.marks = [];
    (job.rings || []).forEach((ring) => this.removeRing(ring));
    job.rings = [];
    (job.letters || []).forEach((letter) => letter.el.remove());
    job.letters = [];
    if (job.object) {
      this.el.sceneEl.object3D.remove(job.object);
      job.object = null;
    }
  },

  // ---------------- laço ----------------

  tick(time, delta) {
    const dt = frameSeconds(delta);
    if (this.jobs.length) {
      this.jobs = this.jobs.filter((job) => {
        job.t += delta;
        if (job.t < job.fx.launchAt) {
          return true;
        }
        const run = {
          projectile: this.runProjectile, stream: this.runStream, mark: this.runMark,
          model: this.runModel, shout: this.runShout, cloud: this.runCloud,
          run: this.runRun, bolt: this.runBolt, spiral: this.runSpiral, poof: this.runPoof,
          laugh: this.runLaugh, quake: this.runQuake, dizzy: this.runDizzy,
          screen: this.runScreen, drop: this.runDrop,
        }[job.fx.kind];
        const done = run ? run.call(this, job, dt) : true;
        return !done;
      });
    }
    if (this.fire.count || this.smoke.count) {
      this.updateScale();
      this.fire.update(dt);
      this.smoke.update(dt);
    }
  },

  // Tamanho das partículas em pixels: altura da imagem (por olho no VR) ×
  // projeção vertical da câmera.
  updateScale() {
    const renderer = this.el.sceneEl.renderer;
    let scale;
    const xrCamera = renderer.xr?.isPresenting ? renderer.xr.getCamera() : null;
    if (xrCamera?.cameras?.length) {
      const eye = xrCamera.cameras[0];
      scale = (eye.viewport?.w || 1000) / 2 * eye.projectionMatrix.elements[5];
    } else {
      renderer.getDrawingBufferSize(this.size);
      scale = this.size.y / 2 * this.el.sceneEl.camera.projectionMatrix.elements[5];
    }
    this.fire.material.uniforms.scale.value = scale;
    this.smoke.material.uniforms.scale.value = scale;
  },

  clear() {
    this.jobs.forEach((job) => this.clearJob(job));
    this.jobs = [];
    this.fire.clear();
    this.smoke.clear();
  },

  remove() {
    this.el.sceneEl.removeEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    this.el.sceneEl.removeEventListener(EVENTS.GAME_RESET, this.onGameReset);
    this.clear();
    this.el.object3D.remove(this.smoke.points, this.fire.points);
    [this.fire, this.smoke].forEach((pool) => {
      pool.points.geometry.dispose();
      pool.material.dispose();
    });
    this.ringGeometry.dispose();
  },
});
