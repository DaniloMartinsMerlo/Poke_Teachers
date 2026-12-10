import { STRONG_MULTIPLIER } from "../../config/battle.js";
import { TEACHER_NAMES, TYPE_BEATS, TYPE_CHART_ORDER, TYPES, teacherType } from "../../config/teachers.js";
import { beatsOf } from "../../domain/combat.js";
import { drawTypeSymbol } from "../../utils/type-icon.js";

const CANVAS = 1024;
const INK = "#1f2a44";

// Pentágono de vantagens dos tipos, desenhado num canvas: um círculo por
// tipo (cor, símbolo, nome e professores) em TYPE_CHART_ORDER e uma seta de A para B
// quando A vence B (TYPE_BEATS). Plano de `size` m, frente +z.
AFRAME.registerComponent("type-chart", {
  schema: {
    size: { default: 0.8 },
  },

  init() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = CANVAS;
    this.arrows = TYPE_CHART_ORDER.flatMap((type) => beatsOf(TYPE_BEATS, type).map((beaten) => [type, beaten]));
    this.draw(canvas.getContext("2d"));
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = this.el.sceneEl.renderer.capabilities.getMaxAnisotropy();
    const { size } = this.data;
    this.el.setObject3D("mesh", new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: this.texture }),
    ));
  },

  draw(ctx) {
    const cx = CANVAS / 2, cy = 555, R = 314, r = 118;
    const at = {};
    TYPE_CHART_ORDER.forEach((type, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / TYPE_CHART_ORDER.length;
      at[type] = { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
    });

    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(0, 0, CANVAS, CANVAS);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 66px sans-serif";
    ctx.fillText("VANTAGENS", cx, 78);

    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = 10;
    for (const [from, to] of this.arrows) {
      const a = at[from], b = at[to];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      const sx = a.x + ux * (r + 8), sy = a.y + uy * (r + 8);
      const ex = b.x - ux * (r + 10), ey = b.y - uy * (r + 10);
      const head = 40, wing = 22;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex - ux * head * 0.8, ey - uy * head * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - ux * head - uy * wing, ey - uy * head + ux * wing);
      ctx.lineTo(ex - ux * head + uy * wing, ey - uy * head - ux * wing);
      ctx.closePath();
      ctx.fill();
    }

    for (const type of TYPE_CHART_ORDER) {
      const { x, y } = at[type];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = TYPES[type].color;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.stroke();
      // Mesmo símbolo dos botões de ataque do HUD.
      drawTypeSymbol(ctx, type, x, y - 56, 54);
      ctx.fillStyle = INK;
      ctx.font = "bold 44px sans-serif";
      ctx.fillText(TYPES[type].label, x, y + 12);
      ctx.font = "36px sans-serif";
      ctx.fillText(TEACHER_NAMES.filter((name) => teacherType(name) === type).join(", "), x, y + 56);
    }

    ctx.font = "bold 44px sans-serif";
    ctx.fillText(`A → B: A vence B (dano x${STRONG_MULTIPLIER})`, cx, 985);
  },

  remove() {
    const mesh = this.el.getObject3D("mesh");
    this.el.removeObject3D("mesh");
    mesh.geometry.dispose();
    mesh.material.dispose();
    this.texture.dispose();
  },
});
