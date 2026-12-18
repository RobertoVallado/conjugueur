import { serverData } from '#lib/server/data.js';
import type { PageServerLoad } from './$types';

const ESSENTIELS = ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'vouloir', 'devoir', 'savoir', 'venir', 'prendre', 'dire', 'voir'];

export const load: PageServerLoad = async () => {
	const { stats } = await serverData();
	return { essentiels: ESSENTIELS, stats };
};
