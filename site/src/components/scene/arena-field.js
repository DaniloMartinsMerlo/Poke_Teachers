import { COLORS, FIELD, FLOOR_LAYER, GROUND_SIZE, LINE_WIDTH, SAND, TRAINER_BOX_Z, WALL } from "../../config/arena.js";
import { createEntity, vec3 } from "../../utils/entity.js";

// Chão da arena: grama, quadra de areia (todo o lado de dentro da cerca),
// linhas do campo e os boxes dos treinadores.

const layer = (index) => +(index * FLOOR_LAYER).toFixed(3);

function floorPlane({ x = 0, z = 0, level, width, height, color, material }) {
  return createEntity("a-plane", {
    position: vec3(x, layer(level), z),
    rotation: "-90 0 0",
    width,
    height,
    ...(material ? { material } : { color }),
  });
}

const line = (x, z, width, height) => floorPlane({ x, z, level: 3, width, height, color: COLORS.line });

function fieldLines() {
  const halfW = FIELD.width / 2;
  const halfL = FIELD.length / 2;
  return createEntity("a-entity", { class: "field-lines" }, [
    line(-halfW, 0, LINE_WIDTH, FIELD.length + LINE_WIDTH),
    line(halfW, 0, LINE_WIDTH, FIELD.length + LINE_WIDTH),
    line(0, -halfL, FIELD.width + LINE_WIDTH, LINE_WIDTH),
    line(0, halfL, FIELD.width + LINE_WIDTH, LINE_WIDTH),
    line(0, 0, FIELD.width, LINE_WIDTH),
  ]);
}

// Contorno branco do box (a areia aparece por dentro).
function trainerBox(z) {
  const w = 2.2;
  const h = 1.6;
  return createEntity("a-entity", { class: "trainer-box", position: vec3(0, 0, z) }, [
    line(-w / 2, 0, LINE_WIDTH, h),
    line(w / 2, 0, LINE_WIDTH, h),
    line(0, -h / 2, w, LINE_WIDTH),
    line(0, h / 2, w, LINE_WIDTH),
  ]);
}

function sand() {
  const width = 2 * WALL.innerHalfWidth;
  const length = 2 * WALL.innerHalfLength;
  return floorPlane({
    level: 1, width, height: length,
    material: `src: url(${SAND.src}); repeat: ${width / SAND.tile} ${length / SAND.tile}; roughness: 1`,
  });
}

AFRAME.registerComponent("arena-field", {
  init() {
    [
      floorPlane({ level: 0, width: GROUND_SIZE, height: GROUND_SIZE, color: COLORS.grass }),
      sand(),
      fieldLines(),
      trainerBox(TRAINER_BOX_Z),
      trainerBox(-TRAINER_BOX_Z),
    ].forEach((child) => this.el.appendChild(child));
  },
});
