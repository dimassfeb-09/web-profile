import { sectionOrderService } from '$lib/server/services/section_order.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const sections = await sectionOrderService.getAllSections(true);

	return {
		sections
	};
};