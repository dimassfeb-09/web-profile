import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { educationService } from '$lib/server/services/education.service';
import { EducationSchema } from '$lib/schemas/education.schema';

export const PUT: RequestHandler = async ({ params, request }) => {
	try {
		const body = await request.json();
		const parsed = EducationSchema.partial().parse(body);
		const data = await educationService.updateEducation(params.id, parsed);
		return json({ status: 200, message: 'Education updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Education PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await educationService.deleteEducation(params.id);
		return json({ status: 200, message: 'Education deleted successfully' }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Education DELETE] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
