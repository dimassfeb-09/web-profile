import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	AboutRepository,
	type AboutData,
} from '$lib/server/repositories/about.repository';

export interface AboutRepositoryPort {
	findFirst(): Promise<AboutData | null>;
	update(data: AboutData): Promise<AboutData | null>;
}

const defaultRepo: AboutRepositoryPort = {
	findFirst: () => AboutRepository.findFirst(),
	update: (data) => AboutRepository.update(data),
};

export function createAboutService(repo: AboutRepositoryPort = defaultRepo) {
	return {
		async getAboutData(bypassCache = false): Promise<AboutData> {
			const about = bypassCache
				? await repo.findFirst()
				: await cached('about_data', () => repo.findFirst(), { ttl: 3600, tags: ['about'] });

			if (!about) {
				throw new NotFoundError('About data not found');
			}
			return about;
		},

		async updateAboutData(data: AboutData): Promise<AboutData> {
			const about = await repo.update(data);
			if (!about) {
				throw new NotFoundError('About data not found');
			}
			revalidateTag('about');
			return about;
		},
	};
}

export const aboutService = createAboutService();
