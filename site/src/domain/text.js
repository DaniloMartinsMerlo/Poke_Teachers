// Tamanho de texto (sem A-Frame).

/**
 * `wrap-count` do a-text para que cada caractere apareça com `sizeDeg` graus
 * para quem olha de `distance` (na mesma unidade de `width`).
 * @param {number} width largura do a-text
 * @param {number} sizeDeg largura aparente de um caractere (config/text.js)
 * @param {number} distance distância do olho ao texto
 */
export function wrapCount(width, sizeDeg, distance) {
  const charWidth = distance * Math.tan((sizeDeg * Math.PI) / 180);
  return Math.max(1, Math.round(width / charWidth));
}
