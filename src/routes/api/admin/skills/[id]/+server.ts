import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { skillService } from '$lib/server/services/skill.service';
import { SkillSchema } from '$lib/schemas/admin.schemas';

export const PUT: RequestHandler = async ({ params, request }) => {
	try {
		const body = await request.json();
		const parsed = SkillSchema.partial().parse(body);
		const data = await skillService.updateSkill(parseInt(params.id), parsed);
		return json({ status: 200, message: 'Skill category updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Skill PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await skillService.deleteSkill(parseInt(params.id));
		return json({ status: 200, message: 'Skill category deleted successfully' }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Skill DELETE] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
