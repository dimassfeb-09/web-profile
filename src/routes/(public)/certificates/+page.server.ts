import { certificateService } from '$lib/server/services/certificate.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
	const certificates = await certificateService.getAllCertificates(false, sort);
	return { certificates };
};