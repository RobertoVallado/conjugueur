import { version } from '$app/env';

/** The browser dataset. The URL changes with each build, so a new deploy is never served from an old cache. */
export const DATASET_URL = `/data/dataset.txt?v=${version}`;
