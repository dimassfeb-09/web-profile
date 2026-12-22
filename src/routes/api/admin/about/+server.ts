import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { AppError, toHttpStatus, toPublicMessage } from '$lib/server/errors';
import { aboutService } from '$lib/server/services/about.service';

export const GET: RequestHandler = async () => {
	try {
		const data = await aboutService.getAboutData(true);
		return json({ status: 200, message: 'About data retrieved successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error), data: null }, { status });
		}
		console.error('[Admin About GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const data = await aboutService.updateAboutData(body);
		return json({ status: 200, message: 'About data updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: toPublicMessage(error) }, { status });
		}
		console.error('[Admin About PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
