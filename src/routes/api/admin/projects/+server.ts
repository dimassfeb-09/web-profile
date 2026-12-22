import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { projectService } from '$lib/server/services/project.service';
import { ProjectSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
		const data = await projectService.getAllProjects(true, sort);
		return json({ status: 200, message: 'Projects retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Project GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = ProjectSchema.parse(body);
		const data = await projectService.createProject(parsed);
		return json({ status: 201, message: 'Project created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		console.error('[Admin Project POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
