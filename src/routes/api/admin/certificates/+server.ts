import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { certificateService } from '$lib/server/services/certificate.service';
import { CertificateSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
		const data = await certificateService.getAllCertificates(true, sort);
		return json({ status: 200, message: 'Certificates retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Certificate GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = CertificateSchema.parse(body);
		const data = await certificateService.createCertificate(parsed);
		return json({ status: 201, message: 'Certificate created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		console.error('[Admin Certificate POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
