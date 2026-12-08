import { achievementService } from '$lib/server/services/achievement.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
	const achievements = await achievementService.getAllAchievements(true, sort);
	return {
		achievements: achievements.map((ach) => ({
			...ach,
			id: ach.id || '',
			slug: ach.slug || '',
			image_hash: ach.image_hash || null,
		})),
	};
};