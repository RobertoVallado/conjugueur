import { groupEntries } from '#lib/groups.js';
import type { EntryGenerator } from './$types';

// Prerender the three group pages. No server `load`: the universal load in
// +page.ts reads the dataset already in the browser.
export const prerender = true;

export const entries: EntryGenerator = groupEntries;
