// Main-thread client for the dataset. The data lives in a Web Worker
// (dataset.worker.ts); the page only sends small requests and gets small answers.
import { browser } from '$app/env';
import { DATASET_URL } from './dataset-url';
import type { Group } from './groups';
import type { AuxDocs, GroupIndex, SearchHit, VerbDoc, VerbPage } from './types';

export type ToWorker =
	| { type: 'init'; url: string }
	| { type: 'search'; id: number; q: string }
	| { type: 'verb'; id: number; inf: string }
	| { type: 'group'; id: number; group: Group };

export type FromWorker =
	| { type: 'ready'; aux: AuxDocs }
	| { type: 'indexed' }
	| { type: 'error'; message: string }
	| { type: 'search'; id: number; hits: SearchHit[] }
	| { type: 'verb'; id: number; verb: VerbDoc | null }
	| { type: 'group'; id: number; index: GroupIndex };

type Request = Extract<ToWorker, { id: number }>;
type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

let worker: Worker | null = null;
let aux: AuxDocs | null = null;
let failure: Error | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
const verbCache = new Map<string, VerbDoc>();
let markReady: () => void;
let markIndexed: () => void;
const ready = new Promise<void>((r) => (markReady = r));
const indexed = new Promise<void>((r) => (markIndexed = r));

/** The dataset could not load: fail every waiting request instead of leaving it hanging. */
function fail(message: string) {
	failure = new Error(message);
	console.error('[dataset]', message);
	for (const w of waiting.values()) w.reject(failure);
	waiting.clear();
}

function receive(m: FromWorker) {
	if (m.type === 'ready') {
		aux = m.aux;
		markReady();
	}
	else if (m.type === 'indexed') markIndexed();
	else if (m.type === 'error') fail(m.message);
	else {
		waiting.get(m.id)?.resolve(m.type === 'search' ? m.hits : m.type === 'verb' ? m.verb : m.index);
		waiting.delete(m.id);
	}
}

/** Start loading once (idempotent). Call after first paint. */
export function startDataset() {
	if (worker) return;
	worker = new Worker(new URL('./dataset.worker.ts', import.meta.url), { type: 'module' });
	worker.onmessage = (e: MessageEvent<FromWorker>) => receive(e.data);
	worker.onerror = () => fail('worker failed to start');
	const url = new URL(DATASET_URL, location.href).href;
	worker.postMessage({ type: 'init', url } satisfies ToWorker);
}

function ask<T>(m: WithoutId<Request>): Promise<T> {
	if (failure) return Promise.reject(failure);
	const id = ++nextId;
	return new Promise<T>((resolve, reject) => {
		waiting.set(id, { resolve: resolve as (v: unknown) => void, reject });
		worker!.postMessage({ ...m, id } as ToWorker);
	});
}

export const whenIndexed = () => indexed;

/**
 * Data for a page load. In the browser, once the dataset is parsed: local, no network.
 * Otherwise the prerendered JSON at `url` (on first load SvelteKit replays it from the
 * HTML). If that request fails because the browser is offline, wait for the dataset,
 * which the service worker keeps. Null means not found.
 */
export async function loadData<T>(fetch: typeof globalThis.fetch, url: string, local: () => Promise<T | null>): Promise<T | null> {
	if (browser && aux) return local();
	let res: Response;
	try {
		res = await fetch(url);
	} catch (e) {
		if (!browser) throw e;
		startDataset();
		await ready;
		return local();
	}
	return res.ok ? res.json() : null;
}

export function search(q: string): Promise<SearchHit[]> {
	return ask<SearchHit[]>({ type: 'search', q });
}

/** One group's infinitives by letter. Names only: no forms are decoded. */
export function getGroup(group: Group): Promise<GroupIndex> {
	return ask<GroupIndex>({ type: 'group', group });
}

/** One verb plus the auxiliaries, from the worker (≈ 1 ms) or the main-thread cache. */
export async function getVerb(inf: string): Promise<VerbPage | null> {
	let verb = verbCache.get(inf) ?? null;
	if (!verb) {
		verb = await ask<VerbDoc | null>({ type: 'verb', inf });
		if (verb) verbCache.set(inf, verb);
	}
	return verb && aux ? { verb, aux } : null;
}
