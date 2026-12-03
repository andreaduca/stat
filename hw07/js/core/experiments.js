/* experiments.js — the seeded simulations of hw07, cheap enough to run on the page: the pair tables of the
   four generators (generators page and essay) and the independent streams of the causal models. Pure, no DOM:
   runs under Node too, so each can be checked in a scratch script. (The longer hw07 had a Web Worker for
   repeated runs; it went when the homework was shortened, Dec 2026.) */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { source, serialTable } from './generators.js';

/** One id per experiment, so each draws an independent stream from the same seed. The numbers are kept from the
 *  longer version, so the remaining simulations draw exactly the same values as before. */
export const ID = { fourTables: 10, causal: 20 };

/** An independent generator for one experiment and run: (seed ⊕ (id·1000 + run + 1)·φ) through
 *  the splitmix32 seeding of SeededRng, so nearby ids and runs give unrelated streams. */
export const stream = (seed, id, sub = 0) => new SeededRng((seed ^ Math.imul(id * 1000 + sub + 1, 0x9e3779b9)) >>> 0);

/* ---------- the generators page (cheap enough for the main thread) ---------- */

/** The four serial tables of E5, N non-overlapping pairs each. The LCG is seeded with the page
 *  seed itself (its low bits fail for every seed; seed 12345 is the reference of draft §8.2),
 *  xoshiro and the sticky generator with their own sub-streams. Category: simulation. */
export function generatorTables({ seed, N, eps, k = 16 }) {
  const seeds = { good: stream(seed, ID.fourTables, 0).u32(), lcgLow: seed, lcgHigh: seed, sticky: stream(seed, ID.fourTables, 1).u32() };
  return ['good', 'lcgLow', 'lcgHigh', 'sticky'].map((kind) => ({ kind, table: serialTable(source(kind, { seed: seeds[kind], k, eps }), N, k) }));
}
