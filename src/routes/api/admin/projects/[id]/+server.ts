import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { projectService } from '$lib/server/services/project.service';
import { ProjectSchema } from '$lib/schemas/admin.schemas';

export const PUT: RequestHandler = async ({ params, request }) => {
	try {
		const body = await request.json();
		const parsed = ProjectSchema.partial().parse(body);
		const data = await projectService.updateProject(params.id, parsed);
		return json({ status: 200, message: 'Project updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Project PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await projectService.deleteProject(params.id);
		return json({ status: 200, message: 'Project deleted successfully' }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Project DELETE] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
