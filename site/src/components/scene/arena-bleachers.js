import { ARENA_MODELS, BLEACHERS } from "../../config/arena.js";
import { createEntity, vec3 } from "../../utils/entity.js";

// Arquibancada de madeira do Inteli (lado esquerdo): o modelo do Blender
// (degraus, escada com corrimãos amarelos, "FUTURO" nos espelhos, grade no
// alto) e caixas físicas invisíveis com a forma dos degraus.
AFRAME.registerComponent("arena-bleachers", {
  init() {
    const { firstStepX, stepWidth, stepHeights, length, backWall } = BLEACHERS;
    const body = (x, width, height) => createEntity("a-box", {
      position: vec3(-x, height / 2, 0),
      width,
      height,
      depth: length,
      visible: false,
      "physics-body": "shape: box; mass: 0; material: wood",
    });
    [
      ...stepHeights.map((height, index) => body(firstStepX + (index + 0.5) * stepWidth, stepWidth, height)),
      body(backWall.x, backWall.width, backWall.height),
      createEntity("a-entity", { "gltf-model": `url(${ARENA_MODELS.bleachers})`, "alpha-coverage": "" }),
    ].forEach((child) => this.el.appendChild(child));
  },
});
