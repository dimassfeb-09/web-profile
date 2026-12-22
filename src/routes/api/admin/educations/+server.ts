import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { educationService } from '$lib/server/services/education.service';
import { EducationSchema } from '$lib/schemas/education.schema';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
		const data = await educationService.getAllEducations(true, sort);
		return json({ status: 200, message: 'Educations retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Education GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = EducationSchema.parse(body);
		const data = await educationService.createEducation(parsed);
		return json({ status: 201, message: 'Education created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		console.error('[Admin Education POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
