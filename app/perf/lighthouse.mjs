// Lighthouse (mobile preset: 4× CPU slowdown, slow 4G) against the production
// preview. Usage: npm run build && npm run preview, then in another shell:
//   npm run perf [-- http://localhost:4173]
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const base = process.argv[2] ?? 'http://localhost:4173';
const pages = ['/', '/verbe/lire', '/verbe/aller?voix=active&temps=composes', '/groupe/1', '/groupe/1?lettre=d', '/groupe/3'];
const pick = {
	'first-contentful-paint': 'FCP',
	'largest-contentful-paint': 'LCP',
	'total-blocking-time': 'TBT',
	'cumulative-layout-shift': 'CLS',
	'speed-index': 'SI',
	'total-byte-weight': 'bytes'
};

const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
try {
	for (const p of pages) {
		const { lhr } = await lighthouse(base + p, { port: chrome.port, output: 'json', onlyCategories: ['performance', 'seo', 'accessibility', 'best-practices'], logLevel: 'error' });
		const score = (c) => Math.round(lhr.categories[c].score * 100);
		const row = { page: p, perf: score('performance'), seo: score('seo'), a11y: score('accessibility'), bp: score('best-practices') };
		for (const [id, label] of Object.entries(pick)) row[label] = lhr.audits[id].displayValue;
		rows.push(row);
	}
} finally {
	await chrome.kill();
}
console.table(rows);
