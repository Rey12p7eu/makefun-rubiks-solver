// Rubik's Cube solver for make.fun "Build the best Rubik's Cube solver, 6 December 2026".
// Two-phase (Kociemba/cubejs) solver, run several times per cube and the shortest kept:
//   1. first:true  — a guaranteed solution (fast, ~22 moves), the fallback.
//   2. first:false with a node budget on the cube itself.
//   3. first:false with a node budget on the INVERSE cube; the solution is inverted back.
//      (The search order interacts differently with the inverse state, often finding
//      a shorter solution; e.g. on the practice set i010 went 21 -> 16.)
// Deterministic: node budgets only, no clock, no unseeded randomness. A final
// simplification pass cancels/combines consecutive moves on the same face (a safety
// net; the two-phase search already avoids those).
// Run: node main.ts   (env MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR, defaults /input /output)

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES = 10_000_000; // node budget per first:false search (cube and inverse each)
const MAX_LEN = 22;

/** The inverse cube in cubie form: cp/co/ep/eo inverted. */
function inverseCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

/** Invert a move list: reverse order, invert each move (power 0 <-> 2, 1 stays). */
function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const f = (m / 3) | 0;
    const p = m % 3;
    out[i] = f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
  }
  return out;
}

/** Combine/cancel consecutive moves on the same face. Power: 0=1 quarter, 1=2, 2=3. */
function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const f = (m / 3) | 0;
    const q = (m % 3) + 1; // quarters
    if (out.length > 0 && ((out[out.length - 1] / 3) | 0) === f) {
      const prev = out.pop();
      const pq = (prev % 3) + 1;
      const total = (q + pq) % 4;
      if (total === 1) out.push(f * 3 + 0);
      else if (total === 2) out.push(f * 3 + 1);
      else if (total === 3) out.push(f * 3 + 2);
      // total === 0: they cancel entirely
    } else {
      out.push(m);
    }
  }
  return out;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // 1. Guaranteed fallback: the first solution (fast).
  let best = solve(cube, { maxLength: MAX_LEN, first: true }).moves;
  if (best === null) throw new Error(`${id}: no solution found`);

  // 2. Keep searching the cube itself for a shorter one.
  const direct = solve(cube, { maxLength: MAX_LEN, nodes: NODES, first: false }).moves;
  if (direct !== null && direct.length < best.length) best = direct;

  // 3. Same search on the inverse cube; invert the solution back.
  const invSol = solve(inverseCube(cube), { maxLength: MAX_LEN, nodes: NODES, first: false }).moves;
  if (invSol !== null) {
    const back = invertMoves(invSol);
    if (back.length < best.length) best = back;
  }

  best = simplify(best);
  // Safety: never emit a solution that does not solve the cube.
  if (!cube.clone().apply(best).isSolved()) throw new Error(`${id}: solution does not solve the cube`);

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
