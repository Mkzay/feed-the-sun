/** Plays many games at once, one worker per processor core. Each job: { name, kind: 'one' | 'three', plan, bargain, tweak }.
 *  `tweak` changes numbers for that job only, such as { LONG: { burns: [5, 5, 6] }, OMENS: { slow: { extraBurn: 0 } } }. */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
if (!isMainThread && workerData?.crowd) {
  const P = await import('./plans.mjs'), R = await import('../../src/engine/rules.ts');
  parentPort.on('message', ({ i, job, N, seed }) => {
    const keep = structuredClone({ LONG: R.LONG, RULES: R.RULES, OMENS: R.OMENS, STOCK: R.STOCK }); for (const [k, v] of Object.entries(job.tweak ?? {})) for (const [a, b] of Object.entries(v)) R[k][a] = k === 'OMENS' ? { ...R[k][a], ...b } : b;
    const base = job.kind === 'three' ? P.long : P.usual, plan = { ...base, ...job.plan, ...(job.kind === 'three' ? { bargain: job.only ? P.only(job.only) : P.bargains[job.bargain ?? 'always pay in years'] } : {}) };
    const out = job.kind === 'three' ? P.stat3(plan, N, seed) : P.stat(plan, N, seed); for (const k of Object.keys(keep)) for (const a of Object.keys(R[k])) R[k][a] = keep[k][a]; parentPort.postMessage({ i, out });
  });
}
export async function crowd(jobs, N = 1500, seed = 1) {
  const out = Array(jobs.length), cores = Math.max(1, Math.min(jobs.length, availableParallelism() - 2)); let next = 0;
  await Promise.all(Array.from({ length: cores }, () => new Promise((done, bad) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { crowd: true } }); const give = () => { if (next >= jobs.length) return void w.terminate().then(done); const i = next++; w.postMessage({ i, job: jobs[i], N, seed }); }; w.on('message', m => { out[m.i] = m.out; give(); }); w.on('error', bad); give(); }))); return out;
}
