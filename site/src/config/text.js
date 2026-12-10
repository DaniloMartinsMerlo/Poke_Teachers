// Escala única de texto dos painéis (HUD de batalha, cartões, menu inicial).
// Tamanho = largura aparente de um caractere, em GRAUS do campo de visão:
// vale igual para painéis em distâncias e escalas diferentes (o
// `wrap-count` de cada texto sai de domain/text.js → wrapCount).
// 10/12: antes iam de 0,41° a 2,5° sem padrão; o mínimo subiu para 0,65°.
export const TEXT_SIZES = Object.freeze({
  display: 2.4, // título do menu, resultado do fim de jogo
  title: 1.1, // títulos, subtítulos, nome no cartão, botões grandes do menu
  body: 0.85, // botões do HUD, status, texto do tutorial
  small: 0.65, // detalhes dos botões, registro, dados do cartão
});
