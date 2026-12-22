import type { RequestHandler } from './$types';
import { projectService } from '$lib/server/services/project.service';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
	const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('limit'))) || 6));
	const offset = Math.min(10_000, Math.max(0, Math.floor(Number(url.searchParams.get('offset'))) || 0));
	const bypassCache = url.searchParams.get('bypassCache') === 'true';

	try {
		const data = await projectService.getAllProjects(bypassCache, 'newest', limit, offset);
		return json({ status: 200, message: 'Projects retrieved successfully', data });
	} catch (error) {
		console.error('Error in GET /api/projects:', error);
		return json({ status: 500, message: 'Failed to fetch projects', data: null }, { status: 500 });
	}
};