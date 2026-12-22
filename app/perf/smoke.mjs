// Headless check of the production build: search, reverse lookup, navigation, group lists,
// that nothing after the first load touches the network, and that the site works offline.
// Usage: npm run preview (in one shell), then: npm run smoke
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://localhost:4173';
const browser = await puppeteer.launch({
	executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
	args: ['--headless=new', '--no-sandbox']
});
const results = [];
const check = (name, ok, detail = '') => results.push({ check: name, ok: ok ? 'yes' : 'NO', detail });
try {
	const page = await browser.newPage();
	const requests = [];
	page.on('request', (r) => requests.push(r.url().replace(base, '')));
	await page.goto(base + '/verbe/lire', { waitUntil: 'networkidle0' });

	// The worker answers once the dataset is parsed and indexed.
	// Type a query and wait until the top result starts with what we expect (or time out).
	// The previous list stays visible until the new answer arrives, so wait for the change.
	const type = async (q, want) => {
		await page.$eval('#q', (el) => (el.value = ''));
		await page.focus('#q');
		await page.keyboard.type(q);
		await page
			.waitForFunction((w) => document.querySelector('#q-results li')?.innerText.replace(/\s+/g, ' ').startsWith(w), { timeout: 3000 }, want)
			.catch(() => {});
		return page.$eval('#q-results li', (li) => li.innerText.replace(/\s+/g, ' ')).catch(() => '(no results)');
	};
	await new Promise((r) => setTimeout(r, 1500)); // let the form index finish
	const after = requests.length;

	for (const [q, want] of [['manjer', 'manger'], ['irions', 'aller irions'], ['lûmes', 'lire lûmes'], ['etre', 'être']]) {
		const top = await type(q, want);
		check(`search "${q}"`, top.startsWith(want), top);
	}

	// Navigate via search + Enter, timing until the new verb is painted.
	for (const v of ['finir', 'prendre', 'aller']) {
		await page.$eval('#q', (el) => (el.value = ''));
		await page.focus('#q');
		await page.keyboard.type(v);
		await page.waitForFunction((v) => document.querySelector('#q-results li span')?.textContent === v, {}, v);
		const t = await page.evaluate(() => performance.now());
		await page.keyboard.press('Enter');
		await page.waitForFunction((v) => document.querySelector('h1')?.textContent.trim().endsWith(v), {}, v);
		const ms = await page.evaluate((t) => new Promise((r) => requestAnimationFrame(() => r(performance.now() - t))), t);
		check(`open ${v}`, true, `${ms.toFixed(1)} ms to paint`);
	}

	// Groups: the verb page links to its group, a letter narrows the list, a verb opens.
	const text = (sel) => page.$eval(sel, (el) => el.textContent.replace(/\s+/g, ' ').trim());
	const count = '[aria-labelledby=liste] p[aria-live]';
	await page.click('a[href="/groupe/3"]');
	await page.waitForFunction(() => document.querySelector('h1')?.textContent.trim().endsWith('groupe'));
	check('open 3e groupe', (await page.$$('[aria-labelledby=liste] li')).length > 300, await text(count));
	await page.click('button[aria-label^="P,"]');
	await page.waitForFunction(() => location.search === '?lettre=p');
	check('letter P', (await text(count)).endsWith('en P'), await text(count));
	await page.click('[aria-labelledby=liste] li a');
	await page.waitForFunction(() => location.pathname.startsWith('/verbe/'));
	await page.goBack();
	await page.waitForFunction(() => location.search === '?lettre=p');
	check('Back returns to the letter', (await text(count)).endsWith('en P'), await text(count));
	// A letter with more than 500 verbs is shown in full (D, 1er groupe: 1,000+).
	await page.click('a[href="/groupe/1"]');
	await page.waitForFunction(() => document.querySelector('h1')?.textContent.includes('1'));
	await page.click('button[aria-label^="D,"]');
	await page.waitForFunction(() => document.querySelector('[aria-labelledby=liste] p[aria-live]')?.textContent.includes('en D'));
	const dLinks = await page.$$eval('[aria-labelledby=liste] li a', (as) => as.map((a) => a.textContent));
	const dCount = Number((await text(count)).replace(/\D/g, ''));
	check('letter D in full', dLinks.length === dCount && dLinks.includes('donner') && dLinks.includes('durer'), `${dLinks.length} of ${dCount}`);

	// Code chunks and images (lazy, e.g. the footer's) are fine; data is not.
	const late = requests.slice(after).filter((u) => !/^\/_app\/(immutable\/|version\.json)|\.(png|svg)$/.test(u));
	check('no data requests after first load', late.length === 0, late.join(' ') || 'none');
	const workerUsed = requests.some((u) => u.includes('dataset.worker'));
	check('dataset parsed in a Web Worker', workerUsed);

	// Offline: cut the network for the page and its service worker, then open a page seen
	// before and one never visited (the app shell renders it from the cached dataset).
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.goto(base + '/verbe/lire', { waitUntil: 'networkidle0' }); // now through the worker
	const sw = await (await browser.waitForTarget((t) => t.type() === 'service_worker')).createCDPSession();
	const offline = { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
	await sw.send('Network.enable');
	await sw.send('Network.emulateNetworkConditions', offline);
	await page.setOfflineMode(true);
	for (const inf of ['lire', 'courir']) {
		await page.goto(`${base}/verbe/${inf}`).catch(() => {});
		const h1 = await page
			.waitForFunction((w) => document.querySelector('h1')?.innerText.includes(w), { timeout: 5000 }, inf)
			.then(() => page.$eval('h1', (el) => el.innerText.replace(/\s+/g, ' ')))
			.catch(() => '(not shown)');
		check(`offline: open ${inf}`, h1.includes(inf), h1);
	}
	await page.setOfflineMode(false);
} finally {
	await browser.close();
}
console.table(results);
process.exit(results.every((r) => r.ok === 'yes') ? 0 : 1);
