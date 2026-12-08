import { NotFoundError } from '$lib/server/errors';
import { homeService } from '$lib/server/services/home.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const data = await homeService.getHomeData(true);
		return { home: data };
	} catch (err) {
		if (err instanceof NotFoundError) {
			return {
				home: {
					badge_text: '',
					headline: '',
					subheadline: '',
					description: '',
					cv_url: ''
				}
			};
		}
		throw err;
	}
};