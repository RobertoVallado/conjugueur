/// <reference lib="webworker" />
// Runs off the main thread: fetches the dataset, parses it and builds the reverse
// form index, then answers search and verb requests. The page never blocks on it.
import { Dataset } from './dataset-core';
import type { ToWorker, FromWorker } from './dataset';

let ds: Dataset | null = null;
const pending: ToWorker[] = [];
const post = (m: FromWorker) => postMessage(m);

function handle(m: ToWorker) {
	if (!ds) return void pending.push(m);
	if (m.type === 'search') post({ type: 'search', id: m.id, hits: ds.search(m.q) });
	else if (m.type === 'verb') post({ type: 'verb', id: m.id, verb: ds.doc(m.inf) });
	else if (m.type === 'group') post({ type: 'group', id: m.id, index: ds.group(m.group) });
}

onmessage = async (e: MessageEvent<ToWorker>) => {
	const m = e.data;
	if (m.type !== 'init') return handle(m);
	try {
		const res = await fetch(m.url);
		if (!res.ok) throw new Error(`dataset ${res.status}`);
		ds = new Dataset(await res.text());
		post({ type: 'ready', aux: ds.aux() });
		pending.splice(0).forEach(handle);
		// Big chunks: there is no page to keep responsive here, only queued queries.
		await ds.buildFormIndex(1000);
		post({ type: 'indexed' });
	} catch (err) {
		post({ type: 'error', message: String(err) });
	}
};
