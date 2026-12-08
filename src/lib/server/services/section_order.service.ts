import { cached } from '$lib/cache';
import {
	SectionOrderRepository,
	type SectionOrder,
} from '$lib/server/repositories/section_order.repository';

export interface SectionOrderRepositoryPort {
	findAll(): Promise<SectionOrder[]>;
	updateBatch(orders: { section_key: string; order_index: number; is_visible: boolean }[]): Promise<void>;
}

const defaultRepo: SectionOrderRepositoryPort = {
	findAll: () => SectionOrderRepository.findAll(),
	updateBatch: (orders) => SectionOrderRepository.updateBatch(orders),
};

export function createSectionOrderService(repo: SectionOrderRepositoryPort = defaultRepo) {
	return {
		async getAllSections(bypassCache = false): Promise<SectionOrder[]> {
			if (bypassCache) {
				return repo.findAll();
			}
			return cached('section_orders_all', () => repo.findAll(), {
				ttl: 3600,
				tags: ['section_orders'],
			});
		},

		async updateOrders(
			orders: { section_key: string; order_index: number; is_visible: boolean }[]
		): Promise<void> {
			await repo.updateBatch(orders);
		},
	};
}

export const sectionOrderService = createSectionOrderService();
