import { NotFoundError } from '$lib/server/errors';
import { contactService } from '$lib/server/services/contact.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const data = await contactService.getContactData(true);
		return { contact: data };
	} catch (err) {
		if (err instanceof NotFoundError) {
			return {
				contact: {
					headline: '',
					description: '',
					email: '',
					linkedin_url: '',
					github_url: '',
					instagram_url: '',
					twitter_url: ''
				}
			};
		}
		throw err;
	}
};