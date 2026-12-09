// Regras da seleção do time (3 PokeProfs entre os disponíveis), sem
// A-Frame: testáveis no Node.

/**
 * Marca/desmarca `name` na escolha: se já está, sai; se não está e ainda
 * cabe (menos de `size`), entra no fim (a ordem vira a ordem das bolas).
 * Retorna uma lista nova.
 */
export function togglePick(picks, name, size) {
  if (picks.includes(name)) {
    return picks.filter((n) => n !== name);
  }
  return picks.length < size ? [...picks, name] : [...picks];
}

/** Escolha completa (exatamente `size` professores)? */
export function isTeamComplete(picks, size) {
  return picks.length === size;
}

/**
 * Time válido: `size` nomes distintos, todos entre `names`.
 * (Usado para validar o time que chega pela rede.)
 */
export function isValidTeam(team, names, size) {
  return Array.isArray(team)
    && team.length === size
    && new Set(team).size === size
    && team.every((name) => typeof name === "string" && names.includes(name));
}

/**
 * Sorteia `size` professores distintos de `names` (o computador escolhe o
 * time dele sem olhar o do jogador). `random` injetável para teste.
 */
export function randomTeam(names, size, random = Math.random) {
  const pool = [...names];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, size);
}
