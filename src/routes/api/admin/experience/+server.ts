import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { experienceService } from '$lib/server/services/experience.service';
import { ExperienceSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async () => {
	try {
		const data = await experienceService.getAllExperiences(true);
		return json({ status: 200, message: 'Experiences retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Experience GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = ExperienceSchema.parse(body);
		const data = await experienceService.createExperience(parsed);
		return json({ status: 201, message: 'Experience created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Experience POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
