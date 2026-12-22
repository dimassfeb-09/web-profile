import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { achievementService } from '$lib/server/services/achievement.service';
import { AchievementSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
		const data = await achievementService.getAllAchievements(true, sort);
		return json({ status: 200, message: 'Achievements retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Achievement GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = AchievementSchema.parse(body);
		const data = await achievementService.createAchievement(parsed);
		return json({ status: 201, message: 'Achievement created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		console.error('[Admin Achievement POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
