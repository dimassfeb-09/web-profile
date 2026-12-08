import { error, redirect } from '@sveltejs/kit';
import { NotFoundError } from '$lib/server/errors';
import { achievementService } from '$lib/server/services/achievement.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const resolution = await achievementService.resolveAchievementBySlug(params.slug);
		if (resolution.kind === 'redirect') {
			redirect(301, `/achievements/${resolution.slug}`);
		}
		return { achievement: resolution.achievement };
	} catch (err) {
		if (err instanceof NotFoundError) error(404, 'Achievement not found');
		throw err;
	}
};