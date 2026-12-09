// Regras de combate entre PokeProfs (sem A-Frame).

/** Tipos que `type` vence (`typeBeats[type]` pode ser um tipo ou uma lista). */
export function beatsOf(typeBeats, type) {
  const beats = typeBeats[type];
  if (!beats) return [];
  return Array.isArray(beats) ? beats : [beats];
}

/**
 * Multiplicador de vantagem por tipo: tipo a vence tipo b quando b está em
 * `typeBeats[a]`. Mesmo tipo ou sem tipo: 1.
 * @param {string | null} attackerType
 * @param {string | null} defenderType
 * @param {Record<string,string|string[]>} typeBeats
 * @param {{strong:number, weak:number}} rules
 */
export function advantageMultiplier(attackerType, defenderType, typeBeats, rules) {
  if (!attackerType || !defenderType) return 1;
  if (beatsOf(typeBeats, attackerType).includes(defenderType)) return rules.strong;
  if (beatsOf(typeBeats, defenderType).includes(attackerType)) return rules.weak;
  return 1;
}

/**
 * Dano de um ataque de `attacker` em `defender` (ver config/battle.js).
 * Os atributos devem ser os que valem no momento (com power-up).
 * @param {{type?:string|null, stats:{attack:number}}} attacker
 * @param {{type?:string|null, stats:{defense:number}}} defender
 * @param {number} power poder do ataque
 * @param {Record<string,string>} typeBeats
 * @param {{attackScale:number, defenseScale:number, strong:number, weak:number, minDamage:number}} rules
 */
export function calculateDamage(attacker, defender, power, typeBeats, rules) {
  const raw = power * (attacker.stats.attack / rules.attackScale);
  const reduced = raw * (rules.defenseScale / (rules.defenseScale + Math.max(0, defender.stats.defense)));
  const damage = reduced * advantageMultiplier(attacker.type, defender.type, typeBeats, rules);
  return Math.max(rules.minDamage, Math.round(damage));
}

/**
 * Ordem de ataque no turno: o mais rápido primeiro. Empate: sorteio
 * (`random` injetável para teste).
 * @template T
 * @param {T & {stats:{speed:number}}} a
 * @param {T & {stats:{speed:number}}} b
 * @returns {[T, T]}
 */
export function turnOrder(a, b, random = Math.random) {
  if (a.stats.speed !== b.stats.speed) {
    return a.stats.speed > b.stats.speed ? [a, b] : [b, a];
  }
  return random() < 0.5 ? [a, b] : [b, a];
}

/**
 * Duelo 1x1 até alguém desmaiar, sempre com o mesmo poder de ataque.
 * Usado no teste de balanceamento. Retorna o nome do vencedor.
 * @param {{name:string, type:string|null, stats:object}} fighterA
 * @param {{name:string, type:string|null, stats:object}} fighterB
 */
export function simulateDuel(fighterA, fighterB, power, typeBeats, rules, maxTurns = 1000) {
  const hp = new Map([[fighterA, fighterA.stats.hp], [fighterB, fighterB.stats.hp]]);
  // Empate de velocidade no teste: `a` começa (determinístico).
  const [first, second] = turnOrder(fighterA, fighterB, () => 0);
  for (let turn = 0; turn < maxTurns; turn++) {
    for (const [attacker, defender] of [[first, second], [second, first]]) {
      hp.set(defender, hp.get(defender) - calculateDamage(attacker, defender, power, typeBeats, rules));
      if (hp.get(defender) <= 0) {
        return attacker.name;
      }
    }
  }
  return null;
}

/**
 * O mapa de vantagens é válido? Todo tipo vence e perde de pelo menos um,
 * ninguém vence a si mesmo e não há vantagem mútua (a > b e b > a).
 * @param {Record<string,string|string[]>} beats
 * @param {string[]} names
 */
export function isValidAdvantageMap(beats, names) {
  if (names.length < 2) return false;
  return names.every((name) => {
    const wins = beatsOf(beats, name);
    const losses = names.filter((other) => beatsOf(beats, other).includes(name));
    return wins.length > 0 && losses.length > 0
      && wins.every((w) => names.includes(w) && w !== name && !beatsOf(beats, w).includes(name));
  });
}
