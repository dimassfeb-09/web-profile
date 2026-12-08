import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	HomeRepository,
	type HomeData,
} from '$lib/server/repositories/home.repository';

export interface HomeRepositoryPort {
	findFirst(): Promise<HomeData | null>;
	update(data: HomeData): Promise<HomeData | null>;
}

const defaultRepo: HomeRepositoryPort = {
	findFirst: () => HomeRepository.findFirst(),
	update: (data) => HomeRepository.update(data),
};

export function createHomeService(repo: HomeRepositoryPort = defaultRepo) {
	return {
		async getHomeData(bypassCache = false): Promise<HomeData> {
			const home = bypassCache
				? await repo.findFirst()
				: await cached('home_data', () => repo.findFirst(), { ttl: 3600, tags: ['home'] });

			if (!home) {
				throw new NotFoundError('Home data not found');
			}
			return home;
		},

		async updateHomeData(data: HomeData): Promise<HomeData> {
			const home = await repo.update(data);
			if (!home) {
				throw new NotFoundError('Home data not found');
			}
			revalidateTag('home');
			return home;
		},
	};
}

export const homeService = createHomeService();
