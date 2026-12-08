import { NotFoundError } from '$lib/server/errors';
import { homeService } from '$lib/server/services/home.service';
import { sectionOrderService } from '$lib/server/services/section_order.service';
import { contactService } from '$lib/server/services/contact.service';

export async function load() {
	const [homeResult, sectionResult, contactResult] = await Promise.all([
		homeService.getHomeData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		}),
		sectionOrderService.getAllSections(),
		contactService.getContactData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		}),
	]);

	const cvUrl = homeResult?.cv_url || '#';
	const navLinks = sectionResult
		.filter((s) => s.is_visible)
		.sort((a, b) => a.order_index - b.order_index)
		.map((s) => ({
			name: s.section_label,
			href: s.section_key === 'blog' ? '/blog' : `#${s.section_key}`,
		}));

	return {
		cvUrl,
		navLinks,
		footerData: contactResult || undefined,
	};
}