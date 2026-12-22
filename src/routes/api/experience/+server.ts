import type { RequestHandler } from './$types';
import { experienceService } from '$lib/server/services/experience.service';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
	const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('limit'))) || 4));
	const offset = Math.min(10_000, Math.max(0, Math.floor(Number(url.searchParams.get('offset'))) || 0));

	try {
		const data = await experienceService.getAllExperiences(false, limit, offset);
		return json({ status: 200, message: 'Experiences retrieved successfully', data });
	} catch (error) {
		console.error('Error in GET /api/experience:', error);
		return json({ status: 500, message: 'Failed to fetch experiences', data: null }, { status: 500 });
	}
};