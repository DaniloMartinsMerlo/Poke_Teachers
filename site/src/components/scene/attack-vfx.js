import { EVENTS } from "../../config/constants.js";
import {
  ATTACK_FX,
  FX_AIM_RATIO,
  MARK_DURATION,
  MAX_PARTICLES,
  MISS_OFFSET,
} from "../../config/vfx.js";
import { creatureHeight } from "../../config/pokemon.js";
import { ACTION_KINDS } from "../../domain/turn.js";
import { createEntity, vec3 } from "../../utils/entity.js";
import { frameSeconds } from "../../utils/time.js";

// Efeitos visuais dos golpes (config/vfx.js): ao receber TURN_ACTION de um
// golpe com efeito, sai fogo/fumaça do ponto do modelo do atacante (ponta da
// caneta, bigode) até o PokeProf alvo; golpe que erra passa ao lado. Roda nos
// dois aparelhos da partida online, porque os dois recebem TURN_ACTION.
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
    this.onTurnAction = (event) => this.start(event.detail);
    this.onGameReset = () => this.clear();
    this.el.sceneEl.addEventListener(EVENTS.TURN_ACTION, this.onTurnAction);
    this.el.sceneEl.addEventListener(EVENTS.GAME_RESET, this.onGameReset);
  },

  start(detail) {
    const fx = detail?.kind === ACTION_KINDS.ATTACK ? ATTACK_FX[detail.id] : null;
    if (fx) {
      this.jobs.push({ fx, detail, t: 0, launched: false, impacted: false });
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
    p.y += Math.sin(Math.PI * k) * 0.25;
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

  // ---------------- laço ----------------

  tick(time, delta) {
    const dt = frameSeconds(delta);
    if (this.jobs.length) {
      this.jobs = this.jobs.filter((job) => {
        job.t += delta;
        if (job.t < job.fx.launchAt) {
          return true;
        }
        const done = job.fx.kind === "projectile" ? this.runProjectile(job, dt)
          : job.fx.kind === "stream" ? this.runStream(job, dt)
            : this.runMark(job);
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
    this.jobs.forEach((job) => job.text?.remove());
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
  },
});
