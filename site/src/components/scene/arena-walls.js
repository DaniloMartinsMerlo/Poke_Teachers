import { ARENA_MODELS, WALL } from "../../config/arena.js";
import { PLAYER_OBSTACLE_CLASS } from "../../config/constants.js";
import { createEntity, vec3 } from "../../utils/entity.js";

// Cerca da quadra: o modelo do Blender (base de blocos + tela amarela, como
// as grades do Inteli) e, na mesma linha, uma caixa invisível por lado com:
//   - corpo físico: as pokébolas arremessadas ficam dentro da arena;
//   - classe "player-obstacle": o jogador não atravessa.

function wall({ x, z, width, depth }) {
  return createEntity("a-box", {
    class: PLAYER_OBSTACLE_CLASS,
    position: vec3(x, WALL.height / 2, z),
    width,
    height: WALL.height,
    depth,
    visible: false,
    "physics-body": "shape: box; mass: 0; material: wood",
  });
}

AFRAME.registerComponent("arena-walls", {
  init() {
    const { innerHalfWidth, innerHalfLength, thickness } = WALL;
    const sideX = innerHalfWidth + thickness / 2;
    const endZ = innerHalfLength + thickness / 2;
    // As laterais vão até as quinas; as de fundo encaixam entre elas.
    const sideDepth = 2 * (innerHalfLength + thickness);
    const endWidth = 2 * innerHalfWidth;

    [
      wall({ x: -sideX, z: 0, width: thickness, depth: sideDepth }),
      wall({ x: sideX, z: 0, width: thickness, depth: sideDepth }),
      wall({ x: 0, z: -endZ, width: endWidth, depth: thickness }),
      wall({ x: 0, z: endZ, width: endWidth, depth: thickness }),
      createEntity("a-entity", { "gltf-model": `url(${ARENA_MODELS.fence})`, "alpha-coverage": "" }),
    ].forEach((child) => this.el.appendChild(child));
  },
});
