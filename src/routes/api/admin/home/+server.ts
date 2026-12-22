import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { homeService } from '$lib/server/services/home.service';
import { HomeSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async () => {
	try {
		const data = await homeService.getHomeData(true);
		return json({ status: 200, message: 'Home data retrieved successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error), data: null }, { status });
		}
		console.error('[Admin Home GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = HomeSchema.parse(body);
		const data = await homeService.updateHomeData(parsed);
		return json({ status: 200, message: 'Home data updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin Home PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
