import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { sectionOrderService } from '$lib/server/services/section_order.service';

export const PUT: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const orders = body.orders;

		if (!Array.isArray(orders) || orders.length === 0) {
			return json({ message: 'Orders array is required' }, { status: 400 });
		}

		const invalid = orders.some(
			(o) =>
				typeof o.section_key !== 'string' ||
				typeof o.order_index !== 'number' ||
				typeof o.is_visible !== 'boolean'
		);
		if (invalid) {
			return json(
				{ message: 'Each order must have section_key (string), order_index (number), is_visible (boolean)' },
				{ status: 400 }
			);
		}

		await sectionOrderService.updateOrders(orders);
		return json({ message: 'Section orders updated successfully' }, { status: 200 });
	} catch (error: unknown) {
		console.error('[Admin Section Orders PUT] Error:', error);
		return json({ message: 'Failed to update section orders' }, { status: 500 });
	}
};