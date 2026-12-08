import { NotFoundError } from '$lib/server/errors';
import { aboutService } from '$lib/server/services/about.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const data = await aboutService.getAboutData(true);
		return { about: data };
	} catch (err) {
		if (err instanceof NotFoundError) {
			return { about: { headline: '', paragraphs: [] } };
		}
		throw err;
	}
};