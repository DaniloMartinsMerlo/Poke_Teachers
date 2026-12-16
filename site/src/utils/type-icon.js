// Símbolo de cada tipo (Fogo = chama, Fada = estrela, Grama = folha, Agua =
// gota, Eletrico = raio, Metal = engrenagem), desenhado num canvas 2D: a fonte
// do A-Frame não tem esses glifos. Usado no hexágono de vantagens (type-chart)
// e nos botões de ataque do HUD (typeIconSrc).

const INK = "#1f2a44";
const ICON_PX = 128;

// Contorno de cada símbolo num quadrado de -50 a 50 (y para baixo).
const PATHS = {
  fogo(ctx) {
    ctx.moveTo(0, -50);
    ctx.bezierCurveTo(25, -20, 42, 5, 32, 28);
    ctx.bezierCurveTo(24, 48, -24, 48, -32, 28);
    ctx.bezierCurveTo(-40, 10, -28, -8, -18, -22);
    ctx.bezierCurveTo(-16, -6, -8, 2, -2, 2);
    ctx.bezierCurveTo(-8, -18, -6, -34, 0, -50);
  },
  agua(ctx) {
    ctx.moveTo(0, -48);
    ctx.bezierCurveTo(18, -20, 34, 0, 34, 16);
    ctx.arc(0, 16, 34, 0, Math.PI);
    ctx.bezierCurveTo(-34, 0, -18, -20, 0, -48);
  },
  grama(ctx) {
    ctx.moveTo(-40, 40);
    ctx.bezierCurveTo(-42, -10, 0, -46, 44, -44);
    ctx.bezierCurveTo(46, 0, 10, 42, -40, 40);
  },
  eletrico(ctx) {
    [[14, -50], [-28, 8], [-2, 8], [-14, 50], [28, -12], [2, -12]]
      .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  },
  metal(ctx) {
    const teeth = 8;
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * 2 * Math.PI;
      const r = i % 4 < 2 ? 46 : 34;
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.closePath();
    ctx.moveTo(15, 0);
    ctx.arc(0, 0, 15, 0, 2 * Math.PI, true);
  },
  fada(ctx) {
    // Estrela mágica de 4 pontas (brilho de fada).
    ctx.moveTo(0, -50);
    ctx.quadraticCurveTo(6, -6, 50, 0);
    ctx.quadraticCurveTo(6, 6, 0, 50);
    ctx.quadraticCurveTo(-6, 6, -50, 0);
    ctx.quadraticCurveTo(-6, -6, 0, -50);
  },
};

/** Desenha o símbolo de `type` centrado em (x, y), com `size` px de lado. */
export function drawTypeSymbol(ctx, type, x, y, size, color = INK) {
  const path = PATHS[type];
  if (!path) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.beginPath();
  path(ctx);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill("evenodd");
  if (type === "grama") {
    // Nervura da folha.
    ctx.beginPath();
    ctx.moveTo(-40, 40);
    ctx.quadraticCurveTo(0, 0, 30, -30);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.restore();
}

const cache = new Map();

/**
 * Ícone do tipo (círculo na cor do tipo com o símbolo) como data URL, para
 * `a-image`. Gerado uma vez por tipo.
 */
export function typeIconSrc(type, color) {
  if (!cache.has(type)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = ICON_PX;
    const ctx = canvas.getContext("2d");
    const c = ICON_PX / 2;
    ctx.beginPath();
    ctx.arc(c, c, c - 4, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    drawTypeSymbol(ctx, type, c, c, ICON_PX * 0.58);
    cache.set(type, canvas.toDataURL());
  }
  return cache.get(type);
}
