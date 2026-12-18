import { afterAll, describe, expect, it } from 'vitest';
import { Dataset } from '../src/lib/dataset-core';
import { conjugate } from '../src/lib/conjugate';
import { datasetText } from './fixture';

// Performance budgets as tests (desktop CPU). See app/PERF.md.
// A cheap phone is ~4–6× slower, so these leave room for that.
const rows: { step: string; median_ms: number; budget_ms: number }[] = [];

async function time(step: string, budget: number, fn: () => unknown, runs = 30) {
	for (let i = 0; i < 3; i++) await fn(); // warm up the JIT
	const t: number[] = [];
	for (let i = 0; i < runs; i++) {
		const s = performance.now();
		await fn();
		t.push(performance.now() - s);
	}
	t.sort((a, b) => a - b);
	const median = +t[t.length >> 1].toFixed(3);
	rows.push({ step, median_ms: median, budget_ms: budget });
	expect(median, `${step}: ${median} ms > budget ${budget} ms`).toBeLessThanOrEqual(budget);
}

const ds = new Dataset(datasetText);
await ds.buildFormIndex();
const aux = ds.aux();

describe('first load (once per visit, off the main thread after phase 1)', () => {
	it('parse dataset', () => time('parse dataset', 60, () => new Dataset(datasetText), 10));
	it('parse + form index', () => time('parse + form index', 400, () => new Dataset(datasetText).buildFormIndex(), 3), 30_000);
});

describe('per keystroke (budget: well inside one 16 ms frame)', () => {
	for (const q of ['a', 'al', 'aller', 'irions', 'apeller', 'manjer', 'zzzzzz'])
		it(`search "${q}"`, () => time(`search "${q}"`, 4, () => ds.search(q)));
});

describe('per navigation', () => {
	let i = 0;
	it('decode + conjugate a new verb', () =>
		time('decode + conjugate new verb', 1, () => {
			const v = ds.verbs[(i++ * 997) % ds.verbs.length];
			conjugate(ds.doc(v.infinitive)!, aux, 'active', 'simple');
		}, 200));
});

afterAll(() => console.table(rows));
