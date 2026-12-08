import { DashboardService } from '$lib/server/services/dashboard.service';

export async function load() {
	return {
		stats: await DashboardService.getStats()
	};
}