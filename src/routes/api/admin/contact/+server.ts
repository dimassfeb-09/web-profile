import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { AppError, toHttpStatus } from '$lib/server/errors';
import { contactService } from '$lib/server/services/contact.service';

export const GET: RequestHandler = async () => {
	try {
		const data = await contactService.getContactData(true);
		return json({ status: 200, message: 'Contact data retrieved successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: error.message, data: null }, { status });
		}
		console.error('[Admin Contact GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const data = await contactService.updateContactData(body);
		return json({ status: 200, message: 'Contact data updated successfully', data }, { status: 200 });
	} catch (error) {
		if (error instanceof AppError) {
			const status = toHttpStatus(error);
			return json({ status, message: error.message }, { status });
		}
		console.error('[Admin Contact PUT] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
