import { ARENA_MODELS, BUILDING } from "../../config/arena.js";
import { createEntity, vec3 } from "../../utils/entity.js";

// Fachada do prédio do Inteli (lado direito, de frente para a quadra): o
// modelo do Blender e uma caixa física invisível do terraço até o fundo.
AFRAME.registerComponent("arena-building", {
  init() {
    const { front, terrace, depth, halfWidth, height } = BUILDING;
    [
      createEntity("a-box", {
        position: vec3(front - terrace + (terrace + depth) / 2, height / 2, 0),
        width: terrace + depth,
        height,
        depth: 2 * halfWidth,
        visible: false,
        "physics-body": "shape: box; mass: 0; material: wood",
      }),
      createEntity("a-entity", { "gltf-model": `url(${ARENA_MODELS.building})`, "alpha-coverage": "" }),
    ].forEach((child) => this.el.appendChild(child));
  },
});
